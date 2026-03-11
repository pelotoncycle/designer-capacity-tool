/**
 * Capacity calculation engine.
 *
 * Converts raw Asana task/project data into Designer bandwidth snapshots,
 * availability windows, and forecast timelines.
 */

import {
  addWeeks,
  format,
  isAfter,
  isBefore,
  isWithinInterval,
  parseISO,
  startOfWeek,
  addDays,
  differenceInDays,
  isValid,
} from "date-fns";
import type {
  Designer,
  Project,
  ProjectAssignment,
  AvailabilityWindow,
  CapacityMetrics,
  BandwidthSnapshot,
  ProjectStatus,
  AsanaTask,
  AsanaProject,
  AsanaCustomField,
} from "@/types";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function safeParseDate(dateStr: string | null): Date | null {
  if (!dateStr) return null;
  const d = parseISO(dateStr);
  return isValid(d) ? d : null;
}

function getCustomFieldValue(
  fields: AsanaCustomField[],
  name: string
): string | null {
  const f = fields.find(
    (cf) => cf.name.toLowerCase() === name.toLowerCase()
  );
  if (!f) return null;
  if (f.text_value) return f.text_value;
  if (f.number_value != null) return String(f.number_value);
  if (f.date_value?.date) return f.date_value.date;
  if (f.enum_value?.name) return f.enum_value.name;
  return null;
}

function getCustomFieldNumber(
  fields: AsanaCustomField[],
  name: string
): number | null {
  const f = fields.find(
    (cf) => cf.name.toLowerCase() === name.toLowerCase()
  );
  return f?.number_value ?? null;
}

function statusFromAsana(raw: string | null): ProjectStatus {
  if (!raw) return "in_progress";
  const lower = raw.toLowerCase();
  if (lower.includes("complete") || lower.includes("done")) return "complete";
  if (lower.includes("hold") || lower.includes("paused")) return "on_hold";
  if (lower.includes("blocked")) return "blocked";
  if (lower.includes("not started")) return "not_started";
  return "in_progress";
}

const AVATAR_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e", "#f97316",
  "#eab308", "#22c55e", "#14b8a6", "#0ea5e9", "#3b82f6",
];

function colorForIndex(i: number): string {
  return AVATAR_COLORS[i % AVATAR_COLORS.length];
}

// ─── Asana → Domain model ────────────────────────────────────────────────────

/**
 * Build Designer + Project domain objects from raw Asana data.
 *
 * Expected custom fields on Asana tasks/projects:
 *   "Allocation (%)"   — number 0-100 (how much of the designer's time)
 *   "Designer Role"    — text ("Lead", "Contributor", etc.)
 *   "Status"           — enum matching ProjectStatus values
 *   "Priority"         — enum ("High", "Medium", "Low")
 *   "% Complete"       — number 0-100
 *   "Team"             — text
 *   "Skills"           — multi-select or comma-separated text
 *
 * If these custom fields don't exist in your workspace the code degrades
 * gracefully, using sensible defaults.
 */
