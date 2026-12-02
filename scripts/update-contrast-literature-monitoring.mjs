#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const DEFAULT_DB_PATH = 'contrast_crossreact_db.json';
const DEFAULT_DAYS_BACK = 30;
const DEFAULT_MAX_RESULTS = 150;
const MAX_PUBMED_RESULTS = 10_000;
const PUBMED_TIMEOUT_MS = 30_000;
const PMID_PATTERN = /^[1-9]\d*$/;

const PUBMED_QUERY = [
  '(("iodinated contrast"[Title/Abstract] OR "iodinated radiocontrast"[Title/Abstract] OR "iodine-based contrast"[Title/Abstract])',
  'OR iohexol[Title/Abstract] OR iopromide[Title/Abstract] OR iopamidol[Title/Abstract] OR ioversol[Title/Abstract]',
  'OR iomeprol[Title/Abstract] OR iobitridol[Title/Abstract] OR iodixanol[Title/Abstract] OR ioxaglate[Title/Abstract]',
  'OR ioxitalamate[Title/Abstract] OR diatrizoate[Title/Abstract])',
  'AND (cross-react*[Title/Abstract] OR hypersensitiv*[Title/Abstract] OR allergy[Title/Abstract] OR anaphylaxis[Title/Abstract])',
  'AND (cross-react*[Title/Abstract] OR skin test*[Title/Abstract] OR provocation[Title/Abstract]',
  'OR recurrent[Title/Abstract] OR recurrence[Title/Abstract] OR re-exposure[Title/Abstract]',
  'OR re-administration[Title/Abstract] OR substitut*[Title/Abstract] OR switch*[Title/Abstract])',
].join(' ');

function parseArgs(argv) {
  const options = {
    dbPath: DEFAULT_DB_PATH,
    daysBack: DEFAULT_DAYS_BACK,
    maxResults: DEFAULT_MAX_RESULTS,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }

    if (arg === '--db') {
      options.dbPath = argv[i + 1] ?? options.dbPath;
      i += 1;
      continue;
    }

    if (arg === '--days-back') {
      options.daysBack = Number(argv[i + 1] ?? options.daysBack);
      i += 1;
      continue;
    }

    if (arg === '--max-results') {
      options.maxResults = Number(argv[i + 1] ?? options.maxResults);
      i += 1;
    }
  }

  return options;
}

function printHelp() {
  console.log(`Usage: node scripts/update-contrast-literature-monitoring.mjs [options]

Options:
  --db <path>           Path to contrast DB JSON (default: ${DEFAULT_DB_PATH})
  --days-back <days>    Publication window in whole days (default: ${DEFAULT_DAYS_BACK})
  --max-results <num>   Max PubMed IDs each run (default: ${DEFAULT_MAX_RESULTS})
  --help, -h            Show help
`);
}

async function fetchPubMedIds({ daysBack, maxResults, fetchPubMed }) {
  const endpoint = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi');
  endpoint.searchParams.set('db', 'pubmed');
  endpoint.searchParams.set('retmode', 'json');
  endpoint.searchParams.set('sort', 'pub+date');
  endpoint.searchParams.set('datetype', 'pdat');
  endpoint.searchParams.set('reldate', String(daysBack));
  endpoint.searchParams.set('retmax', String(maxResults));
  endpoint.searchParams.set('term', PUBMED_QUERY);

  const response = await fetchPubMed(endpoint, { signal: AbortSignal.timeout(PUBMED_TIMEOUT_MS) });
  if (!response.ok) throw new Error(`PubMed esearch failed (${response.status})`);

  const payload = await response.json();
  const result = payload?.esearchresult;
  const ids = result?.idlist;
  const count = Number(result?.count);
  if (
    typeof result?.count !== 'string' || !/^\d+$/.test(result.count) ||
    !Number.isSafeInteger(count) || !Array.isArray(ids) ||
    ids.some((id) => typeof id !== 'string' || !PMID_PATTERN.test(id))
  ) {
    throw new Error('PubMed esearch returned an invalid result');
  }
  const pmids = [...new Set(ids)];
  if (pmids.length !== Math.min(count, maxResults)) {
    throw new Error('PubMed esearch returned an incomplete PMID list');
  }
  return pmids;
}

