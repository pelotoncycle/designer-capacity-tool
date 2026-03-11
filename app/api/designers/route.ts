import { NextResponse } from "next/server";
import { getTasksForProjects, getWorkspaceProjects, getConfiguredProjectGids } from "@/lib/asana";
import { buildDomainModels, getMockData } from "@/lib/capacity";

export async function GET() {
  // If no Asana credentials are configured, return mock data
  if (!process.env.ASANA_ACCESS_TOKEN) {
    const { designers } = getMockData();
    return NextResponse.json({ designers, source: "mock" });
  }

  try {
    const projectGids = getConfiguredProjectGids();

    const [tasks, projects] = await Promise.all([
      getTasksForProjects(projectGids),
      getWorkspaceProjects(),
    ]);

    const { designers } = buildDomainModels(tasks, projects);
    return NextResponse.json({ designers, source: "asana" });
  } catch (err) {
    console.error("[/api/designers] Error:", err);
    // Fall back to mock data on error
    const { designers } = getMockData();
    return NextResponse.json({
      designers,
      source: "mock",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
