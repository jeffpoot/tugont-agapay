"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLock, faEye, faEyeSlash, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
const MIN_PASSWORD_LENGTH = 12;
function PasswordField({ id, label, value, onChange, disabled }) {
    const [visible, setVisible] = useState(false);
    return (
        <div className="fp-field">
            <label htmlFor={id}>{label}</label>
            <div className="fp-input-wrap">
                <FontAwesomeIcon icon={faLock} />
                <input id={id} type={visible ? "text" : "password"}
                    value={value} onChange={e => onChange(e.target.value)}
                    autoComplete="new-password" required disabled={disabled}
                    minLength={MIN_PASSWORD_LENGTH} placeholder={label} />
                <button type="button" className="fp-eye" disabled={disabled}
                    aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => setVisible(v => !v)}>
                    <FontAwesomeIcon icon={visible ? faEyeSlash : faEye} />
                </button>
            </div>
        </div>
    );
}



export default function ResetPasswordModal({ securityReady, factors, verifyMfa, factorId, setFactorId, busy, mfaCode, setMfaCode, run, checkSecurity, getClient, resetPassword, password, setPassword, confirmPassword, setConfirmPassword, startAgain }) {
    return (
<>
                        <h2>Create New Password</h2>
                        <p className="fp-description">Your email code has been verified. Complete any required security checks and create a new password.</p>
                        {!securityReady ? (factors.length ? <form onSubmit={verifyMfa}>
                            <div className="fp-field"><label htmlFor="fp-factor">Authenticator</label><select id="fp-factor" value={factorId} disabled={busy} onChange={e => setFactorId(e.target.value)}>{factors.map((f, i) => <option key={f.id} value={f.id}>{f.friendly_name || `Authenticator ${i + 1}`}</option>)}</select></div>
                            <div className="fp-field"><label htmlFor="fp-mfa">Authenticator Code</label><input className="fp-plain-input" id="fp-mfa" inputMode="numeric" autoComplete="one-time-code" value={mfaCode} onChange={e => setMfaCode(e.target.value.replace(/\D/g, "").slice(0, 6))} disabled={busy} required /></div>
                            <button className="fp-primary" disabled={busy || mfaCode.length !== 6}>{busy ? "Verifying..." : "Verify Authenticator"}</button>
                        </form> : <button type="button" className="fp-primary" disabled={busy} onClick={() => run(() => checkSecurity(getClient()))}>Retry Security Check</button>) : <form onSubmit={resetPassword}>
                            <div className="fp-password-grid">
                                <PasswordField id="fp-new-password" label="New Password" value={password} onChange={setPassword} disabled={busy} />
                                <PasswordField id="fp-confirm-password" label="Confirm Password" value={confirmPassword} onChange={setConfirmPassword} disabled={busy} />
                            </div>
                            <div className="fp-password-hint"><FontAwesomeIcon icon={faShieldHalved} /><span>At least 12 characters required.<br />Must match the confirmation password.</span></div>
                            <button type="submit" className="fp-primary" disabled={busy}>{busy ? "Resetting..." : "Reset Password"}</button>
                        </form>}
                        <button type="button" className="fp-link fp-center" disabled={busy} onClick={startAgain}>Start again</button>
                    </>
    );
}
