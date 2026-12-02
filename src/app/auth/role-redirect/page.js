import { redirect } from "next/navigation";
import {
    getAuthorizedAccount,
    requireSuperAdmin
} from "@/lib/supabase/authorize";

export default async function RoleRedirectPage() {
    const account = await getAuthorizedAccount();

    if (account.role === "super_admin") {
        await requireSuperAdmin();
    }

    redirect(account.destination);
}