export function buildDomainModels(
  tasks: AsanaTask[],
  projects: AsanaProject[]
): { designers: Designer[]; projects: Project[] } {
  const designerMap = new Map<string, Designer>();
  const projectMap = new Map<string, Project>();

  // ── 1. Index projects ──────────────────────────────────────────────────
  projects.forEach((ap, idx) => {
    const statusRaw = getCustomFieldValue(ap.custom_fields, "Status");
    const priorityRaw = getCustomFieldValue(ap.custom_fields, "Priority");
    const pctRaw = getCustomFieldNumber(ap.custom_fields, "% Complete");
    const team = getCustomFieldValue(ap.custom_fields, "Team") ?? "Design";

    const p: Project = {
      id: ap.gid,
      asanaGid: ap.gid,
      name: ap.name,
      status: ap.completed ? "complete" : statusFromAsana(statusRaw),
      team,
      dueDate: ap.due_on,
      startDate: ap.start_on,
      description: ap.notes ?? "",
      designers: [],
      priority:
        priorityRaw?.toLowerCase() === "high"
          ? "high"
          : priorityRaw?.toLowerCase() === "low"
          ? "low"
          : "medium",
      percentComplete: pctRaw ?? (ap.completed ? 100 : 0),
    };

    projectMap.set(ap.gid, p);
  });

  // ── 2. Build designers from task assignees ────────────────────────────
  let colorIdx = 0;
  tasks.forEach((task) => {
    if (!task.assignee) return;
    const { gid, name, email } = task.assignee;
    if (!designerMap.has(gid)) {
      designerMap.set(gid, {
        id: gid,
        name,
        email: email ?? "",
        team:
          getCustomFieldValue(task.custom_fields, "Team") ?? "Design",
        role:
          getCustomFieldValue(task.custom_fields, "Designer Role") ??
          "Designer",
        avatarColor: colorForIndex(colorIdx++),
        asanaUserId: gid,
        currentCapacity: 0,
        projects: [],
        nextAvailableDate: null,
        skills: [],
      });
    }
  });

  // ── 3. Build assignments from tasks ───────────────────────────────────
  tasks.forEach((task) => {
    if (!task.assignee || task.completed) return;
    const designer = designerMap.get(task.assignee.gid);
    if (!designer) return;

    // Try to match to a project via name substring or GID stored in a field
    const projectGidField = getCustomFieldValue(
      task.custom_fields,
      "Project GID"
    );
    let project =
      (projectGidField ? projectMap.get(projectGidField) : null) ??
      findProjectByName(projectMap, task.name);

    if (!project) {
      // Create a placeholder project from the task itself
      const statusRaw = getCustomFieldValue(task.custom_fields, "Status");
      const priorityRaw = getCustomFieldValue(task.custom_fields, "Priority");
      const pctRaw = getCustomFieldNumber(task.custom_fields, "% Complete");
      project = {
        id: task.gid,
        asanaGid: task.gid,
        name: task.name,
        status: statusFromAsana(statusRaw),
        team:
          getCustomFieldValue(task.custom_fields, "Team") ?? "Design",
        dueDate: task.due_on,
        startDate: task.start_on,
        description: task.notes ?? "",
        designers: [],
        priority:
          priorityRaw?.toLowerCase() === "high"
            ? "high"
            : priorityRaw?.toLowerCase() === "low"
            ? "low"
            : "medium",
        percentComplete: pctRaw ?? 0,
      };
      projectMap.set(task.gid, project);
    }

    const allocation =
      getCustomFieldNumber(task.custom_fields, "Allocation (%)") ?? 50;
    const role =
      getCustomFieldValue(task.custom_fields, "Designer Role") ??
      "Contributor";

    const assignment: ProjectAssignment = {
      designerId: designer.id,
      designerName: designer.name,
      projectId: project.id,
      projectName: project.name,
      projectDueDate: project.dueDate,
      projectStatus: project.status,
      allocation,
      role,
      startDate: task.start_on ?? project.startDate,
      endDate: task.due_on ?? project.dueDate,
    };

    designer.projects.push(assignment);
    project.designers.push(assignment);
  });

  // ── 4. Calculate capacity & next-available date ───────────────────────
  designerMap.forEach((designer) => {
    const activeAssignments = designer.projects.filter(
      (a) =>
        a.projectStatus !== "complete" && a.projectStatus !== "on_hold"
    );

    designer.currentCapacity = Math.min(
      activeAssignments.reduce((sum, a) => sum + a.allocation, 0),
      100
    );

    // Find soonest project end date that frees up meaningful capacity
    const sortedEnds = activeAssignments
      .filter((a) => a.endDate)
      .sort(
        (a, b) =>
          new Date(a.endDate!).getTime() - new Date(b.endDate!).getTime()
      );

    if (sortedEnds.length === 0) {
      designer.nextAvailableDate = null; // already available
    } else if (designer.currentCapacity < 50) {
      designer.nextAvailableDate = new Date().toISOString().split("T")[0]; // now
    } else {
      designer.nextAvailableDate = sortedEnds[0].endDate;
    }

    // Skills from custom fields
    const allSkills = new Set<string>();
    designer.projects.forEach((a) => {
      // In a real workspace, skills would be on the task custom field
      // We derive them from project names heuristically for demo purposes
      if (a.projectName.toLowerCase().includes("mobile")) allSkills.add("Mobile");
      if (a.projectName.toLowerCase().includes("web")) allSkills.add("Web");
      if (a.projectName.toLowerCase().includes("brand")) allSkills.add("Brand");
    });
    designer.skills = Array.from(allSkills);
  });

  return {
    designers: Array.from(designerMap.values()),
    projects: Array.from(projectMap.values()),
  };
}

