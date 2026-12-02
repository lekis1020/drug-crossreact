import { useEffect, useRef, useState } from 'react';
import type { OncologyFilterState, OncologyMethod } from '../types';
import { oncologyDatabase } from '../data/oncologyDatabase';
import { createOncologyFilters, ONCOLOGY_METHODS } from '../data/oncologyGraphData';
import { COLORS, EFFECTS } from '../../styles/design-tokens';

const groupEntries = oncologyDatabase.agent_groups.map((group) => ({ id: group.group_id, label: group.name }));
const methods = Object.keys(ONCOLOGY_METHODS) as OncologyMethod[];

interface OncologyFilterPanelProps {
  filters: OncologyFilterState;
  onFiltersChange: (filters: OncologyFilterState) => void;
}

function SectionHeader({
  title,
  subtitle,
  open,
  onToggle,
}: {
  title: string;
  subtitle: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="w-full flex items-center justify-between text-left px-3 py-2 rounded-lg hover:bg-white/5 transition-colors group"
    >
      <div>
        <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest group-hover:text-slate-400 transition-colors">{title}</p>
        <p className="text-[11px] text-slate-400 font-medium">{subtitle}</p>
      </div>
      <span className={`text-[10px] text-slate-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}>▼</span>
    </button>
  );
}

export function OncologyFilterPanel({ filters, onFiltersChange }: OncologyFilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [groupSectionOpen, setGroupSectionOpen] = useState(true);
  const [methodSectionOpen, setMethodSectionOpen] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  const groupActiveCount = groupEntries.filter((group) => filters.groups[group.id]).length;
  const methodActiveCount = Object.values(filters.methods).filter(Boolean).length;

  const activeCount = groupActiveCount + methodActiveCount;
  const totalCount = groupEntries.length + Object.values(filters.methods).length;
  const isFiltered = activeCount < totalCount;

  const toggleGroup = (groupId: string) => {
    onFiltersChange({
      ...filters,
      groups: { ...filters.groups, [groupId]: !filters.groups[groupId] },
    });
  };

  const toggleMethod = (method: OncologyMethod) => {
    onFiltersChange({
      ...filters,
      methods: { ...filters.methods, [method]: !filters.methods[method] },
    });
  };

  const setAllGroups = (nextValue: boolean) => {
    onFiltersChange({
      ...filters,
      groups: Object.fromEntries(groupEntries.map((entry) => [entry.id, nextValue])),
    });
  };

  const setAllMethods = (nextValue: boolean) => {
    onFiltersChange({
      ...filters,
      methods: Object.fromEntries(methods.map((method) => [method, nextValue])) as OncologyFilterState['methods'],
    });
  };

  useEffect(() => {
    const onDocumentMouseDown = (event: MouseEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocumentMouseDown);
    return () => document.removeEventListener('mousedown', onDocumentMouseDown);
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-all border shadow-lg"
        style={{
          background: isFiltered ? 'rgba(14, 165, 233, 0.15)' : COLORS.bg.header,
          border: isFiltered ? '1px solid rgba(14, 165, 233, 0.5)' : '1px solid rgba(255, 255, 255, 0.1)',
          color: isFiltered ? '#38bdf8' : '#e2e8f0',
          backdropFilter: EFFECTS.glass.backdrop,
        }}
      >
        <span className="text-sm">⚙</span>
        <span>Filters</span>
        {isFiltered && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500 text-white font-black">
            {totalCount - activeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-3 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl shadow-2xl z-50 p-4 border border-white/10"
          style={{ 
            background: COLORS.bg.panel,
            backdropFilter: EFFECTS.glass.backdrop,
          }}
        >
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/5">
            <p className="text-[10px] text-slate-500 uppercase font-black tracking-[0.2em]">Filter Config</p>
            <button
              type="button"
              onClick={() => onFiltersChange(createOncologyFilters())}
              className="text-[10px] font-bold text-sky-400 hover:text-sky-300 transition-colors uppercase"
            >
              Reset All
            </button>
          </div>

          <div className="space-y-3 max-h-[70vh] overflow-y-auto custom-scrollbar pr-1">
            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2">
              <SectionHeader
                title="Oncology Groups"
                subtitle={`${groupActiveCount} of ${groupEntries.length} visible`}
                open={groupSectionOpen}
                onToggle={() => setGroupSectionOpen((prev) => !prev)}
              />
              {groupSectionOpen && (
                <div className="mt-2 space-y-1 px-1 pb-2">
                  <div className="flex gap-2 mb-3 px-2">
                    <button type="button" aria-label="Show all oncology groups" onClick={() => setAllGroups(true)} className="flex-1 text-[10px] py-1 rounded bg-white/5 text-slate-400 hover:text-white transition-colors border border-white/5">ALL</button>
                    <button type="button" aria-label="Hide all oncology groups" onClick={() => setAllGroups(false)} className="flex-1 text-[10px] py-1 rounded bg-white/5 text-slate-400 hover:text-white transition-colors border border-white/5">NONE</button>
                  </div>
                  {groupEntries.map((group) => (
                    <label key={group.id} className="flex items-center gap-3 cursor-pointer group py-1 px-2 rounded-lg hover:bg-white/5 transition-colors">
                      <div className="relative flex items-center justify-center w-4 h-4 rounded border border-slate-600 bg-slate-800 transition-all group-hover:border-sky-500 focus-within:ring-2 focus-within:ring-sky-400">
                        <input
                          type="checkbox"
                          checked={filters.groups[group.id] ?? false}
                          onChange={() => toggleGroup(group.id)}
                          className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        />
                        {filters.groups[group.id] && <div className="w-2.5 h-2.5 rounded-sm bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.6)]" />}
                      </div>
                      <span className="text-xs text-slate-300 group-hover:text-white transition-colors font-medium">
                        {group.label}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/5 bg-white/[0.02] p-2">
              <SectionHeader
                title="Evidence Methods"
                subtitle={`${methodActiveCount} types active`}
                open={methodSectionOpen}
                onToggle={() => setMethodSectionOpen((prev) => !prev)}
              />
              {methodSectionOpen && (
                <div className="mt-2 space-y-1 px-1 pb-2">
                  <div className="flex gap-2 mb-3 px-2">
                    <button type="button" aria-label="Show all evidence methods" onClick={() => setAllMethods(true)} className="flex-1 text-[10px] py-1 rounded bg-white/5 text-slate-400 hover:text-white transition-colors border border-white/5">ALL</button>
                    <button type="button" aria-label="Hide all evidence methods" onClick={() => setAllMethods(false)} className="flex-1 text-[10px] py-1 rounded bg-white/5 text-slate-400 hover:text-white transition-colors border border-white/5">NONE</button>
                  </div>
                  {methods.map((method) => (
                    <label key={method} className="flex items-center gap-3 cursor-pointer group py-1.5 px-2 rounded-lg hover:bg-white/5 transition-colors">
                      <div className="relative flex items-center justify-center w-4 h-4 rounded border border-slate-600 bg-slate-800 transition-all group-hover:border-sky-500 focus-within:ring-2 focus-within:ring-sky-400">
                        <input
                          type="checkbox"
                          checked={filters.methods[method]}
                          onChange={() => toggleMethod(method)}
                          className="absolute inset-0 opacity-0 cursor-pointer z-10"
                        />
                        {filters.methods[method] && <div className="w-2.5 h-2.5 rounded-sm bg-sky-500" />}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: ONCOLOGY_METHODS[method].color }} />
                        <span className="text-xs text-slate-300 group-hover:text-white transition-colors font-medium">{ONCOLOGY_METHODS[method].label}</span>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
