import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { appMode } from "@/config/app-mode";

function getSafeRedirectPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }
  return value;
}

export async function proxy(req: NextRequest) {
  let response = NextResponse.next({
    request: req,
  });

  const redirectWithCookies = (url: URL) => {
    const redirectResponse = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  };

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
          response = NextResponse.next({
            request: req,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, searchParams } = req.nextUrl;

  const isRoot = pathname === "/";
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const hasInviteOrError = searchParams.has("token") || searchParams.has("error");

  // In self-hosted mode (marketing disabled), route unauthenticated root requests to login
  if (!appMode.features.marketing && isRoot && !user) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/login";
    return redirectWithCookies(redirectUrl);
  }

  // Block billing settings route when billing is disabled
  if (!appMode.features.billing && pathname.startsWith("/dashboard/settings/billing")) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    return redirectWithCookies(redirectUrl);
  }

  // In both SaaS and self-hosted modes, redirect already-authenticated users
  // from /, /login, and /signup directly into the app
  if (user && (isRoot || (isAuthPage && !hasInviteOrError))) {
    const { data: mfaData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (mfaData && mfaData.currentLevel === "aal1" && mfaData.nextLevel === "aal2") {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/2fa-verify";
      redirectUrl.search = "";
      return redirectWithCookies(redirectUrl);
    }

    const safeTarget = isAuthPage
      ? getSafeRedirectPath(searchParams.get("next")) ||
        getSafeRedirectPath(searchParams.get("redirectedFrom"))
      : null;

    if (safeTarget?.startsWith("/accept-invite")) {
      return redirectWithCookies(new URL(safeTarget, req.url));
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed, approval_status")
      .eq("id", user.id)
      .maybeSingle();

    const isApproved = profile?.approval_status === "approved";
    const isOnboarded = profile?.onboarding_completed ?? false;

    const redirectUrl = req.nextUrl.clone();
    redirectUrl.search = "";

    if (!isApproved) {
      redirectUrl.pathname = "/pending-approval";
      return redirectWithCookies(redirectUrl);
    }

    if (!isOnboarded) {
      redirectUrl.pathname = "/onboarding";
      return redirectWithCookies(redirectUrl);
    }

    if (safeTarget) {
      return redirectWithCookies(new URL(safeTarget, req.url));
    }

    redirectUrl.pathname = "/dashboard";
    return redirectWithCookies(redirectUrl);
  }

  // Define paths that require authentication
  const protectedPaths = ["/dashboard", "/onboarding", "/pending-approval", "/admin"];

  const isProtectedPath = protectedPaths.some((path) =>
    pathname.startsWith(path)
  );

  // If attempting to access a protected path without a valid user, redirect to login
  if (isProtectedPath && !user) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.search = "";
    redirectUrl.searchParams.set("redirectedFrom", `${pathname}${req.nextUrl.search}`);
    return redirectWithCookies(redirectUrl);
  }

  // If user is logged in, check 2FA, admin approval, and onboarding status for routing
  if (user && isProtectedPath) {
    // Check 2FA requirement (Assurance Level)
    const { data: mfaData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (mfaData && mfaData.currentLevel === "aal1" && mfaData.nextLevel === "aal2") {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/2fa-verify";
      return redirectWithCookies(redirectUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed, approval_status, is_platform_admin")
      .eq("id", user.id)
      .maybeSingle();

    const isApproved = profile?.approval_status === "approved";
    const isOnboarded = profile?.onboarding_completed ?? false;
    const isPlatformAdmin = profile?.is_platform_admin === true;

    // Platform Admin routes: strictly require is_platform_admin
    if (pathname.startsWith("/admin")) {
      if (!isPlatformAdmin) {
        const redirectUrl = req.nextUrl.clone();
        redirectUrl.pathname = isApproved ? "/dashboard" : "/pending-approval";
        return redirectWithCookies(redirectUrl);
      }
      return response;
    }

    // Unapproved users trying to access /dashboard or /onboarding -> /pending-approval
    if (!isApproved && (pathname.startsWith("/dashboard") || pathname.startsWith("/onboarding"))) {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/pending-approval";
      return redirectWithCookies(redirectUrl);
    }

    // Approved users visiting /pending-approval -> /onboarding or /dashboard
    if (isApproved && pathname.startsWith("/pending-approval")) {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = isOnboarded ? "/dashboard" : "/onboarding";
      return redirectWithCookies(redirectUrl);
    }

    // First-time approved user trying to access /dashboard -> Redirect to /onboarding
    if (isApproved && !isOnboarded && pathname.startsWith("/dashboard")) {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/onboarding";
      return redirectWithCookies(redirectUrl);
    }

    // Already onboarded approved user trying to access /onboarding -> Redirect to /dashboard
    if (isApproved && isOnboarded && pathname.startsWith("/onboarding")) {
      const redirectUrl = req.nextUrl.clone();
      redirectUrl.pathname = "/dashboard";
      return redirectWithCookies(redirectUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - api (API routes)
     * - widget.js and widget/* (public embeddable widget assets & iframe)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - auth/callback (OAuth callback endpoint)
     */
    "/((?!api|widget\\.js|widget/|_next/static|_next/image|favicon.ico|auth/callback).*)",
  ],
};