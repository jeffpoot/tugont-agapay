import AdminHeader from "@/components/admin/header/AdminHeader";
import { requireAdmin } from "@/lib/supabase/authorize";
import { connection } from "next/server";

import SessionTimeout from "@/components/modals/SessionTimeout/page";

import "@/app/style/admin.css";

export const instant = false;

export default async function AdminLayout({ children }) {

    await connection();

    await requireAdmin();

    return (

        <div>

            <AdminHeader />

            {children}

            {/* Automatic Session Timeout */}

            <SessionTimeout role="barangay_official" />

        </div>

    );

}