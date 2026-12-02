import { buildOncologyGraphElements, getOncologyAgentsWithoutPairEvidence, getOncologyEvidence } from '../data/oncologyGraphData';
import type { OncologyFilterState } from '../types';
import { COLORS } from '../../styles/design-tokens';
import { OncologyEvidenceList } from './OncologyEvidenceList';

interface OncologySidePanelProps {
  selectedAgentId: string | null;
  filters: OncologyFilterState;
}

export function OncologySidePanel({ selectedAgentId, filters }: OncologySidePanelProps) {
  if (!selectedAgentId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-950/20">
        <div className="text-6xl mb-6 opacity-20 grayscale">🧬</div>
        <h3 className="text-lg font-semibold text-slate-300 mb-2">Agent Details</h3>
        <p className="text-sm text-slate-500 max-w-[200px]">
          Select an anticancer drug from the graph to view the published evidence.
        </p>
      </div>
    );
  }

  const { nodes, edges } = buildOncologyGraphElements();
  const agent = nodes.find((node) => node.id === selectedAgentId);
  if (!agent) return null;

  const agentEdges = edges.filter((edge) => edge.source === selectedAgentId || edge.target === selectedAgentId);
  const pairs = agentEdges.flatMap((edge) => {
    const otherId = edge.source === selectedAgentId ? edge.target : edge.source;
    const other = nodes.find((node) => node.id === otherId);
    if (!other || !filters.groups[agent.groupId] || !filters.groups[other.groupId]) return [];
    const evidence = getOncologyEvidence(edge, filters.methods);
    return evidence.length ? [{ other, evidence }] : [];
  }).sort((a, b) => a.other.label.localeCompare(b.other.label));
  const unrecordedPairs = getOncologyAgentsWithoutPairEvidence(selectedAgentId);

  return (
    <div className="h-full overflow-y-auto custom-scrollbar" style={{ background: COLORS.bg.panel }}>
      {/* 1. Header & Summary Card */}
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-5 h-5 rounded-full shadow-lg" style={{ background: agent.color, boxShadow: `0 0 12px ${agent.color}44` }} />
          <h2 className="text-2xl font-bold text-white tracking-tight">{agent.label}</h2>
        </div>
        
        <div className="bg-white/5 rounded-xl p-4 border border-white/10 shadow-inner">
          <div className="grid grid-cols-2 gap-y-3 gap-x-4">
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Group</p>
              <p className="text-sm text-slate-200">{agent.groupName}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Class</p>
              <p className="text-sm text-slate-200">{agent.drugClass}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Formulation</p>
              <p className="text-sm text-slate-200">{agent.formulation}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Mechanism</p>
              <p className="text-sm text-slate-200">{agent.mechanism}</p>
            </div>
          </div>
        </div>

        {agent.labelContext && (
          <p className="mt-3 rounded-lg border border-amber-400/25 bg-amber-400/5 p-3 text-xs leading-relaxed text-amber-100">
            {agent.labelContext.note}{' '}
            <a href={agent.labelContext.url} target="_blank" rel="noopener noreferrer" className="underline">
              U.S. prescribing information
            </a>
          </p>
        )}
      </div>

      <section className="border-b border-white/5 p-6">
        <h3 className="mb-2 text-sm font-semibold text-white">Reviewed pair evidence</h3>
        <p className="mb-4 text-xs text-slate-400">Arrows point from the index agent to the agent tested or given afterward.</p>
        {pairs.length === 0 ? (
          <p className="text-sm text-slate-400">
            {agentEdges.length ? 'No reviewed pair evidence matches the current filters.' : 'This agent has no reviewed pair evidence in the database.'}
          </p>
        ) : (
          <div className="space-y-4">
            {pairs.map(({ other, evidence }) => (
              <div key={other.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <h4 className="mb-2 border-b border-white/10 pb-2 text-sm font-semibold text-white">{other.label}</h4>
                {other.labelContext && (
                  <p className="mb-3 text-xs leading-relaxed text-amber-100">
                    {other.labelContext.note}{' '}
                    <a href={other.labelContext.url} target="_blank" rel="noopener noreferrer" className="underline">
                      U.S. prescribing information
                    </a>
                  </p>
                )}
                <OncologyEvidenceList evidence={evidence} />
              </div>
            ))}
          </div>
        )}
      </section>

      {unrecordedPairs.length > 0 && (
        <section className="p-6">
          <h3 className="mb-2 text-sm font-semibold text-white">Pairs without reviewed evidence</h3>
          <p className="mb-3 text-xs text-slate-400">Risk is unknown for these same-group pairs in this database.</p>
          <ul className="flex flex-wrap gap-2 text-xs text-slate-300">
            {unrecordedPairs.map((node) => (
              <li key={node.id} className="rounded bg-white/5 px-2 py-1">{node.label}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