function findProjectByName(
  map: Map<string, Project>,
  taskName: string
): Project | null {
  const lower = taskName.toLowerCase();
  for (const p of map.values()) {
    if (lower.includes(p.name.toLowerCase().slice(0, 10))) return p;
  }
  return null;
}

// ─── Availability windows ────────────────────────────────────────────────────

/**
 * Returns designers sorted by soonest availability, including how much
 * capacity will free up and which projects are ending.
 */
export function getAvailabilityWindows(
  designers: Designer[],
  afterDate?: Date
): AvailabilityWindow[] {
  const cutoff = afterDate ?? new Date();

  return designers
    .map((d): AvailabilityWindow => {
      const activeProjects = d.projects.filter(
        (a) => a.projectStatus !== "complete"
      );

      // Projects ending soonest (relative to cutoff)
      const endingSoon = activeProjects
        .filter((a) => a.endDate && isAfter(parseISO(a.endDate), cutoff))
        .sort(
          (a, b) =>
            new Date(a.endDate!).getTime() - new Date(b.endDate!).getTime()
        )
        .slice(0, 3);

      const freeCapacity = Math.max(0, 100 - d.currentCapacity);
      const availableFrom =
        freeCapacity >= 25
          ? new Date().toISOString().split("T")[0]
          : d.nextAvailableDate ?? "TBD";

      return {
        designerId: d.id,
        designerName: d.name,
        team: d.team,
        role: d.role,
        availableFrom,
        availableCapacity: freeCapacity,
        currentProjects: activeProjects.map((a) => a.projectName),
        freingUpFrom: endingSoon.map((a) => a.projectName),
      };
    })
    .sort((a, b) => {
      if (a.availableFrom === "TBD") return 1;
      if (b.availableFrom === "TBD") return -1;
      return (
        new Date(a.availableFrom).getTime() -
        new Date(b.availableFrom).getTime()
      );
    });
}

// ─── Team-level metrics ──────────────────────────────────────────────────────

export function computeCapacityMetrics(designers: Designer[]): CapacityMetrics {
  const now = new Date();
  const oneWeek = addDays(now, 7);
  const oneMonth = addDays(now, 30);

  let available = 0;
  let partial = 0;
  let fullyBooked = 0;
  let onPTO = 0;
  let totalCapUsed = 0;
  let freingUpThisWeek = 0;
  let freingUpThisMonth = 0;

  designers.forEach((d) => {
    totalCapUsed += d.currentCapacity;

    if (d.currentCapacity === 0) available++;
    else if (d.currentCapacity < 80) partial++;
    else fullyBooked++;

    if (d.nextAvailableDate) {
      const nd = safeParseDate(d.nextAvailableDate);
      if (nd) {
        if (isBefore(nd, oneWeek)) freingUpThisWeek++;
        else if (isBefore(nd, oneMonth)) freingUpThisMonth++;
      }
    }
  });

  return {
    totalDesigners: designers.length,
    availableNow: available,
    partiallyAvailable: partial,
    fullyBooked,
    onPTO,
    averageCapacityUsed:
      designers.length > 0
        ? Math.round(totalCapUsed / designers.length)
        : 0,
    designersFreingUpThisWeek: freingUpThisWeek,
    designersFreingUpThisMonth: freingUpThisMonth,
  };
}

