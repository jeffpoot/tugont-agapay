
"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBookOpen,
    faGear,
    faCircleQuestion
} from "@fortawesome/free-solid-svg-icons";

export default function AdminUserServices({ onClose }) {
    return (
        <div
            className="admin-user-services-modal"
            id="admin-user-services-menu"
            role="menu"
            aria-label="User Services"
        >
            <h2 className="admin-user-services-title">
                User Services
            </h2>

            <Link
                href="/admin/Admin_Help"
                className="admin-user-services-option"
                role="menuitem"
                onClick={onClose}
            >
                <div className="admin-user-services-icon">
                    <FontAwesomeIcon icon={faBookOpen} />
                    <FontAwesomeIcon
                        icon={faCircleQuestion}
                        className="admin-user-services-icon-overlay"
                    />
                </div>

                <div className="admin-user-services-text">
                    <h3>Help &amp; Support</h3>
                    <p>
                        FAQs, reporting guides, and contact information
                    </p>
                </div>
            </Link>

            <div className="admin-user-services-divider" />

            <Link
                href="/admin/Admin_User_Settings"
                className="admin-user-services-option"
                role="menuitem"
                onClick={onClose}
            >
                <div className="admin-user-services-icon">
                    <FontAwesomeIcon icon={faGear} />
                </div>

                <div className="admin-user-services-text">
                    <h3>Account Settings</h3>
                    <p>
                        Profile, notifications, privacy, and preferences
                    </p>
                </div>
            </Link>
        </div>
    );
}
