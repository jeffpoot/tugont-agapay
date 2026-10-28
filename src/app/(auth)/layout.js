
import AuthHeader from "@/components/auth/header";

export default function RegisterLayout({ children }) {
  return (
    <div className="login-container">
      <AuthHeader />
      {children}
    </div>
  );
}