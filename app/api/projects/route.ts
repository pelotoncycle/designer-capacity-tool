import { NextResponse } from "next/server";
import { getTasksForProjects, getWorkspaceProjects, getConfiguredProjectGids } from "@/lib/asana";
import { buildDomainModels, getMockData } from "@/lib/capacity";

export async function GET() {
  if (!process.env.ASANA_ACCESS_TOKEN) {
    const { projects } = getMockData();
    return NextResponse.json({ projects, source: "mock" });
  }

  try {
    const projectGids = getConfiguredProjectGids();

    const [tasks, projects] = await Promise.all([
      getTasksForProjects(projectGids),
      getWorkspaceProjects(),
    ]);

    const { projects: domainProjects } = buildDomainModels(tasks, projects);
    return NextResponse.json({ projects: domainProjects, source: "asana" });
  } catch (err) {
    console.error("[/api/projects] Error:", err);
    const { projects } = getMockData();
    return NextResponse.json({
      projects,
      source: "mock",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