// ─── 8-week bandwidth forecast ───────────────────────────────────────────────

/**
 * Generates a week-by-week forecast of team bandwidth for the next `weeks` weeks.
 * Useful for the capacity chart.
 */
export function buildBandwidthForecast(
  designers: Designer[],
  weeks = 8
): BandwidthSnapshot[] {
  const snapshots: BandwidthSnapshot[] = [];
  const now = new Date();

  for (let i = 0; i < weeks; i++) {
    const weekStart = addWeeks(startOfWeek(now), i);
    const weekEnd = addDays(weekStart, 6);
    const label = format(weekStart, "MMM d");

    let available = 0;
    let partial = 0;
    let fullyBooked = 0;

    designers.forEach((d) => {
      // Find active assignments during this week
      const activeThisWeek = d.projects.filter((a) => {
        if (a.projectStatus === "complete") return false;
        const end = safeParseDate(a.endDate);
        const start = safeParseDate(a.startDate);
        if (end && isBefore(end, weekStart)) return false; // already done
        if (start && isAfter(start, weekEnd)) return false; // not started yet
        return true;
      });

      const cap = Math.min(
        activeThisWeek.reduce((s, a) => s + a.allocation, 0),
        100
      );

      if (cap === 0) available++;
      else if (cap < 80) partial++;
      else fullyBooked++;
    });

    snapshots.push({
      week: format(weekStart, "yyyy-ww"),
      weekLabel: label,
      available,
      partial,
      fullyBooked,
    });
  }

  return snapshots;
}

// ─── Mock / seed data (used when Asana creds are absent) ─────────────────────

