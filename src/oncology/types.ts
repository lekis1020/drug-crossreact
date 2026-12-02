export type OncologyMethod = 'skin-test' | 'administration' | 'enzyme-activity';

export interface OncologyObservation {
  id: string;
  pmid: string;
  locator: string;
  phenotype: string;
  method: OncologyMethod;
  study_design: string;
  index_agent: string;
  finding: string;
  limitation: string;
}

export interface OncologyNodeData {
  id: string;
  label: string;
  groupId: string;
  groupName: string;
  drugClass: string;
  formulation: string;
  mechanism: string;
  labelContext?: { note: string; url: string };
  color: string;
}

export interface OncologyEdgeData {
  id: string;
  source: string;
  target: string;
  observations: OncologyObservation[];
}

export interface OncologyEdgeHover {
  edgeId: string;
  x: number;
  y: number;
}

export interface OncologyGraphState {
  nodes: OncologyNodeData[];
  edges: OncologyEdgeData[];
  parentNodes: Array<{ id: string; label: string; isGroup: boolean }>;
  nodeParents: Record<string, string>;
}

export interface OncologyEvidence extends OncologyObservation {
  indexLabel: string;
  agentName: string;
}

export interface OncologyFilterState {
  groups: Record<string, boolean>;
  methods: Record<OncologyMethod, boolean>;
}
