import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that require an active authenticated session
const PROTECTED_PREFIXES = [
  "/account",
  "/admin",
  "/dashboard",
  "/documents",
  "/emis",
  "/family",
  "/notifications",
  "/payment-history",
  "/reminders",
  "/settings",
  "/subscriptions",
  "/vehicles",
];

// Routes reserved for unauthenticated users (redirect to dashboard/emis if already logged in)
const AUTH_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("myvello_token")?.value;

  const isProtectedRoute = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  const isAuthRoute = AUTH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // If unauthenticated user tries to access any protected account page, redirect immediately to login
  if (isProtectedRoute && !token) {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // If already authenticated user visits root '/' or login/register, redirect directly to dashboard
  if ((pathname === "/" || isAuthRoute) && token) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api routes
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, images, icons
     */
    "/((?!api|_next/static|_next/image|images|icons|favicon\\.ico|favicon\\.svg|favicon-16x16\\.png|favicon-32x32\\.png|icon\\.png|apple-icon\\.png|opengraph-image\\.png|sw\\.js|manifest\\.json|robots\\.txt|sitemap\\.xml|llms\\.txt|pdf\\.worker\\.min\\.mjs|myvello\\.mobileconfig).*)",
  ],
};
