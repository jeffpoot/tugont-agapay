import AdminHeader from "@/components/admin/header/AdminHeader";
import Footer from "@/components/Footer/page";

import { requireAdmin } from "@/lib/supabase/authorize";
import { connection } from "next/server";

import SessionTimeout from "@/components/modals/SessionTimeout/page";

import "@/app/style/admin.css";

export const instant = false;

export default async function AdminLayout({ children }) {

    await connection();
    await requireAdmin();

    return (
        <div className="system-layout">

            <AdminHeader />

            <div className="system-layout-content">
                {children}
            </div>

            <Footer />

            {/* Automatic Session Timeout */}
            <SessionTimeout role="barangay_official" />

        </div>
    );
}