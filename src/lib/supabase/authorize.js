
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

// Get authenticated user
async function getAuthenticatedUser() {
    const supabase = await createClient();

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error || !user) {
        redirect("/login");
    }

    const { data: aal, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

    if (aalError || !aal?.currentLevel || !aal?.nextLevel ||
        (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2")) {
        redirect("/auth/verify-mfa");
    }

    return { supabase, user };
}

// Check profile role
export async function requireRole(allowedRoles = []) {
    const { supabase, user } = await getAuthenticatedUser();

    const { data: profile, error: profileError } =
        await supabase
            .from("profiles")
            .select("id, role")
            .eq("id", user.id)
            .maybeSingle();

    if (profileError || !profile) {
        redirect("/unauthorized");
    }

    if (!allowedRoles.includes(profile.role)) {
        redirect("/unauthorized");
    }

    return { user, profile };
}

// Barangay Official pages
export async function requireAdmin() {
    return requireRole(["admin"]);
}

// Super Admin-only pages
export async function requireSuperAdmin() {
    const { supabase, user } = await getAuthenticatedUser();

    const { data: isSuperAdmin, error } =
        await supabase.rpc("is_super_admin");

    if (error || isSuperAdmin !== true) {
        redirect("/unauthorized");
    }

    return {
        user,
        role: "super_admin"
    };
}

// Resident-only pages
export async function requireResidentRole() {
    return requireRole(["resident"]);
}

// Authenticated resident pages
export async function requireResident() {
    const { user } = await getAuthenticatedUser();

    return { user };
}
