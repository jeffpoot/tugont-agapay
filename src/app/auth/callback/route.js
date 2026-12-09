import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request) {

    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get("code");

    const redirectToLogin = (reason) => {
        return NextResponse.redirect(
            `${origin}/login?auth_error=${encodeURIComponent(reason)}`
        );
    };

    /* =========================================================
       OAUTH PROVIDER ERROR HANDLING
       ========================================================= */

    const oauthError = searchParams.get("error");
    const oauthErrorCode = searchParams.get("error_code");
    const oauthErrorDescription = searchParams.get("error_description");

    if (oauthError || oauthErrorCode) {

        console.error("OAuth provider error:", {
            error: oauthError,
            errorCode: oauthErrorCode,
            description: oauthErrorDescription
        });

        if (oauthErrorCode === "hook_rejected") {
            return redirectToLogin("google_registration_required");
        }

        return redirectToLogin("auth_callback_failed");
    }

    if (!code) {
        return redirectToLogin("auth_callback_failed");
    }

    /* =========================================================
       SUPABASE SERVER CLIENT
       ========================================================= */

    const cookieStore = await cookies();

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                }
            }
        }
    );

    try {

        /* =====================================================
           EXCHANGE AUTHORIZATION CODE
           ===================================================== */

        const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {

            console.error("OAuth exchange error:", exchangeError.message);

            return redirectToLogin("auth_callback_failed");
        }

        /* =====================================================
           VERIFY AUTHENTICATED USER
           ===================================================== */

        const {
            data: { user },
            error: userError
        } = await supabase.auth.getUser();

        if (userError || !user) {

            console.error("OAuth user verification failed:", userError);

            return redirectToLogin("auth_callback_failed");
        }

        /* =====================================================
           CENTRALIZED ACCOUNT AUTHORIZATION
           ===================================================== */

        return NextResponse.redirect(
            `${origin}/auth/role-redirect`
        );

    } catch (error) {

        console.error("Unexpected OAuth callback error:", error);

        await supabase.auth.signOut();

        return redirectToLogin("auth_callback_failed");

    }

}