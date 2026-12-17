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

export type Severity = "Critical" | "High" | "Medium" | "Low";
export const SEVERITIES: Severity[] = ["Critical", "High", "Medium", "Low"];

export type Review = {
  id: string;
  project_id: string;
  iteration_id: string;
  kind: "audit" | "comparison";
  status: "pending" | "running" | "completed" | "failed";
  model: string | null;
  error: string | null;
  summary: string | null;
  created_at: string;
  completed_at: string | null;
};

export type Observation = {
  id: string;
  review_id: string;
  project_id: string;
  screen_id: string | null;
  title: string;
  category: string;
  severity: Severity;
  description: string;
  why_it_matters: string | null;
  suggestion: string | null;
  location: string | null;
  confidence: "high" | "medium" | "low" | null;
  origin: "ai" | "manual";
  decision: "pending" | "approved" | "rejected" | "informational";
  feedback_id: string | null;
  created_at: string;
};

export const FEEDBACK_STATUSES = ["Open", "In Progress", "Resolved", "Partially Resolved", "Not Addressed", "Won't Fix"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export type Feedback = {
  id: string;
  ref: string;
  project_id: string;
  screen_id: string | null;
  screen_name: string | null;
  title: string;
  description: string;
  category: string;
  severity: Severity;
  suggestion: string | null;
  original_iteration_id: string | null;
  status: FeedbackStatus;
  created_at: string;
  updated_at: string;
};

export const CATEGORIES = [
  "Visual hierarchy", "Typography", "Spacing & alignment", "Colour", "Component consistency", "Layout",
  "Navigation", "Information architecture", "Content", "Discoverability", "Interaction", "CTA", "Forms",
  "Error handling", "Accessibility", "Guidelines", "Other",
] as const;
