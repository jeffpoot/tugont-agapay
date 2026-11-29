"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faShieldHalved, faSpinner } from "@fortawesome/free-solid-svg-icons";
import "@/app/style/verify-mfa.css";

export default function VerifyTwoFactor() {
    const supabase = useMemo(() => createClient(), []);
    const [factors, setFactors] = useState([]);
    const [factorId, setFactorId] = useState("");
    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);
    const [ready, setReady] = useState(false);
    const lock = useRef(false);

    useEffect(() => {
        let active = true;
        async function load() {
            try {
                const { data: aal, error: aalError } =
                    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
                if (aalError || !aal?.currentLevel || !aal?.nextLevel)
                    throw aalError || new Error("Unable to check session security.");
                if (!active) return;
                if (aal.currentLevel === "aal2" || aal.nextLevel === "aal1") {
                    window.location.replace("/auth/role-redirect");
                    return;
                }
                const { data, error } = await supabase.auth.mfa.listFactors();
                if (error) throw error;
                if (!active) return;
                const verified = data.totp.filter(f => f.status === "verified");
                if (!verified.length) throw new Error("No verified authenticator is available.");
                setFactors(verified);
                setFactorId(verified[0].id);
                setReady(true);
            } catch (err) {
                if (active) setError(err.message || "Unable to load authenticators.");
            } finally {
                if (active) setLoading(false);
            }
        }
        load();
        return () => { active = false; };
    }, [supabase]);

    async function verify(event) {
        event.preventDefault();
        if (lock.current || !ready || !factorId || !/^\d{6}$/.test(code)) return;
        lock.current = true;
        setLoading(true);
        setError("");
        let redirecting = false;
        try {
            const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
            if (error) throw error;
            const { data, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
            if (aalError || data?.currentLevel !== "aal2")
                throw aalError || new Error("Verification did not establish a secure session.");
            redirecting = true;
            window.location.replace("/auth/role-redirect");
        } catch (err) {
            setCode("");
            setError(err.code === "mfa_verification_failed"
                ? "Incorrect code. Enter the latest code from your authenticator."
                : err.message || "Verification failed.");
        } finally {
            if (!redirecting) {
                lock.current = false;
                setLoading(false);
            }
        }
    }

    async function cancel() {
        if (lock.current || loading) return;
        lock.current = true;
        setLoading(true);
        try {
            const { error } = await supabase.auth.signOut({ scope: "local" });
            if (error) throw error;
            window.location.replace("/login");
        } catch (err) {
            setError(err.message || "Unable to sign out. Try again.");
            lock.current = false;
            setLoading(false);
        }
    }

    return (
        <main className="VerifyMfa-screen">
            <section className="VerifyMfa-card" aria-labelledby="verify-mfa-title">
                <div className="VerifyMfa-icon"><FontAwesomeIcon icon={faShieldHalved} /></div>
                <h1 id="verify-mfa-title">Two-Factor Authentication</h1>
                <p>Enter the six-digit code from your authenticator app to continue.</p>
                {error && <p className="VerifyMfa-error" role="alert">{error}</p>}
                <form onSubmit={verify}>
                    {factors.length > 1 && <>
                        <label htmlFor="verify-factor">Authenticator</label>
                        <select id="verify-factor" value={factorId} disabled={loading}
                            onChange={e => { setFactorId(e.target.value); setCode(""); }}>
                            {factors.map(f => <option key={f.id} value={f.id}>{f.friendly_name || "Authenticator"}</option>)}
                        </select>
                    </>}
                    <label htmlFor="verify-code">Verification Code</label>
                    <input id="verify-code" type="text" inputMode="numeric" autoComplete="one-time-code"
                        placeholder="000000" maxLength={6} value={code} required
                        disabled={loading || !ready} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                    <button type="submit" disabled={loading || !ready || code.length !== 6}>
                        {loading ? <><FontAwesomeIcon icon={faSpinner} spin /> Please wait...</> : "Verify and Continue"}
                    </button>
                    <button type="button" className="VerifyMfa-cancel" disabled={loading} onClick={cancel}>Cancel and Sign Out</button>
                </form>
                <small>Never share your authenticator code with anyone.</small>
            </section>
        </main>
    );
}
