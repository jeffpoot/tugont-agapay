"use client";

import { useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import Link from "next/link";
import Image from "next/image";

import LogoutConfirmation from "@/components/modals/LogoutConfirmation/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faBell,
    faBars,
    faClipboardList,
    faChartColumn,
    faUserPlus
} from "@fortawesome/free-solid-svg-icons";

export default function SuperAdminHeader() {

    const router = useRouter();
    const pathname = usePathname();

    const supabase = useMemo(() => createClient(), []);

    const [loggingOut, setLoggingOut] = useState(false);
    const [showLogoutConfirmation, setShowLogoutConfirmation] =
        useState(false);

    const [logoutError, setLogoutError] = useState("");

    /* =====================================================
       NAVIGATION LINKS
       ===================================================== */

    const navigationLinks = [
        {
            href: "/superadmin/reports",
            label: "Reports",
            icon: faClipboardList
        },
        {
            href: "/superadmin/statistics",
            label: "Statistics",
            icon: faChartColumn
        },
        {
            href: "/superadmin/add-official",
            label: "Add Official",
            icon: faUserPlus
        }
    ];

    /* =====================================================
       LOGOUT CONFIRMATION
       ===================================================== */

    function openLogoutConfirmation() {

        if (loggingOut) return;

        setLogoutError("");
        setShowLogoutConfirmation(true);

    }

    function closeLogoutConfirmation() {

        if (loggingOut) return;

        setLogoutError("");
        setShowLogoutConfirmation(false);

    }

    /* =====================================================
       LOGOUT FUNCTION
       ===================================================== */

    async function handleLogout() {

        if (loggingOut) return;

        setLoggingOut(true);
        setLogoutError("");

        try {

            const { error } = await supabase.auth.signOut({
                scope: "local"
            });

            if (error) throw error;

            setShowLogoutConfirmation(false);

            router.replace("/login");
            router.refresh();

        } catch (error) {

            console.error("Logout error:", error);

            setLogoutError(
                "Unable to log out. Please try again."
            );

            setLoggingOut(false);

        }

    }

    /* =====================================================
       MAIN JSX
       ===================================================== */

    return (

        <header className="superadmin-header">

            {/* Header Top */}

            <div className="superadmin-header-top">

                {/* Logo */}

                <div className="superadmin-header-brand">

                    <Image
                        src="/TugontLogo.svg"
                        alt="Tugon't Agapay Logo Super Admin"
                        width={100}
                        height={100}
                        className="superadmin-logo"
                    />

                </div>

                {/* System Title */}

                <div className="superadmin-header-text">

                    <h1 className="superadmin-title">
                        Tugon't Agapay
                    </h1>

                    <p className="superadmin-subtitle">
                        Community Complaint and Disaster Report System
                    </p>

                </div>

                {/* Header Actions */}

                <div className="superadmin-header-actions">

                    <button
                        type="button"
                        className="superadmin-notification-button"
                        aria-label="Notifications"
                    >
                        <FontAwesomeIcon icon={faBell} />
                    </button>

                    <button
                        type="button"
                        className="superadmin-menu-button"
                        aria-label="Open menu"
                    >
                        <FontAwesomeIcon icon={faBars} />
                    </button>

                </div>

            </div>

            {/* Super Admin Navigation */}

            <nav
                className="superadmin-navigation"
                aria-label="Super Admin Navigation"
            >

                {navigationLinks.map(link => {

                    const isActive =
                        pathname === link.href ||
                        pathname.startsWith(`${link.href}/`);

                    return (

                        <Link
                            key={link.href}
                            href={link.href}
                            className={`superadmin-nav-link ${
                                isActive ? "active" : ""
                            }`}
                            aria-current={
                                isActive ? "page" : undefined
                            }
                        >

                            <FontAwesomeIcon icon={link.icon} />

                            <span>{link.label}</span>

                        </Link>

                    );

                })}

            </nav>

            {/* Logout Button */}

            <button
                type="button"
                className="superadmin-logout-button"
                aria-label="Logout"
                aria-busy={loggingOut}
                onClick={openLogoutConfirmation}
                disabled={loggingOut}
            >

                {loggingOut ? "Logging out..." : "Logout"}

            </button>

            {/* Logout Confirmation Modal */}

            <LogoutConfirmation
                isOpen={showLogoutConfirmation}
                onClose={closeLogoutConfirmation}
                onConfirm={handleLogout}
                loading={loggingOut}
                error={logoutError}
                role="superadmin"
            />

        </header>

    );

}