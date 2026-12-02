import { contrastDatabase } from './contrastDatabase';
import type { ContrastEdgeData, ContrastEvidence, ContrastGraphState, ContrastNodeData, ContrastPhenotype } from '../types';

const GROUP_COLORS: string[] = ['#38bdf8', '#a78bfa', '#f59e0b', '#22c55e', '#f97316', '#e879f9'];

export const CONTRAST_PHENOTYPES: Record<ContrastPhenotype, { label: string; color: string }> = {
  immediate: { label: 'Immediate', color: '#38bdf8' },
  'non-immediate': { label: 'Non-immediate', color: '#fbbf24' },
};

const agentLabels = new Map(contrastDatabase.agents.map(({ id, label }) => [id, label]));

let cache: ContrastGraphState | null = null;

export function buildContrastGraphElements(): ContrastGraphState {
  if (cache) return cache;

  const groupColorMap = new Map(
    contrastDatabase.agent_groups.map((group, index) => [group.group_id, GROUP_COLORS[index % GROUP_COLORS.length]]),
  );

  const nodeParents: Record<string, string> = {};
  const parentNodes = contrastDatabase.agent_groups.map((group) => ({
    id: `group-${group.group_id}`,
    label: group.name,
    isGroup: true,
  }));

  for (const group of contrastDatabase.agent_groups) {
    for (const agentId of group.agents) {
      nodeParents[agentId] = `group-${group.group_id}`;
    }
  }

  const nodes: ContrastNodeData[] = contrastDatabase.agents.map((agent) => {
    const group = contrastDatabase.agent_groups.find((g) => g.agents.includes(agent.id));
    return {
      id: agent.id,
      label: agent.label,
      groupId: group?.group_id ?? 'ungrouped',
      groupName: group?.name ?? 'Unclassified',
      ionicity: agent.ionicity,
      structure: agent.structure,
      osmolalityClass: agent.osmolality_class,
      color: groupColorMap.get(group?.group_id ?? '') ?? '#94a3b8',
    };
  });

  const edges = contrastDatabase.literature_confirmed_pairs.map(({ agent_a, agent_b, observations }) => ({
    id: `edge-lit-${agent_a}-${agent_b}`,
    source: agent_a,
    target: agent_b,
    observations,
  }));

  cache = { nodes, edges, parentNodes, nodeParents };
  return cache;
}

export function getContrastEvidence(edge: ContrastEdgeData, phenotypes: Record<ContrastPhenotype, boolean>): ContrastEvidence[] {
  return edge.observations.filter((item) => phenotypes[item.phenotype]).map((item) => {
    const otherId = item.index_agent === edge.source ? edge.target : edge.source;
    return {
      ...item,
      indexLabel: agentLabels.get(item.index_agent) ?? item.index_agent,
      agentName: agentLabels.get(otherId) ?? otherId,
    };
  });
}

export function getContrastAgentsWithoutPairEvidence(selectedId: string): ContrastNodeData[] {
  const { nodes, edges } = buildContrastGraphElements();
  const connected = new Set<string>();

  for (const edge of edges) {
    if (edge.source === selectedId) connected.add(edge.target);
    if (edge.target === selectedId) connected.add(edge.source);
  }

  return nodes
    .filter((node) => node.id !== selectedId && !connected.has(node.id))
    .sort((a, b) => a.groupName.localeCompare(b.groupName) || a.label.localeCompare(b.label));
}
