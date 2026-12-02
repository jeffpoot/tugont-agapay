import ResidentHeader from "@/components/resident/header/ResidentHeader";
import Footer from "@/components/Footer/page";

import { requireResidentRole } from "@/lib/supabase/authorize";
import { connection } from "next/server";

import "@/app/style/resident.css";
import "@/app/style/admin.css";
import "@/app/style/motion.css";

export const instant = false;

export default async function ResidentLayout({ children }) {
    await connection();
    await requireResidentRole();

    return (
        <div className="system-layout resident-layout">

            <ResidentHeader />

            <div className="system-layout-content">
                {children}
            </div>

            <Footer />

        </div>
    );
}