async function fetchPubMedSummaries(pmids, fetchPubMed) {
  if (pmids.length === 0) return [];

  const endpoint = new URL('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi');
  const params = new URLSearchParams({ db: 'pubmed', retmode: 'json', id: pmids.join(',') });
  const options = { signal: AbortSignal.timeout(PUBMED_TIMEOUT_MS) };
  if (pmids.length > 200) {
    options.method = 'POST';
    options.body = params;
  } else {
    endpoint.search = params.toString();
  }

  const response = await fetchPubMed(endpoint, options);
  if (!response.ok) throw new Error(`PubMed esummary failed (${response.status})`);

  const payload = await response.json();
  const result = payload?.result;
  if (!Array.isArray(result?.uids)) {
    throw new Error('PubMed esummary returned an invalid result');
  }

  const returnedIds = new Set(result.uids);
  return pmids.map((pmid) => {
    const entry = result[pmid];
    if (
      !returnedIds.has(pmid) || String(entry?.uid) !== pmid || entry?.error ||
      typeof entry.title !== 'string' || !entry.title.trim()
    ) {
      throw new Error(`PubMed esummary did not return a usable summary for PMID ${pmid}`);
    }
    const doi = Array.isArray(entry.articleids)
      ? entry.articleids.find((item) => item?.idtype === 'doi')?.value
      : null;

    return {
      pmid,
      title: entry.title,
      journal: entry.fulljournalname || entry.source || null,
      pubdate: entry.pubdate || null,
      doi: doi || null,
    };
  });
}

function mergeRecords(existingRecords, incomingRecords, checkedAtIso) {
  const byPmid = new Map(existingRecords.map((item) => [item.pmid, item]));
  if (byPmid.size !== existingRecords.length) {
    throw new Error('Contrast database has duplicate PMID records');
  }
  for (const record of incomingRecords) {
    const existing = byPmid.get(record.pmid);

    if (!existing) {
      byPmid.set(record.pmid, {
        ...record,
        source: 'pubmed',
        status: 'needs_review',
        pubmed_url: `https://pubmed.ncbi.nlm.nih.gov/${record.pmid}/`,
        first_seen_at: checkedAtIso,
        last_seen_at: checkedAtIso,
      });
      continue;
    }

    byPmid.set(record.pmid, {
      ...existing,
      title: record.title,
      journal: record.journal ?? existing.journal,
      pubdate: record.pubdate ?? existing.pubdate,
      doi: record.doi ?? existing.doi,
      status: existing.status ?? 'needs_review',
      first_seen_at: existing.first_seen_at ?? checkedAtIso,
      last_seen_at: checkedAtIso,
      pubmed_url: existing.pubmed_url ?? `https://pubmed.ncbi.nlm.nih.gov/${record.pmid}/`,
    });
  }

  return [...byPmid.values()];
}

export async function updateContrastLiteratureMonitoring({
  dbPath = DEFAULT_DB_PATH,
  daysBack = DEFAULT_DAYS_BACK,
  maxResults = DEFAULT_MAX_RESULTS,
  fetchPubMed = fetch,
} = {}) {
  if (!Number.isSafeInteger(daysBack) || daysBack < 1) {
    throw new Error('--days-back must be a positive integer');
  }

  if (!Number.isSafeInteger(maxResults) || maxResults < 1 || maxResults > MAX_PUBMED_RESULTS) {
    throw new Error(`--max-results must be an integer from 1 to ${MAX_PUBMED_RESULTS}`);
  }

  const db = JSON.parse(await readFile(dbPath, 'utf8'));
  const pmids = await fetchPubMedIds({ daysBack, maxResults, fetchPubMed });
  const summaries = await fetchPubMedSummaries(pmids, fetchPubMed);
  const checkedAtIso = new Date().toISOString();
  const existingRecords = db.literature_monitoring?.records ?? [];
  const merged = mergeRecords(existingRecords, summaries, checkedAtIso);

  db.literature_monitoring = {
    ...db.literature_monitoring,
    strategy: 'PubMed E-utilities scheduled monitor',
    query: PUBMED_QUERY,
    checked_window_days: daysBack,
    max_results: maxResults,
    checked_at: checkedAtIso,
    records: merged,
  };

  db.metadata = {
    ...(db.metadata ?? {}),
    last_literature_monitoring_at: checkedAtIso,
  };

  await writeFile(dbPath, `${JSON.stringify(db, null, 2)}\n`, 'utf8');

  return { checked: summaries.length, added: merged.length - existingRecords.length, total: merged.length };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }
  const { checked, added, total } = await updateContrastLiteratureMonitoring(options);
  console.log(`[contrast-monitoring] checked=${checked} new=${added} total_records=${total}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error('[contrast-monitoring] failed:', error.message);
    process.exitCode = 1;
  });
}
