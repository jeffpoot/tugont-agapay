
import Image from "next/image";
import "@/app/style/auth.css";

export default function AuthHeader() {
    return (
        <header className="auth-header">
            <Image
                src="/TugontLogo.svg"
                alt="Logo"
                width={100}
                height={100}
                className="logo"
            />

            <h1 className="title">Tugon's Agapay</h1>

            <h3 className="subtitle">
                Community Complaint and Disaster Report System
            </h3>

            <div className="auth-switch-container">
                <a
                    href="/login"
                    className="auth-switch-button-login"
                >
                    Login
                </a>

                <a
                    href="/register"
                    className="auth-switch-button-register"
                >
                    Register
                </a>
            </div>
        </header>
    );
}
