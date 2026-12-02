import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { updateContrastLiteratureMonitoring } from './update-contrast-literature-monitoring.mjs';

const reviewed = {
  pmid: '101',
  title: 'Original title',
  journal: 'Existing journal',
  doi: '10.1000/existing',
  status: 'excluded',
  review_note: 'Different exposure route',
  first_seen_at: '2026-01-06T12:00:00.000Z',
  last_seen_at: '2026-01-06T12:00:00.000Z',
};
const fixture = {
  metadata: {
    last_database_update_at: '2026-01-01',
    last_evidence_review_at: '2026-01-02',
    last_literature_monitoring_at: '2026-01-06T12:00:00.000Z',
  },
  literature_confirmed_pairs: [{ agent_a: 'iohexol', agent_b: 'iodixanol' }],
  literature_monitoring: { review_scope: 'CT contrast', records: [reviewed] },
};

async function createFixture(t, data = fixture) {
  const directory = await mkdtemp(join(tmpdir(), 'contrast-monitor-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const dbPath = join(directory, 'contrast.json');
  const before = `${JSON.stringify(data, null, 2)}\n`;
  await writeFile(dbPath, before);
  return { dbPath, before, readDatabase: async () => JSON.parse(await readFile(dbPath, 'utf8')) };
}

function searchResponse(ids, count = ids.length) {
  return Response.json({ esearchresult: { count: String(count), idlist: ids } });
}

test('deduplicates search results and preserves clinical data and manual review fields', async (t) => {
  const { dbPath, readDatabase } = await createFixture(t);
  const fetchPubMed = t.mock.fn(async (url) => {
    if (url.pathname.endsWith('esearch.fcgi')) {
      assert.equal(url.searchParams.get('reldate'), '30');
      return searchResponse(['102', '102', '101'], 2);
    }
    assert.equal(url.searchParams.get('id'), '102,101');
    return Response.json({ result: {
      uids: ['101', '102'],
      101: { uid: '101', title: 'Corrected title' },
      102: { uid: '102', title: 'New title', articleids: [{ idtype: 'doi', value: '10.1000/new' }] },
    } });
  });

  const result = await updateContrastLiteratureMonitoring({ dbPath, fetchPubMed });
  const db = await readDatabase();
  const checkedAt = db.metadata.last_literature_monitoring_at;
  const [updated, added] = db.literature_monitoring.records;
  assert.deepEqual(result, { checked: 2, added: 1, total: 2 });
  assert.equal(fetchPubMed.mock.callCount(), 2);
  assert.deepEqual(db.literature_confirmed_pairs, fixture.literature_confirmed_pairs);
  assert.deepEqual(db.metadata, { ...fixture.metadata, last_literature_monitoring_at: checkedAt });
  assert.notEqual(checkedAt, fixture.metadata.last_literature_monitoring_at);
  assert.equal(db.literature_monitoring.checked_at, checkedAt);
  assert.equal(db.literature_monitoring.review_scope, fixture.literature_monitoring.review_scope);
  assert.deepEqual(updated, {
    ...reviewed,
    title: 'Corrected title',
    last_seen_at: checkedAt,
    pubmed_url: 'https://pubmed.ncbi.nlm.nih.gov/101/',
  });
  assert.deepEqual(added, {
    pmid: '102',
    title: 'New title',
    journal: null,
    pubdate: null,
    doi: '10.1000/new',
    source: 'pubmed',
    status: 'needs_review',
    pubmed_url: 'https://pubmed.ncbi.nlm.nih.gov/102/',
    first_seen_at: checkedAt,
    last_seen_at: checkedAt,
  });
});

test('a valid empty search records the check and keeps existing candidates intact', async (t) => {
  const { dbPath, readDatabase } = await createFixture(t);
  const fetchPubMed = t.mock.fn(async () => searchResponse([]));
  const result = await updateContrastLiteratureMonitoring({ dbPath, fetchPubMed });
  const db = await readDatabase();
  assert.deepEqual(result, { checked: 0, added: 0, total: 1 });
  assert.equal(fetchPubMed.mock.callCount(), 1);
  assert.deepEqual(db.literature_monitoring.records, [reviewed]);
  assert.notEqual(db.literature_monitoring.checked_at, fixture.metadata.last_literature_monitoring_at);
  assert.equal(db.metadata.last_literature_monitoring_at, db.literature_monitoring.checked_at);
  assert.equal(db.metadata.last_database_update_at, fixture.metadata.last_database_update_at);
});

test('API failures and partial responses leave the database byte-for-byte intact', async (t) => {
  const cases = [
    ['search HTTP error', [() => new Response(null, { status: 503 })], /esearch failed/],
    ['malformed search', [() => Response.json({ error: 'Unavailable' })], /invalid result/],
    ['partial search', [() => searchResponse(['101'], 2)], /incomplete PMID list/],
    ['summary HTTP error', [() => searchResponse(['101']), () => new Response(null, { status: 429 })], /esummary failed/],
    ['missing summary', [
      () => searchResponse(['101', '102']),
      () => Response.json({ result: { uids: ['101'], 101: { uid: '101', title: 'Present' } } }),
    ], /usable summary for PMID 102/],
  ];
  for (const [name, responses, error] of cases) {
    await t.test(name, async (subtest) => {
      const { dbPath, before } = await createFixture(subtest);
      const fetchPubMed = async () => responses.shift()();
      await assert.rejects(updateContrastLiteratureMonitoring({ dbPath, fetchPubMed }), error);
      assert.equal(await readFile(dbPath, 'utf8'), before);
    });
  }
});

test('does not merge ambiguous duplicate records that already exist in the database', async (t) => {
  const dup = { ...reviewed, status: 'needs_review' };
  const { dbPath, before } = await createFixture(t, {
    ...fixture,
    literature_monitoring: { records: [reviewed, dup] },
  });
  await assert.rejects(
    updateContrastLiteratureMonitoring({ dbPath, fetchPubMed: async () => searchResponse([]) }),
    /duplicate PMID records/,
  );
  assert.equal(await readFile(dbPath, 'utf8'), before);
});
