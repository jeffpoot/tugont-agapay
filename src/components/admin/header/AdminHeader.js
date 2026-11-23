"use client";

import "@/app/style/resident.css";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBell,
    faHouse,
    faFileCirclePlus,
    faUsers,
    faChartColumn,
    faBars
} from "@fortawesome/free-solid-svg-icons";
import "@/app/style/admin.css";



export default function AdminHeader() {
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
                        <h1 className="admin-title">Tugon't Agapay</h1>

                        <p className="admin-subtitle">
                            Community Complaint and Disaster Report System
                        </p>
                    </div>
                </div>

                {/* Header Actions */}
                <div className="admin-header-actions">
                    <button
                        type="button"
                        className="admin-notification-button"
                        aria-label="Notifications"
                    >
                        <FontAwesomeIcon icon={faBell} />
                    </button>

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

                <Link href="/admin/Overview" className="admin-nav-link">
                    <FontAwesomeIcon icon={faHouse} />
                    <span>Overview</span>
                </Link>

                <Link href="/admin/Create_Case" className="admin-nav-link">
                    <FontAwesomeIcon icon={faFileCirclePlus} />
                    <span>Create Case</span>
                </Link>

                <Link href="/admin/UserAccounts" className="admin-nav-link">
                    <FontAwesomeIcon icon={faUsers} />
                    <span>User Accounts</span>
                </Link>

                <Link href="/admin/Statistics" className="admin-nav-link">
                    <FontAwesomeIcon icon={faChartColumn} />
                    <span>Statistics</span>
                </Link>

            </nav>

        </header>
    );
}