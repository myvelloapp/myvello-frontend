const STORAGE_KEY = "myvello_post_auth_redirect";

export function isSafeInternalPath(path?: string | null): path is string {
  if (!path || typeof path !== "string") return false;
  const trimmed = path.trim();
  return trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\");
}

/**
 * Persist an intended post-auth destination (e.g. `/account/billing?plan=pro&billing=yearly`)
 * in localStorage so it survives Sign Up / Sign In switching, Email OTP, Google OAuth,
 * WhatsApp OTP, and first-time Currency/Timezone onboarding.
 */
export function savePostAuthRedirect(path?: string | null): void {
  if (typeof window === "undefined" || !isSafeInternalPath(path)) return;
  try {
    localStorage.setItem(STORAGE_KEY, path.trim());
  } catch {
    // ignore storage errors
  }
}

export function getPostAuthRedirect(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return isSafeInternalPath(val) ? val : null;
  } catch {
    return null;
  }
}

export function clearPostAuthRedirect(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Capture `?redirect=...` from the current URL into localStorage and return it if safe.
 */
export function capturePostAuthRedirectFromUrl(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const redirectParam = params.get("redirect");
  if (isSafeInternalPath(redirectParam)) {
    savePostAuthRedirect(redirectParam);
    return redirectParam;
  }
  return getPostAuthRedirect();
}

/**
 * Read the pending destination without deleting it (so CurrencyOnboardingModal can still
 * honor it if the user is brand new and hasn't completed onboarding yet).
 */
export function resolvePostAuthDestination(fallback = "/dashboard"): string {
  const fromUrl = capturePostAuthRedirectFromUrl();
  if (fromUrl) return fromUrl;
  return fallback;
}

/**
 * Consume & clear the saved destination once onboarding is complete or destination is reached.
 */
export function consumePostAuthRedirect(fallback = "/dashboard"): string {
  const val = getPostAuthRedirect();
  clearPostAuthRedirect();
  return val || fallback;
}
