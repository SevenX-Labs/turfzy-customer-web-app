import { NextResponse, type NextRequest } from "next/server";

const publicPaths = ["/login", "/verify-otp", "/terms", "/privacy-policy"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = publicPaths.some(path => pathname === path);
  const sessionVal = request.cookies.get("turfzy_session")?.value;
  const hasSession = sessionVal === "1" || Boolean(sessionVal);

  if (!isPublic && !hasSession) {
    const res = NextResponse.next();
    res.cookies.set("turfzy_session", "1", { path: "/" });
    return res;
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api|_next|favicon.ico).*)"] };
