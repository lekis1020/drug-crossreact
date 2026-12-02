import { buildContrastGraphElements, getContrastAgentsWithoutPairEvidence, getContrastEvidence } from '../data/contrastGraphData';
import type { ContrastFilterState } from '../types';
import { COLORS } from '../../styles/design-tokens';
import { ContrastEvidenceList } from './ContrastEvidenceList';

interface ContrastSidePanelProps {
  selectedAgentId: string | null;
  filters: ContrastFilterState;
}

export function ContrastSidePanel({ selectedAgentId, filters }: ContrastSidePanelProps) {
  if (!selectedAgentId) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-slate-950/20">
        <div className="text-6xl mb-6 opacity-20 grayscale">🧪</div>
        <h3 className="text-lg font-semibold text-slate-300 mb-2">Agent Details</h3>
        <p className="text-sm text-slate-500 max-w-[200px]">
          Select a contrast agent from the graph to view the reported evidence.
        </p>
      </div>
    );
  }

  const { nodes, edges } = buildContrastGraphElements();
  const agent = nodes.find((node) => node.id === selectedAgentId);
  if (!agent) return null;

  const pairs = edges.flatMap((edge) => {
    const otherId = edge.source === selectedAgentId ? edge.target : edge.target === selectedAgentId ? edge.source : null;
    const other = nodes.find((node) => node.id === otherId);
    if (!other || !filters.groups[agent.groupId] || !filters.groups[other.groupId]) return [];
    const evidence = getContrastEvidence(edge, filters.phenotypes);
    return evidence.length ? [{ other, evidence }] : [];
  }).sort((a, b) => a.other.label.localeCompare(b.other.label));
  const unrecordedPairs = getContrastAgentsWithoutPairEvidence(selectedAgentId);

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
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Ionicity</p>
              <p className="text-sm text-slate-200">{agent.ionicity}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Structure</p>
              <p className="text-sm text-slate-200">{agent.structure}</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider mb-1">Osmolality</p>
              <p className="text-sm text-slate-200">{agent.osmolalityClass}</p>
            </div>
          </div>
        </div>

      </div>

      <section className="p-6 border-b border-white/5">
        <h3 className="text-sm font-semibold text-white mb-2">Reviewed pair evidence</h3>
        <p className="text-xs text-slate-400 mb-4">Arrows indicate the index agent and the agent tested or administered afterward.</p>
        {pairs.length === 0 ? (
          <p className="text-sm text-slate-400">No reviewed pair evidence matches the current filters.</p>
        ) : (
          <div className="space-y-4">
            {pairs.map(({ other, evidence }) => (
              <div key={other.id} className="rounded-xl bg-white/5 border border-white/10 p-3">
                <h4 className="text-sm font-semibold text-white border-b border-white/10 pb-2 mb-2">{other.label}</h4>
                <ContrastEvidenceList evidence={evidence} />
              </div>
            ))}
          </div>
        )}
      </section>

      {unrecordedPairs.length > 0 && (
        <section className="p-6">
          <h3 className="text-sm font-semibold text-white mb-2">Pairs without reviewed evidence</h3>
          <p className="text-xs text-slate-400 mb-3">Risk is unknown for these pairs in this database.</p>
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
