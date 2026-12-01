import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, randomUUID } from "node:crypto";

// export const runtime = "nodejs";
const respond = (body, status = 200) => NextResponse.json(body, { status });
const imageTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function POST(request) {
    if (request.headers.get("sec-fetch-site") === "cross-site") {
        return respond({ error: "Invalid request origin." }, 403);
    }
    const session = await createServerClient();
    const { data: { user }, error: authError } = await session.auth.getUser();
    if (authError || !user) return respond({ error: "Sign in first." }, 401);
    const { data: allowed, error: roleError } = await session.rpc("is_super_admin");
    if (roleError || allowed !== true) return respond({ error: "Access denied." }, 403);
    const { data: aal, error: aalError } = await session.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aalError || !aal?.currentLevel || !aal?.nextLevel || (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2")) {
        return respond({ error: "Complete the required security verification first." }, 403);
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !secret || !publicKey) return respond({ error: "Server account creation is not configured." }, 503);
    const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
    const admin = createClient(url, secret, options);
    const mail = createClient(url, publicKey, options);
    let form;
    try { form = await request.formData(); } catch { return respond({ error: "Invalid form." }, 400); }
    const value = key => typeof form.get(key) === "string" ? form.get(key).trim() : "";
    const first_name = value("first_name"), last_name = value("last_name"), email = value("email").toLowerCase(), address = value("address");
    const rawPhone = value("phone_number").replace(/[\s()-]/g, "");
    const phone_number = rawPhone.replace(/^09/, "+639");
    const photo = form.get("photo");
    const hasPhoto = photo && typeof photo !== "string" && photo.size > 0;
    if (!first_name || !last_name || first_name.length > 100 || last_name.length > 100 || !address || address.length > 500 || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\+639\d{9}$/.test(phone_number)) {
        return respond({ error: "Enter valid names, email, Philippine mobile number, and address." }, 400);
    }
    if (hasPhoto && (!imageTypes[photo.type] || photo.size > 5 * 1024 * 1024)) return respond({ error: "Choose a JPG, PNG or WEBP image up to 5 MB." }, 400);
    let id, photoPath;
    try {
        // A random password is never returned or displayed. The official sets their own via recovery OTP.
        const { data, error } = await admin.auth.admin.createUser({
            email, password: `Aa1!${randomBytes(32).toString("hex")}`, email_confirm: true,
            app_metadata: { provisioning_role: "barangay_official" },
            user_metadata: { full_name: `${first_name} ${last_name}`, first_name, last_name, phone_number, address }
        });
        if (error || !data?.user) {
            console.error("Official auth creation:", error?.code, error?.message);
            if (["email_exists", "user_already_exists"].includes(error?.code)) {
                return respond({ error: "This email is already registered. Use a different email or review the existing account." }, 409);
            }
            return respond({ error: "Unable to create the account. Check the server logs and authentication trigger." }, 500);
        }
        id = data.user.id;
        // Finalize after Auth has committed its metadata, regardless of INSERT trigger timing.
        const { error: finalizeError } = await admin.rpc("finalize_new_official", {
            p_user_id: id, p_first_name: first_name, p_last_name: last_name,
            p_phone: phone_number, p_address: address
        });
        if (finalizeError) {
            console.error("Official finalization failed:", { code: finalizeError.code, message: finalizeError.message, details: finalizeError.details, hint: finalizeError.hint });
            throw new Error("Official finalization failed: " + (finalizeError.code || "unknown"));
        }
        // Verify all role records before sending any email.
        const [profileResult, roleResult, officialResult, residentResult] = await Promise.all([
            admin.from("profiles").select("role").eq("id", id).single(),
            admin.from("user_roles").select("role").eq("user_id", id).single(),
            admin.from("official_profiles").select("account_status").eq("user_id", id).single(),
            admin.from("resident_profiles").select("user_id").eq("user_id", id).maybeSingle()
        ]);
        if ([profileResult, roleResult, officialResult, residentResult].some(result => result.error) ||
            profileResult.data?.role !== "admin" || roleResult.data?.role !== "barangay_official" ||
            officialResult.data?.account_status !== "active" || residentResult.data) {
            console.error("Official verification failed:", {
                profile: profileResult, role: roleResult,
                official: officialResult, resident: residentResult
            });
            throw new Error("Official database verification failed after finalization.");
        }
        if (hasPhoto) {
            photoPath = `${id}/${randomUUID()}.${imageTypes[photo.type]}`;
            const { error: uploadError } = await admin.storage.from("profile-photos").upload(photoPath, await photo.arrayBuffer(), { contentType: photo.type, upsert: false });
            if (uploadError) throw uploadError;
            const profile_photo_url = admin.storage.from("profile-photos").getPublicUrl(photoPath).data.publicUrl;
            const { error: profileError } = await admin.from("profiles").update({ profile_photo_url }).eq("id", id);
            if (profileError) throw profileError;
        }

    } catch (error) {
        console.error("Official provisioning failed:", error?.code || error?.message);
        if (photoPath) await admin.storage.from("profile-photos").remove([photoPath]);
        if (id) {
            const { error: rollbackError } = await admin.auth.admin.deleteUser(id);
            if (rollbackError) {
                console.error("Official rollback failed:", id, rollbackError.code);
                return respond({ error: "Account setup failed and cleanup requires administrator review. Do not retry until reviewed." }, 500);
            }
        }
        return respond({ error: "Account setup failed. Check the server logs and database schema." }, 500);
    }
    // Reuse the existing password-recovery OTP flow, not a separate invitation mechanism.
    try {
        const { error } = await mail.auth.resetPasswordForEmail(email);
        if (error) throw error;
        return respond({ success: true, message: "Official account created. A password setup code was requested for the registered email. Use Forgot Password to complete setup." }, 201);
    } catch (error) {
        console.error("Official setup email failed:", error?.code);
        return respond({ success: true, message: "Official account created, but the setup email could not be sent. Ask the official to use Forgot Password on the login page." }, 201);
    }
}
