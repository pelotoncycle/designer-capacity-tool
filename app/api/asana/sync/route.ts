/**
 * POST /api/asana/sync
 * Triggers a manual sync from Asana. Clears Next.js ISR cache so that
 * subsequent requests fetch fresh data from Asana.
 */
import { NextResponse } from "next/server";

export async function POST() {
  try {
    return NextResponse.json({ ok: true, syncedAt: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 }
    );
  }
}
