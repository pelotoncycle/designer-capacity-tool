/**
 * Asana API client for the Designer Capacity Tool.
 *
 * Uses the Asana REST API v1 directly via fetch.
 * Required env vars:
 *   ASANA_ACCESS_TOKEN   — Personal Access Token (or service account token)
 *   ASANA_WORKSPACE_GID  — Your Asana workspace GID
 *   ASANA_PROJECT_GIDS   — Comma-separated list of project GIDs to track
 *                          (can be overridden per-call)
 */

import type {
  AsanaProject,
  AsanaTask,
  AsanaMember,
} from "@/types";

const BASE_URL = "https://app.asana.com/api/1.0";

function getHeaders() {
  const token = process.env.ASANA_ACCESS_TOKEN;
  if (!token) {
    throw new Error(
      "ASANA_ACCESS_TOKEN is not set. Add it to your .env.local file."
    );
  }
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

async function asanaFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: getHeaders(),
    next: { revalidate: 300 }, // Cache for 5 min (Next.js ISR)
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(
      `Asana API error ${res.status} on ${path}: ${body}`
    );
  }

  const json = await res.json();
  return json.data as T;
}

/**
 * Paginate through all tasks in a project.
 * Asana returns max 100 tasks per page; we follow next_page.offset until done.
 */
async function paginateAsanaTasks(projectGid: string): Promise<AsanaTask[]> {
  const token = process.env.ASANA_ACCESS_TOKEN;
  if (!token) throw new Error("ASANA_ACCESS_TOKEN is not set.");

  const optFields = [
    "gid",
    "name",
    "notes",
    "due_on",
    "start_on",
    "completed",
    "assignee.gid",
    "assignee.name",
    "assignee.email",
    "custom_fields",
    "modified_at",
    "num_likes",
  ].join(",");

  const allTasks: AsanaTask[] = [];
  let offset: string | null = null;

  do {
    const params = new URLSearchParams({
      project: projectGid,
      limit: "100",
      opt_fields: optFields,
    });
    if (offset) params.set("offset", offset);

    const res = await fetch(`${BASE_URL}/tasks?${params}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Asana tasks fetch error ${res.status}: ${body}`);
    }

    const json = await res.json();
    allTasks.push(...(json.data as AsanaTask[]));
    offset = json.next_page?.offset ?? null;
  } while (offset !== null);

  return allTasks;
}

/** Fetch a single project's metadata. */
export async function getProject(projectGid: string): Promise<AsanaProject> {
  return asanaFetch<AsanaProject>(
    `/projects/${projectGid}?opt_fields=gid,name,notes,due_on,start_on,completed,custom_fields,members.gid,members.name,members.email`
  );
}

/** Fetch all tasks for one or more projects. */
export async function getTasksForProjects(
  projectGids: string[]
): Promise<AsanaTask[]> {
  const results = await Promise.all(
    projectGids.map((gid) => paginateAsanaTasks(gid))
  );
  return results.flat();
}

/** Get workspace members (designers). */
export async function getWorkspaceMembers(): Promise<AsanaMember[]> {
  const workspaceGid = process.env.ASANA_WORKSPACE_GID;
  if (!workspaceGid) throw new Error("ASANA_WORKSPACE_GID is not set.");

  return asanaFetch<AsanaMember[]>(
    `/workspaces/${workspaceGid}/users?opt_fields=gid,name,email`
  );
}

/** Get all projects in the workspace (optionally filtered by team GID). */
export async function getWorkspaceProjects(teamGid?: string): Promise<AsanaProject[]> {
  const workspaceGid = process.env.ASANA_WORKSPACE_GID;
  if (!workspaceGid) throw new Error("ASANA_WORKSPACE_GID is not set.");

  const optFields =
    "gid,name,notes,due_on,start_on,completed,custom_fields,members.gid,members.name";

  if (teamGid) {
    return asanaFetch<AsanaProject[]>(
      `/teams/${teamGid}/projects?opt_fields=${optFields}&limit=100`
    );
  }

  return asanaFetch<AsanaProject[]>(
    `/workspaces/${workspaceGid}/projects?opt_fields=${optFields}&limit=100&archived=false`
  );
}

/** Get the configured project GIDs from the environment. */
export function getConfiguredProjectGids(): string[] {
  const raw = process.env.ASANA_PROJECT_GIDS ?? "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
