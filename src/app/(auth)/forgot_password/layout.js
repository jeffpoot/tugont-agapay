import Image from "next/image";

export default function ForgotPasswordLayout({ children }) {
    return (
        <main className="fp-page forgot-password-layout">
            <div className="fp-shell">
                <header className="forgot-password-fixed-header">
                    <Image src="/LoginLogo.svg" alt="Tugon't Agapay Logo" width={70} height={70} priority />
                    <h1>Welcome to Tugon't Agapay</h1>
                    <p>Community Complaint and Disaster Report System</p>
                </header>
                <div className="forgot-password-modal-stage">
                    {children}
                </div>
            </div>
        </main>
    );
}