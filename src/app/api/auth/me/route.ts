import { NextResponse } from "next/server";
import { canAccessUserManagement } from "@/lib/auth/admin-users-auth";
import { countPendingRegistrations } from "@/lib/auth/store";
import { readSessionCookie } from "@/lib/auth/session";
import { refreshSessionFromStore } from "@/lib/auth/session-refresh";

export async function GET(request: Request) {
  const session = readSessionCookie(request.headers.get("cookie"));
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  // Role changed (e.g. manager → ROP) or quiz approved while logged in: refresh the signed cookie.
  const refreshed = await refreshSessionFromStore(session);

  let pendingRegistrationCount = 0;
  if (canAccessUserManagement(refreshed.session.accessLevel)) {
    try {
      pendingRegistrationCount = await countPendingRegistrations();
    } catch {
      pendingRegistrationCount = 0;
    }
  }

  const response = NextResponse.json({ user: refreshed.session, pendingRegistrationCount });
  if (refreshed.setCookie) response.headers.set("Set-Cookie", refreshed.setCookie);
  return response;
}
