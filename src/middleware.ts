import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const accessCookie = request.cookies.get("turfzy_access_token")?.value;
  const hasToken =
    Boolean(accessCookie) && accessCookie !== "dev_player_session";

  // Only auto-redirect away from auth pages when a real access token cookie exists.
  // Protected route checks run in AppShell after client hydration so localStorage tokens
  // are never dropped during SSR or on LAN HTTP refresh.
  if ((pathname === "/login" || pathname === "/verify-otp") && hasToken) {
    const redirectParam = request.nextUrl.searchParams.get("redirect");
    const safeRedirect =
      redirectParam && redirectParam.startsWith("/") ? redirectParam : "/home";
    return NextResponse.redirect(new URL(safeRedirect, request.url));
  }

  void search;
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next|\\.well-known|favicon.ico).*)"] };
