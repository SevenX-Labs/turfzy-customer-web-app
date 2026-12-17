import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessCookie = request.cookies.get("turfzy_access_token")?.value;
  const hasToken =
    Boolean(accessCookie) && accessCookie !== "dev_player_session";

  // Only auto-redirect away from auth pages when a real access token cookie exists.
  // Protected route checks run in AppShell after client hydration so localStorage tokens
  // are never dropped during SSR or on LAN HTTP refresh.
  if ((pathname === "/login" || pathname === "/verify-otp") && hasToken) {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next|favicon.ico).*)"] };
