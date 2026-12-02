"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faFileCirclePlus,
    faClockRotateLeft,
    faBookOpen,
    faGear
} from "@fortawesome/free-solid-svg-icons";

import ResidentNotification from "@/components/resident/residentNotification/page";

/* =========================================================
   NAVIGATION CONFIGURATION
   ========================================================= */

const navigation = [
    {
        href: "/resident",
        label: "New",
        icon: faFileCirclePlus
    },
    {
        href: "/resident/Report_History",
        label: "Report History",
        icon: faClockRotateLeft
    },
    {
        href: "/resident/Help",
        label: "Help",
        icon: faBookOpen
    },
    {
        href: "/resident/User_Settings",
        label: "User Settings",
        icon: faGear
    }
];

/* =========================================================
   ACTIVE NAVIGATION
   ========================================================= */

function matchesSection(path, section) {
    return path === section || path.startsWith(`${section}/`);
}

function getActiveSection(pathname) {
    const path = (pathname || "").replace(/\/+$/, "") || "/";

    // Report creation pages belong to the New section.
    if (
        path === "/resident" ||
        matchesSection(path, "/resident/Complaint") ||
        matchesSection(path, "/resident/Disaster")
    ) {
        return "/resident";
    }

    return navigation
        .slice(1)
        .find(item => matchesSection(path, item.href))?.href || null;
}

/* =========================================================
   RESIDENT HEADER
   ========================================================= */

export default function ResidentHeader() {
    const pathname = usePathname();
    const activeSection = getActiveSection(pathname);

    return (
        <header className="resident-header">

            {/* Logo and System Information */}

            <div className="header-top">

                <Image
                    src="/TugontLogo.svg"
                    alt=""
                    width={100}
                    height={100}
                    className="logo"
                    priority
                />

                <div className="header-text">

                    <h1 className="title">
                        Tugon&apos;t Agapay
                    </h1>

                    <p className="subtitle">
                        Community Complaint and Disaster Report System
                    </p>

                    {/* Notifications */}

                    <div className="notification-button">
                        <ResidentNotification />
                    </div>

                </div>

            </div>

            {/* Resident Navigation */}

            <nav
                className="resident-navigation"
                aria-label="Resident navigation"
            >
                {navigation.map(item => {
                    const isActive =
                        activeSection === item.href;

                    const isExact =
                        (pathname || "").replace(/\/+$/, "") ===
                        item.href;

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="nav-link"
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

                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

        </header>
    );
}