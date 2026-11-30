import ResidentHeader from "@/components/resident/header/ResidentHeader";
import Footer from "@/components/Footer/page";

import { requireResident } from "@/lib/supabase/authorize";
import { connection } from "next/server";

import "@/app/style/resident.css";

export const instant = false;

export default async function ResidentLayout({ children }) {

    await connection();
    await requireResident();

    return (
        <div className="system-layout">

            <ResidentHeader />

            <div className="system-layout-content">
                {children}
            </div>

            <Footer />

        </div>
    );
}