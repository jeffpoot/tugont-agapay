"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import{FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faBell,
    faBars,
    faClipboardList,
    faChartColumn
}from "@fortawesome/free-solid-svg-icons";

export default function SuperAdminHeader() {
    return(
        <header className="superadmin-header"> 
            {/*Header Top*/}
            <div className="superadmin-header-top">

                {/*Logo and Title*/}
                <div className="superadmin-header-brand">
                    <Image
                        src="/Tugon'tAgapayLogo_superadmin.svg"
                        alt="Tugon't Agapay Logo Super Admin"
                        width={100}
                        height={100}
                        className="superadmin-logo"
                    />
                </div>

                <div className="superadmin-header-text">
                    <h1 className="superadmin-title">Tugon't Agapay</h1>
                    <p className="superadmin-subtitle">
                        Community Complaint and Disaster Report System
                    </p>
                </div>

                {/*Header Actions*/}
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

            {/*Super Admin Navigation*/}
            <nav className="superadmin-navigation">
                <Link href="/superadmin/reports" className="superadmin-nav-link">
                    <FontAwesomeIcon icon={faClipboardList} />
                    <span>Reports</span>
                </Link>

                <Link href="/superadmin/statistics" className="superadmin-nav-link">
                    <FontAwesomeIcon icon={faChartColumn} />
                    <span>Statistics</span>
                </Link>
            </nav>

            <button
                type="button"
                className="superadmin-logout-button"
                aria-label="Logout"
            >
                Logout
            </button>
            
        </header>
    );
}



