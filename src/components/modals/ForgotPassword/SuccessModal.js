"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck } from "@fortawesome/free-solid-svg-icons";

export default function SuccessModal() {
    return (
<>
                        <FontAwesomeIcon icon={faCircleCheck} className="fp-success-icon" />
                        <h2>Password Reset Successful</h2>
                        <p className="fp-description">You can now sign in using your new password.</p>
                        <Link href="/login" className="fp-primary">Back to Login</Link>
                    </>
    );
}
