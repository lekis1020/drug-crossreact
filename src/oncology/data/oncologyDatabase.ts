import rawDb from '../../../oncology_crossreact_db.json';
import type { OncologyObservation } from '../types';

export interface OncologyAgent {
  id: string;
  label: string;
  drug_class: string;
  formulation: string;
  mechanism: string;
  label_context?: { note: string; url: string };
}

export interface OncologyAgentGroup {
  group_id: string;
  name: string;
  agents: string[];
}

export interface OncologyPair {
  agent_a: string;
  agent_b: string;
  observations: OncologyObservation[];
}

export interface OncologyDatabase {
  metadata: {
    created?: string;
    version?: string;
    scope?: string;
    status?: string;
    last_database_update_at?: string | null;
    last_literature_monitoring_at?: string | null;
    last_evidence_review_at?: string | null;
    [key: string]: unknown;
  };
  agent_groups: OncologyAgentGroup[];
  agents: OncologyAgent[];
  literature_confirmed_pairs: OncologyPair[];
  publications: Record<string, string>;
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

export const oncologyDatabase = rawDb as OncologyDatabase;
