import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

/* =========================================================
   ROLE CONFIGURATION
   ========================================================= */

const ROLE_PROFILES = {
    resident: "resident",
    barangay_official: "admin",
    super_admin: "admin"
};

const ROLE_DESTINATIONS = {
    resident: "/resident",
    barangay_official: "/admin/Overview",
    super_admin: "/superadmin/reports"
};

/* =========================================================
   AUTHENTICATION AND MFA VERIFICATION
   ========================================================= */

async function getAuthenticatedUser() {
    const supabase = await createClient();

    const {
        data: { user },
        error
    } = await supabase.auth.getUser();

    if (error || !user) {
        redirect("/login");
    }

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
        redirect("/auth/verify-mfa");
    }

    return { supabase, user };
}

/* =========================================================
   ACCOUNT ROLE VERIFICATION
   ========================================================= */

export async function getAuthorizedAccount() {
    const { supabase, user } =
        await getAuthenticatedUser();

    const [profileResult, roleResult] =
        await Promise.all([
            supabase
                .from("profiles")
                .select("id, role")
                .eq("id", user.id)
                .maybeSingle(),

            supabase
                .from("user_roles")
                .select("role")
                .eq("user_id", user.id)
                .maybeSingle()
        ]);

    if (
        profileResult.error ||
        roleResult.error ||
        !profileResult.data ||
        !roleResult.data
    ) {
        redirect("/unauthorized");
    }

    const profile = profileResult.data;
    const role = roleResult.data.role;

    const validRole = Object.prototype.hasOwnProperty.call(
        ROLE_PROFILES,
        role
    );

    if (
        !validRole ||
        profile.role !== ROLE_PROFILES[role]
    ) {
        redirect("/unauthorized");
    }
    
    /* =========================================================
       RESIDENT REGISTRATION COMPLETION
       ========================================================= */

        if (role === "resident") {

            const { data: verification, error: verificationError } = await supabase
                .from("resident_verifications")
                .select("resident_id, status")
                .eq("resident_id", user.id)
                .maybeSingle();

            if (verificationError) {
                redirect("/unauthorized");
            }

            if (!verification) {
                redirect("/register?complete_registration=true");
            }

        }

        return {
            supabase,
            user,
            profile,
            role,
            destination: ROLE_DESTINATIONS[role]
        };
}

/* =========================================================
   ROLE-BASED ACCESS CONTROL
   ========================================================= */

export async function requireRole(allowedRoles = []) {
    const account = await getAuthorizedAccount();

    if (!allowedRoles.includes(account.role)) {
        redirect("/unauthorized");
    }

    return account;
}

/* =========================================================
   BARANGAY OFFICIAL AUTHORIZATION
   ========================================================= */

export async function requireAdmin() {
    return requireRole(["barangay_official"]);
}

/* =========================================================
   SUPER ADMIN AUTHORIZATION
   ========================================================= */

export async function requireSuperAdmin() {
    const account = await requireRole(["super_admin"]);

    const { data: isSuperAdmin, error } =
        await account.supabase.rpc("is_super_admin");

    if (error || isSuperAdmin !== true) {
        redirect("/unauthorized");
    }

    return account;
}

/* =========================================================
   RESIDENT AUTHORIZATION
   ========================================================= */

export async function requireResidentRole() {
    return requireRole(["resident"]);
}

export async function requireResident() {
    return requireResidentRole();
}