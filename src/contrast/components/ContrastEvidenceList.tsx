import { CONTRAST_PHENOTYPES } from '../data/contrastGraphData';
import type { ContrastEvidence } from '../types';

const METHOD_LABELS: Record<ContrastEvidence['method'], string> = {
  'skin-test': 'Skin testing',
  provocation: 'Drug provocation',
  're-exposure': 'Clinical re-exposure',
};

export function ContrastEvidenceList({ evidence, compact = false }: { evidence: ContrastEvidence[]; compact?: boolean }) {
  return (
    <ul className="space-y-3">
      {evidence.map((item) => {
        const phenotype = CONTRAST_PHENOTYPES[item.phenotype];
        const reference = `PMID ${item.pmid} · ${item.locator}`;
        return (
          <li key={`${item.pmid}-${item.phenotype}-${item.method}-${item.index_agent}`} className="text-xs leading-relaxed">
            <p className="font-semibold text-slate-100">{item.indexLabel} → {item.agentName}</p>
            <p className="text-slate-300">
              <span style={{ color: phenotype.color }}>{phenotype.label}</span> · {METHOD_LABELS[item.method]}
            </p>
            <p className="text-slate-200 mt-1">{item.finding}</p>
            {!compact && <p className="text-slate-400 mt-1">{item.study_design}. {item.limitation}</p>}
            {compact ? (
              <p className="text-slate-400 mt-1">{reference}</p>
            ) : (
              <a
                href={`https://pubmed.ncbi.nlm.nih.gov/${item.pmid}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-sky-300 hover:underline mt-1"
              >
                {reference}
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
