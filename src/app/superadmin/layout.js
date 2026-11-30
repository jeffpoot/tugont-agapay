import SuperAdminHeader from "@/components/superadmin/header/page";
import Footer from "@/components/Footer/page";

import { requireSuperAdmin } from "@/lib/supabase/authorize";
import { connection } from "next/server";

import "@/app/style/super_admin.css";

export const instant = false;

export default async function SuperAdminLayout({ children }) {

    await connection();
    await requireSuperAdmin();

    return (
        <div className="system-layout">

            <SuperAdminHeader />

            <div className="system-layout-content">
                {children}
            </div>

            <Footer />

        </div>
    );
}