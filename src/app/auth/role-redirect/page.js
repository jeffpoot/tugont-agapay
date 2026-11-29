
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RoleRedirectPage() {
    const router = useRouter();

    useEffect(() => {
        let cancelled = false;

        async function redirectByRole() {
            const supabase = createClient();

            try {
                const {
                    data: { user },
                    error: userError
                } = await supabase.auth.getUser();

                if (userError || !user) {
                    throw new Error("Unable to verify your account.");
                }

                const { data: profile, error: profileError } = await supabase
                    .from("profiles")
                    .select("role")
                    .eq("id", user.id)
                    .maybeSingle();

                if (profileError) {
                    throw profileError;
                }

                if (!profile) {
                    await supabase.auth.signOut();

                    if (!cancelled) {
                        router.replace("/login?auth_error=profile_not_found");
                    }
                    return;
                }

                if (profile.role === "admin") {
                    if (!cancelled) {
                        router.replace("/admin/Overview");
                        router.refresh();
                    }
                    return;
                }

                if (profile.role === "resident") {
                    if (!cancelled) {
                        router.replace("/resident");
                        router.refresh();
                    }
                    return;
                }

                await supabase.auth.signOut();

                if (!cancelled) {
                    router.replace("/login?auth_error=invalid_role");
                }

            } catch (error) {
                console.error("Role verification error:", error);

                if (!cancelled) {
                    router.replace("/login?auth_error=role_check_failed");
                }
            }
        }

        redirectByRole();

        return () => {
            cancelled = true;
        };
    }, [router]);

    return (
        <main>
            <p>Verifying your account and redirecting...</p>
        </main>
    );
}
