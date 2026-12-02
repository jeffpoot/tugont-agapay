"use client";

import {
    useEffect,
    useRef,
    useState
} from "react";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import AdminNotification from "@/components/admin/adminNotification/page";

import AdminUserServices from "@/components/modals/Admin/Admin_UserServices/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faHouse,
    faFileCirclePlus,
    faUsers,
    faChartColumn,
    faBars,
    faBookOpen
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   NAVIGATION CONFIGURATION
   ========================================================= */

const navigation = [
    {
        label: "Overview",
        path: "/admin/Overview",
        icon: faHouse
    },
    {
        label: "Create Case",
        path: "/admin/Create_Case",
        icon: faFileCirclePlus
    },
    {
        label: "User Accounts",
        path: "/admin/UserAccounts",
        icon: faUsers
    },
    {
        label: "Records",
        path: "/admin/Records",
        icon: faBookOpen
    },
    {
        label: "Statistics",
        path: "/admin/Statistics",
        icon: faChartColumn
    }
];

/* =========================================================
   ACTIVE NAVIGATION
   ========================================================= */

function matchesSection(pathname, section) {
    const path =
        (pathname || "").replace(/\/+$/, "");

    return (
        path === section ||
        path.startsWith(`${section}/`)
    );
}

/* =========================================================
   ADMIN HEADER
   ========================================================= */

export default function AdminHeader() {

    const pathname = usePathname();

    const userServicesRef = useRef(null);
    const menuButtonRef = useRef(null);

    const [
        isUserServicesOpen,
        setIsUserServicesOpen
    ] = useState(false);

    const isServicesPage =
        matchesSection(pathname, "/admin/Admin_Help") ||
        matchesSection(pathname, "/admin/Admin_User_Settings");

    /* =====================================================
       CLOSE MENU ON ROUTE CHANGE
       ===================================================== */

    useEffect(() => {

        setIsUserServicesOpen(false);

    }, [pathname]);

    /* =====================================================
       OUTSIDE CLICK AND KEYBOARD HANDLING
       ===================================================== */

    useEffect(() => {

        if (!isUserServicesOpen) return;

        function handleOutsideClick(event) {

            if (
                userServicesRef.current &&
                !userServicesRef.current.contains(
                    event.target
                )
            ) {

                setIsUserServicesOpen(false);

            }

        }

        function handleEscape(event) {

            if (event.key !== "Escape") return;

            const focusInside =
                userServicesRef.current?.contains(
                    document.activeElement
                );

            setIsUserServicesOpen(false);

            if (focusInside) {

                event.preventDefault();

                menuButtonRef.current?.focus();

            }

        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {

            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );

        };

    }, [isUserServicesOpen]);

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <header className="admin-header">

            {/* =============================================
               HEADER TOP
               ============================================= */}

            <div className="admin-header-top">

                {/* System Branding */}

                <div className="admin-header-brand">

                    <Image
                        src="/Tugon'tAgapayLogo_admin.svg"
                        alt=""
                        width={100}
                        height={100}
                        className="admin-logo"
                        priority
                    />

                    <div className="admin-header-text">

                        <h1 className="admin-title">

                            Tugon&apos;t Agapay

                        </h1>

                        <p className="admin-subtitle">

                            Community Complaint and Disaster Report System

                        </p>

                    </div>

                </div>

                {/* =========================================
                   HEADER ACTIONS
                   ========================================= */}

                <div className="admin-header-actions">

                    {/* Notifications */}

                    <AdminNotification />

                    {/* User Services */}

                    <div
                        className="admin-user-services-wrapper"
                        ref={userServicesRef}
                    >

                        <button
                            ref={menuButtonRef}
                            type="button"
                            className={`admin-menu-button ${
                                isServicesPage
                                    ? "active"
                                    : ""
                            }`}
                            aria-label={
                                isUserServicesOpen
                                    ? "Close user services"
                                    : "Open user services"
                            }
                            aria-expanded={isUserServicesOpen}
                            aria-controls={
                                isUserServicesOpen
                                    ? "admin-user-services-menu"
                                    : undefined
                            }
                            onClick={() =>

                                setIsUserServicesOpen(
                                    previous => !previous
                                )

                            }
                        >

                            <FontAwesomeIcon
                                icon={faBars}
                                aria-hidden="true"
                            />

                        </button>

                        {isUserServicesOpen && (

                            <AdminUserServices
                                onClose={() =>
                                    setIsUserServicesOpen(false)
                                }
                            />

                        )}

                    </div>

                </div>

            </div>

            {/* =============================================
               ADMIN NAVIGATION
               ============================================= */}

            <nav
                className="admin-navigation"
                aria-label="Admin navigation"
            >

                {navigation.map(item => {

                    const isActive =
                        matchesSection(
                            pathname,
                            item.path
                        );

                    const isExact =
                        (pathname || "")
                            .replace(/\/+$/, "") ===
                        item.path;

                    return (

                        <Link
                            key={item.path}
                            href={item.path}
                            className={`admin-nav-link ${
                                isActive
                                    ? "active"
                                    : ""
                            }`}
                            aria-label={item.label}
                            aria-current={
                                isActive
                                    ? isExact
                                        ? "page"
                                        : "location"
                                    : undefined
                            }
                        >

                            <FontAwesomeIcon
                                icon={item.icon}
                                aria-hidden="true"
                            />

                            <span>

                                {item.label}

                            </span>

                        </Link>

                    );

                })}

            </nav>

        </header>
    );
}