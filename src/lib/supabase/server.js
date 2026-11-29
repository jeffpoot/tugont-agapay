import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { REMEMBER_SESSION, isAuthCookie, sessionOptions } from './session-policy';

export async function createClient() {
    const cookieStore = await cookies();
    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll() { return cookieStore.getAll(); },
                setAll(cookiesToSet) {
                    try {
                        const remember = Boolean(cookieStore.get(REMEMBER_SESSION)?.value);
                        for (const { name, value, options } of cookiesToSet) {
                            cookieStore.set(name, value, sessionOptions(options, isAuthCookie(name) && remember));
                        }
                        if (cookiesToSet.some(c => isAuthCookie(c.name)) && !cookieStore.getAll().some(c => isAuthCookie(c.name) && c.value)) {
                            cookieStore.delete(REMEMBER_SESSION);
                            cookieStore.delete('ta-remember-intent');
                        }
                    } catch {
                        // Server Components cannot set cookies; Proxy handles refresh.
                    }
                }
            }
        }
    );
}
