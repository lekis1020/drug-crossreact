import { useCallback, useMemo, useState } from 'react';
import { contrastDatabase } from './data/contrastDatabase';
import { buildContrastGraphElements, CONTRAST_PHENOTYPES, getContrastEvidence } from './data/contrastGraphData';
import { ContrastGraph } from './components/ContrastGraph';
import { ContrastSearchBar } from './components/ContrastSearchBar';
import { ContrastFilterPanel } from './components/ContrastFilterPanel';
import { ContrastSidePanel } from './components/ContrastSidePanel';
import { ContrastTooltip } from './components/ContrastTooltip';
import { ContrastEvidenceList } from './components/ContrastEvidenceList';
import type { ContrastFilterState } from './types';
import { SharedLayout } from '../components/layout/SharedLayout';
import { COLORS, EFFECTS } from '../styles/design-tokens';

interface ContrastPageProps {
  onNavigateMode: (mode: 'antibiotic' | 'contrast' | 'oncology') => void;
}

function createInitialFilters(): ContrastFilterState {
  return {
    groups: Object.fromEntries(contrastDatabase.agent_groups.map((group) => [group.group_id, true])),
    phenotypes: { immediate: true, 'non-immediate': true },
  };
}

export function ContrastPage({ onNavigateMode }: ContrastPageProps) {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ agentId: string; x: number; y: number } | null>(null);
  const [edgeTooltip, setEdgeTooltip] = useState<{ edgeId: string; x: number; y: number } | null>(null);
  const [filters, setFilters] = useState<ContrastFilterState>(() => createInitialFilters());
  const [sidePanelOpen, setSidePanelOpen] = useState(true);

  const { nodes, edges } = buildContrastGraphElements();
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const handleAgentSelect = useCallback((agentId: string) => {
    setSelectedAgent((prev) => (prev === agentId ? null : agentId));
    setSidePanelOpen(true);
  }, []);

  const handleSearch = (agentId: string) => {
    setSelectedAgent(agentId);
    setSidePanelOpen(true);
  };

  const handleAgentHover = useCallback((agentId: string | null, x?: number, y?: number) => {
    if (!agentId) {
      setTooltip(null);
      return;
    }
    setTooltip({ agentId, x: x ?? 0, y: y ?? 0 });
    setEdgeTooltip(null);
  }, []);

  const handleEdgeHover = useCallback((nextEdge: typeof edgeTooltip) => {
    setEdgeTooltip(nextEdge);
    if (nextEdge) setTooltip(null);
  }, []);

  const handleFiltersChange = (next: ContrastFilterState) => {
    setEdgeTooltip(null);
    setFilters(next);
  };

  const tooltipAgent = tooltip ? nodeMap.get(tooltip.agentId) : null;
  const hoveredEdge = edges.find((edge) => edge.id === edgeTooltip?.edgeId);
  const hoveredEvidence = hoveredEdge ? getContrastEvidence(hoveredEdge, filters.phenotypes) : [];

  return (
    <SharedLayout
      mode="contrast"
      title="CT Contrast Cross-Reactivity"
      subtitle="Intravascular iodinated agents"
      icon="🧪"
      searchBar={<ContrastSearchBar onSearch={handleSearch} selectedAgent={selectedAgent} />}
      filterPanel={<ContrastFilterPanel filters={filters} onFiltersChange={handleFiltersChange} />}
      onNavigateMode={onNavigateMode}
      lastDatabaseUpdate={contrastDatabase.metadata.last_database_update_at ?? null}
      lastEvidenceReview={contrastDatabase.metadata.last_evidence_review_at ?? null}
      lastMonitoring={contrastDatabase.literature_monitoring?.checked_at ?? null}
      sidePanel={<ContrastSidePanel selectedAgentId={selectedAgent} filters={filters} />}
      sidePanelOpen={sidePanelOpen}
      onToggleSidePanel={() => setSidePanelOpen(!sidePanelOpen)}
    >
      <div className="w-full h-full relative">
        <ContrastGraph
          selectedAgent={selectedAgent}
          onAgentSelect={handleAgentSelect}
          onAgentHover={handleAgentHover}
          onEdgeHover={handleEdgeHover}
          filters={filters}
        />

        {/* Floating Selection Badge */}
        {selectedAgent && (
          <div className="absolute top-4 left-4 z-20 flex items-center gap-3">
            <button
              onClick={() => setSelectedAgent(null)}
              className="text-xs text-white/70 hover:text-white transition-all flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 shadow-lg"
              style={{ background: COLORS.bg.header, backdropFilter: EFFECTS.glass.backdrop }}
            >
              <span className="text-[10px]">✕</span> Deselect
            </button>
            <div 
              className="px-4 py-2 rounded-xl border border-sky-500/30 shadow-lg text-sm font-bold text-white flex items-center gap-2"
              style={{ background: 'rgba(14, 165, 233, 0.2)', backdropFilter: EFFECTS.glass.backdrop }}
            >
              <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
              {nodeMap.get(selectedAgent)?.label}
            </div>
          </div>
        )}

        <div
          className="pointer-events-none absolute bottom-5 left-5 rounded-2xl p-5 z-20 border border-white/10 shadow-2xl"
          style={{
            background: COLORS.bg.header,
            backdropFilter: EFFECTS.glass.backdrop,
          }}
        >
          <p className="text-xs text-white font-semibold mb-3">Reported reaction timing</p>
          <ul className="space-y-2 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <span className="w-6 border-t-2" style={{ borderColor: CONTRAST_PHENOTYPES.immediate.color }} />
              Immediate
            </li>
            <li className="flex items-center gap-2">
              <span className="w-6 border-t-2 border-dashed" style={{ borderColor: CONTRAST_PHENOTYPES['non-immediate'].color }} />
              Non-immediate
            </li>
            <li className="flex items-center gap-2">
              <span className="w-6 border-t-2 border-dotted border-violet-400" />
              Both
            </li>
          </ul>
          <p className="text-xs text-slate-400 mt-3 max-w-56">Select an agent for published observations, sources, and study limitations.</p>
        </div>
      </div>

      {tooltip && tooltipAgent && <ContrastTooltip agent={tooltipAgent} x={tooltip.x} y={tooltip.y} />}
      {edgeTooltip && hoveredEvidence.length > 0 && (
        <div
          role="tooltip"
          className="fixed pointer-events-none z-50 rounded-xl p-3.5 border border-slate-700 bg-slate-950/95 shadow-xl overflow-hidden"
          style={{
            width: 'min(330px, calc(100vw - 24px))',
            maxHeight: 'calc(100vh - 24px)',
            left: Math.max(12, Math.min(edgeTooltip.x + 16, window.innerWidth - 342)),
            ...(edgeTooltip.y > window.innerHeight / 2
              ? { bottom: window.innerHeight - edgeTooltip.y + 12 }
              : { top: edgeTooltip.y + 16 }),
          }}
        >
          <ContrastEvidenceList evidence={hoveredEvidence.slice(0, 2)} compact />
          {hoveredEvidence.length > 2 && (
            <p className="text-xs text-slate-400 mt-2">+{hoveredEvidence.length - 2} more in agent details</p>
          )}
        </div>
      )}
    </SharedLayout>
  );
}
