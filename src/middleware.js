import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";

import {
    REMEMBER_INTENT,
    REMEMBER_SESSION,
    isAuthCookie,
    sessionOptions,
    preferenceOptions
} from "@/lib/supabase/session-policy";

export async function middleware(request) {

    let response = NextResponse.next({ request });

    const secure =
        request.nextUrl.protocol === "https:";

    const baseOptions =
        preferenceOptions(secure);

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {

                getAll: () =>
                    request.cookies.getAll(),

                setAll(cookiesToSet, headers) {

                    cookiesToSet.forEach(({ name, value }) => {
                        request.cookies.set(name, value);
                    });

                    const previous = response;

                    response = NextResponse.next({ request });

                    previous.cookies.getAll().forEach(cookie => {
                        response.cookies.set(cookie);
                    });

                    cookiesToSet.forEach(
                        ({ name, value, options }) => {

                            response.cookies.set(
                                name,
                                value,
                                sessionOptions(
                                    options,
                                    isAuthCookie(name) &&
                                    Boolean(
                                        request.cookies.get(
                                            REMEMBER_SESSION
                                        )?.value
                                    )
                                )
                            );

                        }
                    );

                    if (headers) {

                        for (
                            const [key, value]
                            of Object.entries(headers)
                        ) {

                            response.headers.set(key, value);

                        }

                    }

                }

            }
        }
    );

    /* =====================================================
       REDIRECT WHILE PRESERVING COOKIES
       ===================================================== */

    function redirectTo(path) {

        const result = NextResponse.redirect(
            new URL(path, request.url)
        );

        response.cookies.getAll().forEach(cookie => {

            result.cookies.set(cookie);

        });

        result.headers.set(
            "Cache-Control",
            "private, no-store"
        );

        return result;

    }

    /* =====================================================
       APPLY REMEMBER ME SESSION PERSISTENCE
       ===================================================== */

    function applyPersistence(
        remember,
        sessionId,
        consumeIntent = true
    ) {

        const opts =
            preferenceOptions(secure, remember);

        for (
            const { name, value }
            of request.cookies.getAll()
        ) {

            if (isAuthCookie(name) && value) {

                response.cookies.set(
                    name,
                    value,
                    opts
                );

            }

        }

        response.cookies.set(
            REMEMBER_SESSION,
            remember ? sessionId : "",
            remember
                ? opts
                : {
                    ...baseOptions,
                    maxAge: 0
                }
        );

        if (consumeIntent) {

            response.cookies.set(
                REMEMBER_INTENT,
                "",
                {
                    ...baseOptions,
                    maxAge: 0
                }
            );

        }

        response.headers.set(
            "Cache-Control",
            "private, no-store"
        );

    }

    /* =====================================================
       IDENTIFY CURRENT ROUTE
       ===================================================== */

    const pathname = request.nextUrl.pathname;

    const protectedRoute = [
        "/resident",
        "/admin",
        "/superadmin",
        "/auth/role-redirect"
    ].some(path =>
        pathname === path ||
        pathname.startsWith(path + "/")
    );

    /* Include the actual landing page */

    const entryRoute = [
        "/",
        "/landing",
        "/login"
    ].includes(
        pathname.replace(/\/+$/, "") || "/"
    );

    /* =====================================================
       VERIFY AUTHENTICATION
       ===================================================== */

    const { data, error } =
        await supabase.auth.getClaims();

    if (!protectedRoute && !entryRoute) {

        return response;

    }

    if (
        entryRoute &&
        (error || !data?.claims?.sub)
    ) {

        return response;

    }

    /* Do not consume login intent before login completes */

    if (
        entryRoute &&
        !request.cookies.get(REMEMBER_SESSION)?.value
    ) {

        return response;

    }

    if (error || !data?.claims?.sub) {

        response.cookies.set(
            REMEMBER_SESSION,
            "",
            {
                ...baseOptions,
                maxAge: 0
            }
        );

        response.cookies.set(
            REMEMBER_INTENT,
            "",
            {
                ...baseOptions,
                maxAge: 0
            }
        );

        return redirectTo("/login");

    }

    /* =====================================================
       VERIFY MULTI-FACTOR AUTHENTICATION
       ===================================================== */

    const {
        data: aal,
        error: aalError
    } = await supabase.auth.mfa
        .getAuthenticatorAssuranceLevel();

    if (
        aalError ||
        !aal?.currentLevel ||
        !aal?.nextLevel ||
        (
            aal.nextLevel === "aal2" &&
            aal.currentLevel !== "aal2"
        )
    ) {

        if (entryRoute) {

            return response;

        }

        applyPersistence(false, "", false);

        return redirectTo("/auth/verify-mfa");

    }

    /* =====================================================
       VERIFY ACCOUNT ROLE
       ===================================================== */

    const userId = data.claims.sub;
    const sessionId = data.claims.session_id;

    const [roleResult, profileResult] =
        await Promise.all([

            supabase
                .from("user_roles")
                .select("role")
                .eq("user_id", userId)
                .maybeSingle(),

            supabase
                .from("profiles")
                .select("role")
                .eq("id", userId)
                .maybeSingle()

        ]);

    const resident =
        !roleResult.error &&
        !profileResult.error &&
        roleResult.data?.role === "resident" &&
        profileResult.data?.role === "resident";

    /* =====================================================
       CHECK REMEMBER ME STATUS
       ===================================================== */

    const requested =
        request.cookies.get(
            REMEMBER_INTENT
        )?.value === "1";

    const alreadyRemembered = Boolean(

        sessionId &&

        request.cookies.get(
            REMEMBER_SESSION
        )?.value === sessionId

    );

    /* =====================================================
       AUTOMATIC RESIDENT REDIRECTION

       Supported entry routes:
       /
       /landing
       /login
       ===================================================== */

    if (entryRoute) {

        if (resident && alreadyRemembered) {

            applyPersistence(
                true,
                sessionId
            );

            return redirectTo("/resident");

        }

        applyPersistence(false, "", false);

        return response;

    }

    /* =====================================================
       APPLY SESSION POLICY

       Persistent authentication is exclusive to residents.
       ===================================================== */

    applyPersistence(

        Boolean(
            resident &&
            sessionId &&
            (requested || alreadyRemembered)
        ),

        sessionId || ""

    );

    return response;

}

/* =========================================================
   MIDDLEWARE MATCHER
   ========================================================= */

export const config = {

    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"
    ],

};