"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import EmailModal from "@/components/modals/ForgotPassword/EmailModal";
import VerificationModal from "@/components/modals/ForgotPassword/VerificationModal";
import ResetPasswordModal from "@/components/modals/ForgotPassword/ResetPasswordModal";
import SuccessModal from "@/components/modals/ForgotPassword/SuccessModal";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const MIN_PASSWORD_LENGTH = 12;

// Isolated, in-memory recovery session: never writes normal login cookies.
function createRecoveryClient() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
        { auth: { persistSession: false, autoRefreshToken: false,
            detectSessionInUrl: false, flowType: "implicit",
            storageKey: "ta-password-recovery" } }
    );
}

export default function ForgotPassword() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [sentEmail, setSentEmail] = useState("");
    const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [resendAt, setResendAt] = useState(0);
    const [seconds, setSeconds] = useState(0);
    const [factors, setFactors] = useState([]);
    const [factorId, setFactorId] = useState("");
    const [mfaCode, setMfaCode] = useState("");
    const [securityReady, setSecurityReady] = useState(false);
    const recovery = useRef(null);
    const lock = useRef(false);
    const otpRefs = useRef([]);
    const verifiedUserId = useRef(null);

    function getClient() {
        if (!recovery.current) recovery.current = createRecoveryClient();
        return recovery.current;
    }

    async function run(action) {
        if (lock.current) return;
        lock.current = true;
        setBusy(true);
        setError("");
        setNotice("");
        try { await action(); }
        catch (err) { setError(err?.message || "Something went wrong. Please try again."); }
        finally { lock.current = false; setBusy(false); }
    }

    useEffect(() => {
        if (!resendAt) return;
        const tick = () => setSeconds(Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [resendAt]);

    async function sendCode(event, resend = false) {
        event?.preventDefault();
        if (lock.current || (resend && Date.now() < resendAt)) return;
        const address = (resend ? sentEmail : email).trim().toLowerCase();
        if (!address || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
            setError("Enter a valid email address."); return;
        }
        await run(async () => {
            const { error: sendError } = await getClient().auth.resetPasswordForEmail(address);
            if (sendError) {
                if (sendError.status === 429) {
                    setResendAt(Date.now() + RESEND_SECONDS * 1000);
                    throw new Error("Too many requests. Please wait before requesting another code.");
                }
                // Do not disclose whether the account exists.
                if (!["user_not_found", "email_not_confirmed"].includes(sendError.code)) {
                    throw new Error("Unable to request a code. Check your email address and try again later.");
                }
            }
            setSentEmail(address);
            setDigits(Array(OTP_LENGTH).fill(""));
            setResendAt(Date.now() + RESEND_SECONDS * 1000);
            setStep(2);
            setNotice(resend ? "If the account is eligible, a new code has been sent." : "If an account exists, a verification code has been sent.");
        });
    }

    function fillDigits(index, value) {
        const clean = value.replace(/\D/g, "");
        if (!clean) { setDigits(old => old.map((d, i) => i === index ? "" : d)); return; }
        const start = clean.length === OTP_LENGTH ? 0 : index;
        setDigits(old => {
            const next = [...old];
            clean.slice(0, OTP_LENGTH - start).split("").forEach((d, i) => { next[start + i] = d; });
            return next;
        });
        otpRefs.current[Math.min(start + clean.length, OTP_LENGTH - 1)]?.focus();
    }

    async function checkSecurity(client) {
        setSecurityReady(false);
        const { data: aal, error: aalError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalError || !aal?.currentLevel || !aal?.nextLevel) {
            throw new Error("Unable to check account security. Try the security check again.");
        }
        if (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
            const { data, error: factorError } = await client.auth.mfa.listFactors();
            if (factorError) throw new Error("Unable to retrieve your MFA methods. Try again.");
            const totp = (data?.totp || []).filter(f => f.status === "verified");
            if (!totp.length) throw new Error("This account requires an MFA method that this page does not support. Contact your administrator for recovery.");
            setFactors(totp);
            setFactorId(totp[0].id);
            return;
        }
        setFactors([]);
        setSecurityReady(true);
    }

    async function verifyCode(event) {
        event.preventDefault();
        const token = digits.join("");
        if (!/^\d{6}$/.test(token)) { setError("Enter the complete six-digit code."); return; }
        await run(async () => {
            const client = getClient();
            const { data, error: verifyError } = await client.auth.verifyOtp({
                email: sentEmail, token, type: "recovery"
            });
            if (verifyError || !data?.session || !data?.user) {
                throw new Error("Invalid or expired verification code. Request a new code if needed.");
            }
            verifiedUserId.current = data.user.id;
            setDigits(Array(OTP_LENGTH).fill(""));
            setStep(3);
            await checkSecurity(client);
        });
    }

    async function verifyMfa(event) {
        event.preventDefault();
        if (!factorId || !/^\d{6}$/.test(mfaCode)) { setError("Enter your authenticator's six-digit code."); return; }
        await run(async () => {
            const client = getClient();
            const { error: mfaError } = await client.auth.mfa.challengeAndVerify({ factorId, code: mfaCode });
            if (mfaError) throw new Error("Authenticator verification failed. Please try again.");
            setMfaCode("");
            await checkSecurity(client);
        });
    }

    async function resetPassword(event) {
        event.preventDefault();
        if (!securityReady || !verifiedUserId.current) return;
        if (password.length < MIN_PASSWORD_LENGTH) { setError("Use at least 12 characters."); return; }
        if (password !== confirmPassword) { setError("Passwords do not match."); return; }
        await run(async () => {
            const client = getClient();
            const { data: { user }, error: userError } = await client.auth.getUser();
            if (userError || user?.id !== verifiedUserId.current) throw new Error("Your recovery session expired. Start again to receive a new code.");
            const { data: aal, error: aalError } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
            if (aalError || !aal?.currentLevel || !aal?.nextLevel || (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2")) {
                setSecurityReady(false);
                throw new Error("Complete the account security check first.");
            }
            const { error: resetError } = await client.auth.updateUser({ password });
            if (resetError) throw new Error(resetError.message || "Unable to reset the password.");
            setPassword(""); setConfirmPassword(""); setSecurityReady(false);
            verifiedUserId.current = null;
            // Revoke refresh sessions after a successful password change.
            try {
                const { error: signOutError } = await client.auth.signOut({ scope: "global" });
                if (signOutError) setNotice("Password changed. Session revocation could not be confirmed.");
            } catch { setNotice("Password changed. Session revocation could not be confirmed."); }
            recovery.current = null;
            setStep(4);
        });
    }

    async function startAgain() {
        await run(async () => {
            if (recovery.current && verifiedUserId.current) {
                try { await recovery.current.auth.signOut({ scope: "local" }); } catch { /* discard memory session */ }
            }
            recovery.current = null;
            verifiedUserId.current = null;
            setDigits(Array(OTP_LENGTH).fill(""));
            setPassword(""); setConfirmPassword(""); setFactors([]); setMfaCode("");
            setSecurityReady(false); setStep(1);
        });
    }

    return (
        <section key={step} className={`fp-card ${step === 4 ? "fp-success" : ""}`} aria-busy={busy} aria-label="Password recovery">
            {step === 1 && <EmailModal email={email} setEmail={setEmail} busy={busy} sendCode={sendCode} /> }
            {step === 2 && <VerificationModal verifyCode={verifyCode} sentEmail={sentEmail} digits={digits} otpRefs={otpRefs} busy={busy} fillDigits={fillDigits} seconds={seconds} sendCode={sendCode} startAgain={startAgain} /> }
            {step === 3 && <ResetPasswordModal securityReady={securityReady} factors={factors} verifyMfa={verifyMfa} factorId={factorId} setFactorId={setFactorId} busy={busy} mfaCode={mfaCode} setMfaCode={setMfaCode} run={run} checkSecurity={checkSecurity} getClient={getClient} resetPassword={resetPassword} password={password} setPassword={setPassword} confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} startAgain={startAgain} /> }
            {step === 4 && <SuccessModal  /> }
            {error && <p className="fp-error" role="alert">{error}</p>}
            {notice && <p className="fp-notice" role="status">{notice}</p>}
        </section>
    );
}
