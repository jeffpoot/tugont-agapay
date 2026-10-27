import ResidentHeader from "@/components/resident/header/ResidentHeader"

export default function ResidentLayout({ children }) {
  return ( 
     
    <div>
      <ResidentHeader />
      {children}
    </div>
  );
}