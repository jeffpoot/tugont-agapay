import SuperAdminHeader from "@/components/superadmin/header/page";
import Footer from "@/components/Footer/page";

import { requireSuperAdmin } from "@/lib/supabase/authorize";
import { connection } from "next/server";

import SessionTimeout from "@/components/modals/SessionTimeout/page";

import "@/app/style/super_admin.css";
import "@/app/style/admin.css";
import "@/app/style/motion.css";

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

            <SessionTimeout role="super_admin" />

        </div>
    );
}