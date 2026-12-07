export type Project = {
  id: string;
  name: string;
  description: string | null;
  client_name: string | null;
  designers: string[];
  guidelines: string | null;
  design_system_refs: string | null;
  ux_principles: string | null;
  review_criteria: string | null;
  archived: boolean;
  created_at: string;
  updated_at: string;
};

export type Iteration = {
  id: string;
  project_id: string;
  number: number;
  label: string | null;
  notes: string | null;
  status: "uploaded" | "reviewing" | "reviewed" | "compared";
  created_at: string;
};

export type Screen = {
  id: string;
  project_id: string;
  iteration_id: string;
  name: string;
  storage_path: string;
  mime_type: string;
  width: number | null;
  height: number | null;
  position: number;
  source_file: string | null;
  source_page: number | null;
};
