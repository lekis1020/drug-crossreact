import { useCallback, useMemo, useState } from 'react';
import { oncologyDatabase } from './data/oncologyDatabase';
import {
  buildOncologyGraphElements, createOncologyFilters, getOncologyEvidence, ONCOLOGY_METHODS, ONCOLOGY_MIXED_COLOR,
} from './data/oncologyGraphData';
import { OncologyGraph } from './components/OncologyGraph';
import { OncologySearchBar } from './components/OncologySearchBar';
import { OncologyFilterPanel } from './components/OncologyFilterPanel';
import { OncologySidePanel } from './components/OncologySidePanel';
import { OncologyTooltip } from './components/OncologyTooltip';
import { OncologyEvidenceList } from './components/OncologyEvidenceList';
import type { OncologyEdgeHover, OncologyFilterState } from './types';
import { SharedLayout } from '../components/layout/SharedLayout';
import { COLORS, EFFECTS } from '../styles/design-tokens';

interface OncologyPageProps {
  onNavigateMode: (mode: 'antibiotic' | 'contrast' | 'oncology') => void;
}

export function OncologyPage({ onNavigateMode }: OncologyPageProps) {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ agentId: string; x: number; y: number } | null>(null);
  const [edgeTooltip, setEdgeTooltip] = useState<OncologyEdgeHover | null>(null);
  const [filters, setFilters] = useState<OncologyFilterState>(createOncologyFilters);
  const [sidePanelOpen, setSidePanelOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);

  const { nodes, edges } = buildOncologyGraphElements();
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

  const handleEdgeHover = useCallback((nextEdge: OncologyEdgeHover | null) => {
    setEdgeTooltip(nextEdge);
    if (nextEdge) setTooltip(null);
  }, []);

  const handleFiltersChange = (next: OncologyFilterState) => {
    setTooltip(null);
    setEdgeTooltip(null);
    setFilters(next);
  };

  const tooltipAgent = tooltip ? nodeMap.get(tooltip.agentId) : null;
  const hoveredEdge = edges.find((edge) => edge.id === edgeTooltip?.edgeId);
  const hoveredEvidence = hoveredEdge ? getOncologyEvidence(hoveredEdge, filters.methods) : [];
  const first = hoveredEvidence[0];
  const second = first ? hoveredEvidence.find((item) => item.method !== first.method) ?? hoveredEvidence[1] : undefined;
  const previewEvidence = first && second ? [first, second] : hoveredEvidence.slice(0, 1);

  return (
    <SharedLayout
      mode="oncology"
      title="Anticancer Drug Cross-Reactivity"
      subtitle="Published hypersensitivity and substitution outcomes"
      icon="🧬"
      searchBar={<OncologySearchBar onSearch={handleSearch} selectedAgent={selectedAgent} />}
      filterPanel={<OncologyFilterPanel filters={filters} onFiltersChange={handleFiltersChange} />}
      onNavigateMode={onNavigateMode}
      lastDatabaseUpdate={oncologyDatabase.metadata.last_database_update_at ?? null}
      lastEvidenceReview={oncologyDatabase.metadata.last_evidence_review_at ?? null}
      lastMonitoring={oncologyDatabase.literature_monitoring?.checked_at ?? null}
      sidePanel={<OncologySidePanel selectedAgentId={selectedAgent} filters={filters} />}
      sidePanelOpen={sidePanelOpen}
      onToggleSidePanel={() => setSidePanelOpen((open) => !open)}
    >
      <div className="w-full h-full relative">
        <OncologyGraph
          selectedAgent={selectedAgent}
          onAgentSelect={handleAgentSelect}
          onAgentHover={handleAgentHover}
          onEdgeHover={handleEdgeHover}
          filters={filters}
        />

        {/* Floating Selection Badge */}
        {selectedAgent && (
          <div className={`absolute top-4 left-4 z-20 flex items-center gap-3 ${sidePanelOpen ? 'max-md:hidden' : ''}`}>
            <button
              onClick={() => setSelectedAgent(null)}
              className="text-xs text-white/70 hover:text-white transition-all flex items-center gap-2 px-3 py-2 rounded-xl border border-white/10 shadow-lg"
              style={{ background: COLORS.bg.header, backdropFilter: EFFECTS.glass.backdrop }}
            >
              <span className="text-[10px]">✕</span> Deselect
            </button>
            <div
              className="px-4 py-2 rounded-xl border border-fuchsia-500/30 shadow-lg text-sm font-bold text-white flex items-center gap-2"
              style={{ background: 'rgba(217, 70, 239, 0.2)', backdropFilter: EFFECTS.glass.backdrop }}
            >
              <span className="w-2 h-2 rounded-full bg-fuchsia-500 animate-pulse" />
              {nodeMap.get(selectedAgent)?.label}
            </div>
          </div>
        )}

        <div
          className="pointer-events-none absolute bottom-3 left-3 rounded-2xl p-3 z-20 border border-white/10 shadow-2xl md:bottom-5 md:left-5 md:p-5"
          style={{
            background: COLORS.bg.header,
            backdropFilter: EFFECTS.glass.backdrop,
          }}
        >
          <p className="mb-3 text-xs font-semibold text-white">Evidence method</p>
          <ul className="space-y-2 text-xs text-slate-300">
            {Object.entries(ONCOLOGY_METHODS).map(([key, method]) => (
              <li key={key} className="flex items-center gap-2">
                <span className="w-6 border-t-2" style={{ borderColor: method.color, borderTopStyle: method.lineStyle }} />
                {method.label}
              </li>
            ))}
            <li className="flex items-center gap-2">
              <span className="w-6 border-t-2 border-dashed" style={{ borderColor: ONCOLOGY_MIXED_COLOR }} />
              Multiple methods
            </li>
          </ul>
          <p className="mt-3 max-w-48 text-xs text-slate-400">Lines show published observations, including negative results.</p>
        </div>
      </div>

      {tooltip && tooltipAgent && <OncologyTooltip agent={tooltipAgent} x={tooltip.x} y={tooltip.y} />}
      {edgeTooltip && previewEvidence.length > 0 && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 overflow-hidden rounded-xl border border-slate-700 bg-slate-950/95 p-3.5 shadow-xl"
          style={{
            width: 'min(330px, calc(100vw - 24px))',
            maxHeight: 'calc(100vh - 24px)',
            left: Math.max(12, Math.min(edgeTooltip.x + 16, window.innerWidth - 342)),
            ...(edgeTooltip.y > window.innerHeight / 2
              ? { bottom: window.innerHeight - edgeTooltip.y + 12 }
              : { top: edgeTooltip.y + 16 }),
          }}
        >
          <OncologyEvidenceList evidence={previewEvidence} compact />
          {hoveredEvidence.length > previewEvidence.length && (
            <p className="mt-2 text-xs text-slate-400">+{hoveredEvidence.length - previewEvidence.length} more in agent details</p>
          )}
        </div>
      )}
    </SharedLayout>
  );
}
