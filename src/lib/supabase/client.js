import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { REMEMBER_INTENT, REMEMBER_SESSION, isAuthCookie, sessionOptions, preferenceOptions } from './session-policy';

function readCookies() {
    return typeof document === 'undefined' ? [] : parseCookieHeader(document.cookie);
}

function writeCookie(name, value, options) {
    if (typeof document !== 'undefined') document.cookie = serializeCookieHeader(name, value, options);
}

export function setRememberIntent(checked) {
    const options = preferenceOptions(window.location.protocol === 'https:');
    writeCookie(REMEMBER_SESSION, '', { ...options, maxAge: 0 });
    writeCookie(REMEMBER_INTENT, checked ? '1' : '', checked ? options : { ...options, maxAge: 0 });
    // Downgrade any previous session before initiating another login.
    for (const { name, value } of readCookies()) {
        if (isAuthCookie(name)) writeCookie(name, value, options);
    }
}

// Called only after the login page has validated both roles and MFA.
export async function finalizeRememberSession(supabase, enabled) {
    const options = preferenceOptions(window.location.protocol === 'https:');
    let sessionId = '';
    if (enabled) {
        const { data, error } = await supabase.auth.getClaims();
        if (error || !data?.claims?.session_id) {
            throw new Error('Unable to establish a remembered session. Please try again.');
        }
        sessionId = data.claims.session_id;
    }
    const authCookies = readCookies().filter(c => isAuthCookie(c.name) && c.value);
    if (!authCookies.length) throw new Error('Authentication cookies are missing. Please try again.');
    const lifetime = preferenceOptions(window.location.protocol === 'https:', enabled);
    for (const { name, value } of authCookies) writeCookie(name, value, lifetime);
    writeCookie(REMEMBER_SESSION, sessionId, enabled ? lifetime : { ...options, maxAge: 0 });
    writeCookie(REMEMBER_INTENT, '', { ...options, maxAge: 0 });
}

export function createClient() {
    return createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll: readCookies,
                setAll(cookiesToSet) {
                    const remember = readCookies().some(c => c.name === REMEMBER_SESSION && c.value);
                    for (const { name, value, options } of cookiesToSet) {
                        writeCookie(name, value, sessionOptions(options, isAuthCookie(name) && remember));
                    }
                    if (cookiesToSet.some(c => isAuthCookie(c.name)) && !readCookies().some(c => isAuthCookie(c.name) && c.value)) {
                        const options = { ...preferenceOptions(window.location.protocol === 'https:'), maxAge: 0 };
                        writeCookie(REMEMBER_SESSION, '', options);
                        writeCookie(REMEMBER_INTENT, '', options);
                    }
                }
            }
        }
    );
}
  