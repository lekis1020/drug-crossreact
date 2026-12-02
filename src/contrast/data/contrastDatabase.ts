import rawDb from '../../../contrast_crossreact_db.json';

export interface ContrastAgent {
  id: string;
  label: string;
  ionicity: string;
  structure: string;
  osmolality_class: string;
}

export interface ContrastAgentGroup {
  group_id: string;
  name: string;
  agents: string[];
}

export interface ContrastObservation {
  pmid: string;
  locator: string;
  phenotype: 'immediate' | 'non-immediate';
  method: 'skin-test' | 'provocation' | 're-exposure';
  study_design: string;
  index_agent: string;
  finding: string;
  limitation: string;
}

interface ContrastPair {
  agent_a: string;
  agent_b: string;
  observations: ContrastObservation[];
}

export interface ContrastDatabase {
  metadata: {
    created?: string;
    version?: string;
    scope?: string;
    status?: string;
    last_database_update_at?: string | null;
    last_evidence_review_at?: string | null;
    last_literature_monitoring_at?: string | null;
    [key: string]: unknown;
  };
  agent_groups: ContrastAgentGroup[];
  agents: ContrastAgent[];
  literature_confirmed_pairs: ContrastPair[];
  literature_monitoring?: {
    strategy?: string;
    query?: string | null;
    checked_window_days?: number;
    max_results?: number;
    checked_at?: string | null;
    records?: Array<{
      pmid: string;
      title?: string;
      journal?: string;
      pubdate?: string;
      doi?: string | null;
      status?: string;
      pubmed_url?: string;
    }>;
  };
}

export const contrastDatabase = rawDb as ContrastDatabase;
