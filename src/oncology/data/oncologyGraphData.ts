import { oncologyDatabase } from './oncologyDatabase';
import type {
  OncologyEdgeData, OncologyEvidence, OncologyFilterState, OncologyGraphState, OncologyMethod, OncologyNodeData,
} from '../types';

const GROUP_COLORS: string[] = ['#38bdf8', '#a78bfa', '#f59e0b', '#22c55e', '#f97316', '#e879f9'];

export const ONCOLOGY_METHODS = {
  'skin-test': { label: 'Skin testing', color: '#38bdf8', lineStyle: 'dashed' },
  administration: { label: 'Drug administration', color: '#fb923c', lineStyle: 'solid' },
  'enzyme-activity': { label: 'Enzyme activity', color: '#4ade80', lineStyle: 'dotted' },
} as const satisfies Record<OncologyMethod, { label: string; color: string; lineStyle: string }>;

export const ONCOLOGY_MIXED_COLOR = '#c084fc';

const agentLabels = new Map(oncologyDatabase.agents.map(({ id, label }) => [id, label]));
const groupsByAgent = new Map(
  oncologyDatabase.agent_groups.flatMap((group) => group.agents.map((id) => [id, group] as const)),
);

export function createOncologyFilters(): OncologyFilterState {
  return {
    groups: Object.fromEntries(oncologyDatabase.agent_groups.map(({ group_id }) => [group_id, true])),
    methods: { 'skin-test': true, administration: true, 'enzyme-activity': true },
  };
}

let cache: OncologyGraphState | null = null;

export function buildOncologyGraphElements(): OncologyGraphState {
  if (cache) return cache;

  const groupColorMap = new Map(
    oncologyDatabase.agent_groups.map((group, index) => [group.group_id, GROUP_COLORS[index % GROUP_COLORS.length]]),
  );

  const nodeParents: Record<string, string> = {};
  const parentNodes = oncologyDatabase.agent_groups.map((group) => ({
    id: `group-${group.group_id}`,
    label: group.name,
    isGroup: true,
  }));

  for (const group of oncologyDatabase.agent_groups) {
    for (const agentId of group.agents) {
      nodeParents[agentId] = `group-${group.group_id}`;
    }
  }

  const nodes: OncologyNodeData[] = oncologyDatabase.agents.map((agent) => {
    const group = groupsByAgent.get(agent.id);
    return {
      id: agent.id,
      label: agent.label,
      groupId: group?.group_id ?? 'ungrouped',
      groupName: group?.name ?? 'Unclassified',
      drugClass: agent.drug_class,
      formulation: agent.formulation,
      mechanism: agent.mechanism,
      labelContext: agent.label_context,
      color: groupColorMap.get(group?.group_id ?? '') ?? '#94a3b8',
    };
  });

  const edges = oncologyDatabase.literature_confirmed_pairs.map(({ agent_a, agent_b, observations }) => ({
    id: `edge-lit-${agent_a}-${agent_b}`,
    source: agent_a,
    target: agent_b,
    observations,
  }));

  cache = { nodes, edges, parentNodes, nodeParents };
  return cache;
}

export function getOncologyEvidence(edge: OncologyEdgeData, methods: OncologyFilterState['methods']): OncologyEvidence[] {
  return edge.observations.filter(({ method }) => methods[method]).map((observation) => {
    const otherId = observation.index_agent === edge.source ? edge.target : edge.source;
    return {
      ...observation,
      indexLabel: agentLabels.get(observation.index_agent) ?? observation.index_agent,
      agentName: agentLabels.get(otherId) ?? otherId,
    };
  });
}

export function getOncologyAgentsWithoutPairEvidence(selectedId: string): OncologyNodeData[] {
  const { nodes, edges } = buildOncologyGraphElements();
  const selectedGroup = groupsByAgent.get(selectedId);
  if (!selectedGroup) return [];
  const connected = new Set<string>();

  for (const edge of edges) {
    if (edge.source === selectedId) connected.add(edge.target);
    if (edge.target === selectedId) connected.add(edge.source);
  }

  return nodes
    .filter((node) => node.groupId === selectedGroup.group_id && node.id !== selectedId && !connected.has(node.id))
    .sort((a, b) => a.label.localeCompare(b.label));
}
