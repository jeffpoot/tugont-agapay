"use client";

const OTP_LENGTH = 6;

export default function VerificationModal({ sentEmail, digits, otpRefs, busy, fillDigits, seconds, sendCode, startAgain, verifyCode }) {
    return (
<form onSubmit={verifyCode}>
                        <h2>Verify Your Email</h2>
                        <p className="fp-description">Enter the six-digit verification code sent to <strong>{sentEmail}</strong> to continue.</p>
                        <fieldset className="fp-otp-group">
                            <legend>Verification Code</legend>
                            <div className="fp-otp">
                                {digits.map((digit, i) => <input key={i} ref={el => { otpRefs.current[i] = el; }} type="text" inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} aria-label={`Verification digit ${i + 1}`} value={digit} disabled={busy} onChange={e => fillDigits(i, e.target.value)} onPaste={e => { e.preventDefault(); fillDigits(i, e.clipboardData.getData("text")); }} onKeyDown={e => { if (e.key === "Backspace" && !digit && i > 0) otpRefs.current[i - 1]?.focus(); if (e.key === "ArrowLeft" && i > 0) otpRefs.current[i - 1]?.focus(); if (e.key === "ArrowRight" && i < OTP_LENGTH - 1) otpRefs.current[i + 1]?.focus(); }} />)}
                            </div>
                        </fieldset>
                        <p className="fp-footer">Didn't receive a code? <button className="fp-link" type="button" disabled={busy || seconds > 0} onClick={e => sendCode(e, true)}>{seconds > 0 ? `Resend in ${seconds}s` : "Resend Code"}</button></p>
                        <p className="fp-hint">Use the latest code from your email before it expires.</p>
                        <button type="submit" className="fp-primary" disabled={busy || digits.some(d => !d)}>{busy ? "Verifying..." : "Verify Code"}</button>
                        <button className="fp-link fp-center" type="button" disabled={busy} onClick={startAgain}>Change email address</button>
                    </form>
    );
}
