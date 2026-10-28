import Image from "next/image";
import Link from "next/link";
import "@/app/style/auth.css";

export default function AuthHeader() {
    return (
    //  White Container that contains the login form 
        <header className="auth-header">
            {/* Logo */}
            <Image
                src="/TugontLogo.svg"
                alt="Logo"
                width={100}
                height={100}
                className="logo"
            />

            <h1 className="title">Tugon't Agapay</h1>

            <h3 className="subtitle">
                Community Complaint and Disaster Report System
            </h3>

            {/* Login and Register Navigation */}
            <div className="auth-switch-container">
                {/* Login Link page */}
                <Link href="/login" className="auth-switch-button-login">
                    Login
                </Link>

                {/* Register Link page */}
                <Link href="/register" className="auth-switch-button-register">
                    Register
                </Link>
            </div>
        </header>
    );
}