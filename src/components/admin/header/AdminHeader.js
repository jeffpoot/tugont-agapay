"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faBell,
    faHouse,
    faFileCirclePlus,
    faUsers,
    faChartColumn,
    faBars,
    faBookOpen,
} from "@fortawesome/free-solid-svg-icons";

import "@/app/style/admin.css";

export default function AdminHeader() {
    const pathname = usePathname();

    const navigation = [
        {
            label: "Overview",
            path: "/admin/Overview",
            icon: faHouse,
        },
        {
            label: "Create Case",
            path: "/admin/Create_Case",
            icon: faFileCirclePlus,
        },
        {
            label: "User Accounts",
            path: "/admin/UserAccounts",
            icon: faUsers,
        },
        {
            label: "Records",
            path: "/admin/Records",
            icon: faBookOpen,
        },
        {
            label: "Statistics",
            path: "/admin/Statistics",
            icon: faChartColumn,
        },
    ];

    return (
        <header className="admin-header">

            {/* Header Top */}
            <div className="admin-header-top">

                {/* Logo and Title */}
                <div className="admin-header-brand">

                    <Image
                        src="/Tugon'tAgapayLogo_admin.svg"
                        alt="Tugon't Agapay Logo Admin"
                        width={100}
                        height={100}
                        className="admin-logo"
                    />

                    <div className="admin-header-text">
                        <h1 className="admin-title">
                            Tugon't Agapay
                        </h1>

                        <p className="admin-subtitle">
                            Community Complaint and Disaster Report System
                        </p>
                    </div>

                </div>

                {/* Header Actions */}
                <div className="admin-header-actions">

                    {/* Notifications */}
                    <button
                        type="button"
                        className="admin-notification-button"
                        aria-label="Notifications"
                    >
                        <FontAwesomeIcon icon={faBell} />
                    </button>

                    {/* Menu */}
                    <button
                        type="button"
                        className="admin-menu-button"
                        aria-label="Open menu"
                    >
                        <FontAwesomeIcon icon={faBars} />
                    </button>

                </div>

            </div>

            {/* Admin Navigation */}
            <nav className="admin-navigation">

                {navigation.map((item) => {
                    const isActive = pathname === item.path;

                    return (
                        <Link
                            key={item.path}
                            href={item.path}
                            className={`admin-nav-link ${
                                isActive ? "active" : ""
                            }`}
                            aria-current={isActive ? "page" : undefined}
                        >
                            <FontAwesomeIcon icon={item.icon} />

                            <span>{item.label}</span>
                        </Link>
                    );
                })}

            </nav>

        </header>
    );
}
