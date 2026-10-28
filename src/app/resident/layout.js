import ResidentHeader from "@/components/resident/header/ResidentHeader"
import { requireRole } from "@/lib/supabase/authorize";
export default async function ResidentLayout({ children }) {
  await requireRole(["resident"]);
  
  return ( 
    <div>
      <ResidentHeader />
      {children}
    </div>
  );
}