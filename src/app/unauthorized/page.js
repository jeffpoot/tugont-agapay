import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faShieldHalved,
    faArrowLeft
} from "@fortawesome/free-solid-svg-icons";

import "./unauthorized.css";

export const metadata = {
    title: "Access Denied | Tugon't Agapay"
};

export default function UnauthorizedPage() {
    return (
        <main className="unauthorized-page">
            <section
                className="unauthorized-card"
                aria-labelledby="unauthorized-title"
            >
                <div className="unauthorized-icon">
                    <FontAwesomeIcon icon={faShieldHalved} />
                </div>

                <span className="unauthorized-error-code">
                    ERROR 403
                </span>

                <h1 id="unauthorized-title">
                    Access Denied
                </h1>

                <p className="unauthorized-description">
                    You do not have the required permission
                    to access this page. Please return to
                    your authorized dashboard or sign in
                    with the appropriate account.
                </p>

                <Link
                    href="/"
                    className="unauthorized-return-button"
                >
                    <FontAwesomeIcon icon={faArrowLeft} />
                    Return to Home
                </Link>

                <div className="unauthorized-footer">
                    <h2>Tugon&apos;t Agapay</h2>

                    <p>
                        Community Complaint and Disaster
                        Report System
                    </p>
                </div>
            </section>
        </main>
    );
}