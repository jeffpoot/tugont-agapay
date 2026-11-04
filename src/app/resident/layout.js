import ResidentHeader from "@/components/resident/header/ResidentHeader";
import { requireResident } from "@/lib/supabase/authorize";
import { connection } from "next/server";
import "@/app/style/resident.css";

export const instant = false; 
export default async function ResidentLayout({ children }) {
  await connection();
  await requireResident();
  
  return (
    <div>
      <ResidentHeader />
      {children}
    </div>
  );
}