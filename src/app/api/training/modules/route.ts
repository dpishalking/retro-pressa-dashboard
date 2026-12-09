import { NextResponse } from "next/server";
import { listTrackModules } from "@/lib/training/track-modules";
import type { TrackStageId } from "@/types/training";
import { readSessionCookie } from "@/lib/auth/session";
import { redactForSession } from "@/lib/training/redact";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const stage = searchParams.get("stage") as TrackStageId | null;

  if (stage !== "crm" && stage !== "practice") {
    return NextResponse.json({ error: "stage must be crm or practice" }, { status: 400 });
  }

  const session = readSessionCookie(request.headers.get("cookie"));
  const modules = (await listTrackModules(stage)).map((module) => redactForSession(module, session));
  return NextResponse.json({ modules });
}
