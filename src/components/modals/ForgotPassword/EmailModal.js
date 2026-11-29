"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";

export default function EmailModal({ email, setEmail, busy, sendCode }) {
    return (
<form onSubmit={sendCode}>
                        <h2>Forgot Password?</h2>
                        <p className="fp-description">Enter the email address associated with your account and we'll send you a verification code to reset your password.</p>
                        <div className="fp-field">
                            <label htmlFor="fp-email">Email Address</label>
                            <div className="fp-input-wrap">
                                <FontAwesomeIcon icon={faEnvelope} />
                                <input id="fp-email" type="email" autoComplete="email" placeholder="Enter your email address" required disabled={busy} value={email} onChange={e => setEmail(e.target.value)} />
                            </div>
                        </div>
                        <button type="submit" className="fp-primary" disabled={busy}>{busy ? "Sending..." : "Send Verification Code"}</button>
                        <p className="fp-footer">Remember your password? <Link href="/login">Back to Login</Link></p>
                    </form>
    );
}
