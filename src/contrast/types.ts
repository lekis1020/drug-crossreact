import type { ContrastObservation } from './data/contrastDatabase';

export type ContrastPhenotype = ContrastObservation['phenotype'];

export interface ContrastNodeData {
  id: string;
  label: string;
  groupId: string;
  groupName: string;
  ionicity: string;
  structure: string;
  osmolalityClass: string;
  color: string;
}

export interface ContrastEdgeData {
  id: string;
  source: string;
  target: string;
  observations: ContrastObservation[];
}

export interface ContrastGraphState {
  nodes: ContrastNodeData[];
  edges: ContrastEdgeData[];
  parentNodes: Array<{ id: string; label: string; isGroup: boolean }>;
  nodeParents: Record<string, string>;
}

export interface ContrastEvidence extends ContrastObservation {
  indexLabel: string;
  agentName: string;
}

export interface ContrastFilterState {
  groups: Record<string, boolean>;
  phenotypes: Record<ContrastPhenotype, boolean>;
}
