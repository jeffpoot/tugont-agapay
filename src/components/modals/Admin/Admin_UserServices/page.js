"use client";

import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faBookOpen,
    faGear,
    faCircleQuestion
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   USER SERVICES CONFIGURATION
   ========================================================= */

const services = [
    {
        title: "Help & Support",
        description:
            "FAQs, reporting guides, and contact information",
        href: "/admin/Admin_Help",
        icon: faBookOpen,
        overlayIcon: faCircleQuestion
    },
    {
        title: "Account Settings",
        description:
            "Profile, notifications, privacy, and preferences",
        href: "/admin/Admin_User_Settings",
        icon: faGear
    }
];

/* =========================================================
   ADMIN USER SERVICES
   ========================================================= */

export default function AdminUserServices({
    onClose
}) {

    return (

        <section
            className="admin-user-services-modal"
            id="admin-user-services-menu"
            aria-labelledby="admin-user-services-heading"
        >

            <h2
                id="admin-user-services-heading"
                className="admin-user-services-title"
            >

                User Services

            </h2>

            {services.map((service, index) => (

                <div key={service.href}>

                    {index > 0 && (

                        <div
                            className="admin-user-services-divider"
                            aria-hidden="true"
                        />

                    )}

                    <Link
                        href={service.href}
                        className="admin-user-services-option"
                        onClick={onClose}
                    >

                        <div className="admin-user-services-icon">

                            <FontAwesomeIcon
                                icon={service.icon}
                                aria-hidden="true"
                            />

                            {service.overlayIcon && (

                                <FontAwesomeIcon
                                    icon={service.overlayIcon}
                                    className="admin-user-services-icon-overlay"
                                    aria-hidden="true"
                                />

                            )}

                        </div>

                        <div className="admin-user-services-text">

                            <h3>

                                {service.title}

                            </h3>

                            <p>

                                {service.description}

                            </p>

                        </div>

                    </Link>

                </div>

            ))}

        </section>

    );
}