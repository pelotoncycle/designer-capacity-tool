export type DesignerStatus = "available" | "partial" | "fully_booked" | "pto";

export interface Designer {
  id: string;
  name: string;
  email: string;
  team: string;
  role: string;
  avatarColor: string;
  asanaUserId?: string;
  currentCapacity: number; // 0–100 (% of bandwidth used)
  projects: ProjectAssignment[];
  nextAvailableDate: string | null; // ISO date
  skills: string[];
}

export interface Project {
  id: string;
  asanaGid: string;
  name: string;
  status: ProjectStatus;
  team: string;
  dueDate: string | null; // ISO date
  startDate: string | null;
  description: string;
  designers: ProjectAssignment[];
  priority: "high" | "medium" | "low";
  percentComplete: number;
}

export type ProjectStatus =
  | "not_started"
  | "in_progress"
  | "on_hold"
  | "complete"
  | "blocked";

export interface ProjectAssignment {
  designerId: string;
  designerName: string;
  projectId: string;
  projectName: string;
  projectDueDate: string | null;
  projectStatus: ProjectStatus;
  allocation: number; // % of designer's time (e.g. 50 = 50%)
  role: string; // "Lead Designer", "Contributor", etc.
  startDate: string | null;
  endDate: string | null;
}

export interface AvailabilityWindow {
  designerId: string;
  designerName: string;
  team: string;
  role: string;
  availableFrom: string; // ISO date
  availableCapacity: number; // % freed up
  currentProjects: string[];
  freingUpFrom: string[]; // projects ending soonest
}

export interface AsanaProject {
  gid: string;
  name: string;
  notes: string;
  due_on: string | null;
  start_on: string | null;
  completed: boolean;
  custom_fields: AsanaCustomField[];
  members: AsanaMember[];
}

export interface AsanaTask {
  gid: string;
  name: string;
  notes: string;
  due_on: string | null;
  start_on: string | null;
  completed: boolean;
  assignee: AsanaMember | null;
  custom_fields: AsanaCustomField[];
  num_likes: number;
  modified_at: string;
}

export interface AsanaMember {
  gid: string;
  name: string;
  email?: string;
}

export interface AsanaCustomField {
  gid: string;
  name: string;
  type: string;
  text_value?: string | null;
  number_value?: number | null;
  date_value?: { date: string } | null;
  enum_value?: { gid: string; name: string } | null;
  multi_enum_values?: { gid: string; name: string }[];
}

export interface CapacityMetrics {
  totalDesigners: number;
  availableNow: number;
  partiallyAvailable: number;
  fullyBooked: number;
  onPTO: number;
  averageCapacityUsed: number;
  designersFreingUpThisWeek: number;
  designersFreingUpThisMonth: number;
}

export interface BandwidthSnapshot {
  week: string; // "YYYY-WW"
  weekLabel: string; // "Mar 10"
  available: number;
  partial: number;
  fullyBooked: number;
}