export function getMockData(): { designers: Designer[]; projects: Project[] } {
  const today = new Date();
  const fmt = (d: Date) => format(d, "yyyy-MM-dd");

  const projects: Project[] = [
    {
      id: "p1", asanaGid: "p1", name: "App Checkout Redesign", status: "in_progress",
      team: "Consumer", dueDate: fmt(addDays(today, 14)), startDate: fmt(addDays(today, -10)),
      description: "Full redesign of the checkout flow.", designers: [], priority: "high", percentComplete: 60,
    },
    {
      id: "p2", asanaGid: "p2", name: "Peloton Guide Onboarding", status: "in_progress",
      team: "CFX", dueDate: fmt(addDays(today, 7)), startDate: fmt(addDays(today, -20)),
      description: "Onboarding flow for Guide hardware.", designers: [], priority: "high", percentComplete: 85,
    },
    {
      id: "p3", asanaGid: "p3", name: "Member Profile Refresh", status: "in_progress",
      team: "Consumer", dueDate: fmt(addDays(today, 21)), startDate: fmt(addDays(today, -5)),
      description: "Visual refresh of the member profile pages.", designers: [], priority: "medium", percentComplete: 30,
    },
    {
      id: "p4", asanaGid: "p4", name: "FY26 Design System Tokens", status: "in_progress",
      team: "Design Platform", dueDate: fmt(addDays(today, 45)), startDate: fmt(addDays(today, -3)),
      description: "Update design tokens for FY26 brand refresh.", designers: [], priority: "medium", percentComplete: 15,
    },
    {
      id: "p5", asanaGid: "p5", name: "Tread Run Metrics UI", status: "not_started",
      team: "CFX", dueDate: fmt(addDays(today, 60)), startDate: fmt(addDays(today, 10)),
      description: "New run metrics display for Tread+.", designers: [], priority: "high", percentComplete: 0,
    },
    {
      id: "p6", asanaGid: "p6", name: "Web Homepage Campaign", status: "in_progress",
      team: "Ecomm", dueDate: fmt(addDays(today, 5)), startDate: fmt(addDays(today, -15)),
      description: "Spring campaign homepage design.", designers: [], priority: "medium", percentComplete: 90,
    },
    {
      id: "p7", asanaGid: "p7", name: "Push Notification Templates", status: "complete",
      team: "Consumer", dueDate: fmt(addDays(today, -2)), startDate: fmt(addDays(today, -30)),
      description: "Notification template library.", designers: [], priority: "low", percentComplete: 100,
    },
    {
      id: "p8", asanaGid: "p8", name: "iOS Widget Redesign", status: "on_hold",
      team: "Consumer", dueDate: fmt(addDays(today, 90)), startDate: null,
      description: "Lock screen and home screen widgets.", designers: [], priority: "low", percentComplete: 5,
    },
  ];

  const makeAssignment = (
    d: Omit<Designer, "currentCapacity" | "nextAvailableDate" | "projects">,
    assignments: Omit<ProjectAssignment, "designerId" | "designerName">[]
  ): Designer => {
    const projectAssignments: ProjectAssignment[] = assignments.map((a) => ({
      ...a,
      designerId: d.id,
      designerName: d.name,
    }));

    // Link back to project objects
    projectAssignments.forEach((pa) => {
      const p = projects.find((pr) => pr.id === pa.projectId);
      if (p && !p.designers.some((pd) => pd.designerId === pa.designerId)) {
        p.designers.push(pa);
      }
    });

    const activeCapacity = projectAssignments
      .filter((a) => a.projectStatus !== "complete" && a.projectStatus !== "on_hold")
      .reduce((s, a) => s + a.allocation, 0);

    const sortedEnds = projectAssignments
      .filter((a) => a.endDate && a.projectStatus !== "complete")
      .sort((a, b) => new Date(a.endDate!).getTime() - new Date(b.endDate!).getTime());

    const nextAvailable =
      activeCapacity < 50
        ? fmt(today)
        : sortedEnds[0]?.endDate ?? null;

    return {
      ...d,
      projects: projectAssignments,
      currentCapacity: Math.min(activeCapacity, 100),
      nextAvailableDate: nextAvailable,
    };
  };

  const designers: Designer[] = [
    makeAssignment(
      { id: "d1", name: "Aisha Johnson", email: "aisha.johnson@onepeloton.com", team: "Consumer", role: "Senior Designer", avatarColor: "#6366f1", asanaUserId: "d1", skills: ["Mobile", "Web"] },
      [
        { projectId: "p1", projectName: "App Checkout Redesign", projectDueDate: fmt(addDays(today, 14)), projectStatus: "in_progress", allocation: 70, role: "Lead Designer", startDate: fmt(addDays(today, -10)), endDate: fmt(addDays(today, 14)) },
        { projectId: "p3", projectName: "Member Profile Refresh", projectDueDate: fmt(addDays(today, 21)), projectStatus: "in_progress", allocation: 20, role: "Contributor", startDate: fmt(addDays(today, -5)), endDate: fmt(addDays(today, 21)) },
      ]
    ),
    makeAssignment(
      { id: "d2", name: "Marcus Rivera", email: "marcus.rivera@onepeloton.com", team: "CFX", role: "Lead Designer", avatarColor: "#8b5cf6", asanaUserId: "d2", skills: ["Hardware", "UX"] },
      [
        { projectId: "p2", projectName: "Peloton Guide Onboarding", projectDueDate: fmt(addDays(today, 7)), projectStatus: "in_progress", allocation: 100, role: "Lead Designer", startDate: fmt(addDays(today, -20)), endDate: fmt(addDays(today, 7)) },
      ]
    ),
    makeAssignment(
      { id: "d3", name: "Priya Patel", email: "priya.patel@onepeloton.com", team: "Design Platform", role: "Design Systems Lead", avatarColor: "#ec4899", asanaUserId: "d3", skills: ["Design Systems", "Tokens"] },
      [
        { projectId: "p4", projectName: "FY26 Design System Tokens", projectDueDate: fmt(addDays(today, 45)), projectStatus: "in_progress", allocation: 60, role: "Lead Designer", startDate: fmt(addDays(today, -3)), endDate: fmt(addDays(today, 45)) },
      ]
    ),
    makeAssignment(
      { id: "d4", name: "Jordan Kim", email: "jordan.kim@onepeloton.com", team: "Ecomm", role: "Designer", avatarColor: "#f97316", asanaUserId: "d4", skills: ["Web", "Brand"] },
      [
        { projectId: "p6", projectName: "Web Homepage Campaign", projectDueDate: fmt(addDays(today, 5)), projectStatus: "in_progress", allocation: 80, role: "Lead Designer", startDate: fmt(addDays(today, -15)), endDate: fmt(addDays(today, 5)) },
        { projectId: "p7", projectName: "Push Notification Templates", projectDueDate: fmt(addDays(today, -2)), projectStatus: "complete", allocation: 20, role: "Contributor", startDate: fmt(addDays(today, -30)), endDate: fmt(addDays(today, -2)) },
      ]
    ),
    makeAssignment(
      { id: "d5", name: "Sam Torres", email: "sam.torres@onepeloton.com", team: "CFX", role: "Senior Designer", avatarColor: "#22c55e", asanaUserId: "d5", skills: ["Hardware", "Motion"] },
      [
        { projectId: "p2", projectName: "Peloton Guide Onboarding", projectDueDate: fmt(addDays(today, 7)), projectStatus: "in_progress", allocation: 40, role: "Contributor", startDate: fmt(addDays(today, -20)), endDate: fmt(addDays(today, 7)) },
        { projectId: "p5", projectName: "Tread Run Metrics UI", projectDueDate: fmt(addDays(today, 60)), projectStatus: "not_started", allocation: 40, role: "Lead Designer", startDate: fmt(addDays(today, 10)), endDate: fmt(addDays(today, 60)) },
      ]
    ),
    makeAssignment(
      { id: "d6", name: "Lily Chen", email: "lily.chen@onepeloton.com", team: "Consumer", role: "Designer", avatarColor: "#14b8a6", asanaUserId: "d6", skills: ["Mobile", "Illustration"] },
      [
        { projectId: "p3", projectName: "Member Profile Refresh", projectDueDate: fmt(addDays(today, 21)), projectStatus: "in_progress", allocation: 50, role: "Lead Designer", startDate: fmt(addDays(today, -5)), endDate: fmt(addDays(today, 21)) },
        { projectId: "p8", projectName: "iOS Widget Redesign", projectDueDate: fmt(addDays(today, 90)), projectStatus: "on_hold", allocation: 10, role: "Contributor", startDate: null, endDate: fmt(addDays(today, 90)) },
      ]
    ),
    makeAssignment(
      { id: "d7", name: "Devon Washington", email: "devon.washington@onepeloton.com", team: "Consumer", role: "Senior Designer", avatarColor: "#0ea5e9", asanaUserId: "d7", skills: ["Web", "Mobile"] },
      []
    ),
    makeAssignment(
      { id: "d8", name: "Nadia Osei", email: "nadia.osei@onepeloton.com", team: "Ecomm", role: "Designer", avatarColor: "#f43f5e", asanaUserId: "d8", skills: ["Brand", "Web"] },
      [
        { projectId: "p1", projectName: "App Checkout Redesign", projectDueDate: fmt(addDays(today, 14)), projectStatus: "in_progress", allocation: 30, role: "Contributor", startDate: fmt(addDays(today, -10)), endDate: fmt(addDays(today, 14)) },
      ]
    ),
  ];

  return { designers, projects };
}
