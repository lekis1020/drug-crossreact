import { ONCOLOGY_METHODS } from '../data/oncologyGraphData';
import { oncologyDatabase } from '../data/oncologyDatabase';
import type { OncologyEvidence } from '../types';

export function OncologyEvidenceList({ evidence, compact = false }: { evidence: OncologyEvidence[]; compact?: boolean }) {
  return (
    <ul className="space-y-3">
      {evidence.map((item) => {
        const method = ONCOLOGY_METHODS[item.method];
        const reference = `PMID ${item.pmid} · ${item.locator}`;
        return (
          <li key={item.id} className="text-xs leading-relaxed">
            <p className="font-semibold text-slate-100">{item.indexLabel} → {item.agentName}</p>
            <p className="text-slate-300">
              <span style={{ color: method.color }}>{method.label}</span> · {item.phenotype}
            </p>
            <p className="mt-1 text-slate-200">{item.finding}</p>
            {compact ? (
              <p className="mt-1 text-slate-400">{reference}</p>
            ) : (
              <>
                <p className="mt-1 text-slate-400">{item.study_design}. {item.limitation}</p>
                <p className="mt-1 text-slate-300">
                  <a
                    href={`https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-fuchsia-300 hover:underline"
                  >
                    PMID {item.pmid}
                  </a>
                  {' · '}
                  <a
                    href={oncologyDatabase.publications[item.pmid]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Original article for PMID ${item.pmid}`}
                    className="text-fuchsia-300 hover:underline"
                  >
                    Original article
                  </a>
                  {' · '}{item.locator}
                </p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}
