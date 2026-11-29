// src/lib/supabase/session-policy.js
export const REMEMBER_INTENT = 'ta-remember-intent';
export const REMEMBER_SESSION = 'ta-remember-session';
export const REMEMBER_SECONDS = 30 * 24 * 60 * 60;

export function isAuthCookie(name) {
    const project = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
    const base = `sb-${project}-auth-token`;
    return name === base || name.startsWith(`${base}.`);
}

export function sessionOptions(options = {}, remember = false) {
    // Keep deletion cookies intact, including expired chunk cookies.
    if (options.maxAge === 0 || (options.expires && new Date(options.expires).getTime() <= Date.now())) return options;
    const { maxAge, expires, ...rest } = options;
    return remember ? { ...rest, maxAge: REMEMBER_SECONDS } : rest;
}

export function preferenceOptions(secure, persistent = false) {
    return { path: '/', sameSite: 'lax', secure, ...(persistent ? { maxAge: REMEMBER_SECONDS } : {}) };
}
