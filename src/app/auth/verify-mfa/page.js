import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import VerifyTwoFactor from "@/components/modals/VerifyTwoFactor/page";

export default async function VerifyMfaPage() {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) redirect("/login");
    return <VerifyTwoFactor />;
}
