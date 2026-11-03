
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request) {
    const { searchParams, origin } = new URL(request.url);

    const code = searchParams.get("code");
    const next = searchParams.get("next") ?? "/resident";

    // Prevent redirects to external websites.
    const safeNext =
        next.startsWith("/") && !next.startsWith("//")
            ? next
            : "/resident";

    const redirectToLogin = (reason) => {
        return NextResponse.redirect(
            `${origin}/login?auth_error=${encodeURIComponent(reason)}`
        );
    };

    // Handle OAuth errors returned by Supabase.
    const oauthError = searchParams.get("error");
    const oauthErrorCode = searchParams.get("error_code");
    const oauthErrorDescription =
        searchParams.get("error_description");

    if (oauthError || oauthErrorCode) {
        console.error("OAuth provider error:", {
            error: oauthError,
            errorCode: oauthErrorCode,
            description: oauthErrorDescription,
        });

        if (oauthErrorCode === "hook_rejected") {
            return redirectToLogin("google_registration_required");
        }

        return redirectToLogin("auth_callback_failed");
    }

    if (!code) {
        return redirectToLogin("auth_callback_failed");
    }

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
                },
            },
        }
    );

    try {
        // Exchange OAuth code for a session.
        const { error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
            console.error("OAuth exchange error:", exchangeError.message);
            return redirectToLogin("auth_callback_failed");
        }

        // Get authenticated user.
        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
            console.error("OAuth user verification failed:", userError);
            return redirectToLogin("auth_callback_failed");
        }

        // Check whether the user has a registered application profile.
        const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("id, role")
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) {
            console.error("OAuth profile verification error:", profileError);

            await supabase.auth.signOut();

            return redirectToLogin("auth_callback_failed");
        }

        // Reject OAuth accounts without an existing application profile.
        if (!profile) {
            await supabase.auth.signOut();

            return redirectToLogin("google_registration_required");
        }

        // Continue to the requested page.
        return NextResponse.redirect(`${origin}${safeNext}`);

    } catch (error) {
        console.error("Unexpected OAuth callback error:", error);

        await supabase.auth.signOut();

        return redirectToLogin("auth_callback_failed");
    }
}
