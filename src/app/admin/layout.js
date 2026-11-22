import AdminHeader from "@/components/admin/header/AdminHeader";
import { requireAdmin } from "@/lib/supabase/authorize";
import { connection } from "next/server";
import "@/app/style/resident.css";

export const instant = false; 
export default async function AdminLayout({ children }) {
  await connection();
  await requireAdmin();
  
  return (
    <div>
      <AdminHeader />
      {children}
    </div>
  );
}