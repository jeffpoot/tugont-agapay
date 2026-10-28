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
      `${origin}/login?error=${encodeURIComponent(reason)}`
    );
  };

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

  // Exchange the OAuth code for an authenticated session.
  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    console.error(
      "OAuth callback failed:",
      exchangeError.message
    );

    return redirectToLogin("auth_callback_failed");
  }

  // Confirm that authentication succeeded.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return redirectToLogin("auth_callback_failed");
  }

  // Do not reject users based on resident verification status.
  return NextResponse.redirect(`${origin}${safeNext}`);
}