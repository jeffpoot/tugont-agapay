"use client";
import { useState } from "react";
import "@/app/style/resident.css";
import ResidentNotification from "@/components/resident/notification/resident_notification";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBell,
    faFileCirclePlus,
    faClockRotateLeft,
    faBookOpen,
    faGear
} from "@fortawesome/free-solid-svg-icons";

export default function ResidentHeader() {
    const [showNotifications, setShowNotifications] = useState(false);



    return (
        <header className="resident-header">

            {/* Logo and title */}
            <div className="header-top">
                <Image
                    src="/TugontLogo.svg"
                    alt="Tugon't Agapay Logo"
                    width={100}
                    height={100}
                    className="logo"
                />

                <div className="header-text">
                    <h1 className="title">Tugon't Agapay</h1>

                    <p className="subtitle">
                        Community Complaint and Disaster Report System
                    </p>

                    {/* Notifications */}
                <button
                    type="button"
                    className="notification-button"
                    onClick={() => setShowNotifications(!showNotifications)}    
                >
                    <FontAwesomeIcon icon={faBell} />
                </button>
                {showNotifications && <ResidentNotification />}
                </div>

                
            </div>

            {/* Navigation buttons */}
            <nav className="resident-navigation">

                <Link href="/resident" className="nav-link">
                    <FontAwesomeIcon icon={faFileCirclePlus} />
                    <span>New</span>
                </Link>

                <Link href="/resident/Report_History" className="nav-link">
                    <FontAwesomeIcon icon={faClockRotateLeft} />
                    <span>Report History</span>
                </Link>

                <Link href="/resident/Help" className="nav-link">
                    <FontAwesomeIcon icon={faBookOpen} />
                    <span>Help</span>
                </Link>

                <Link href="/resident/User_Settings" className="nav-link">
                    <FontAwesomeIcon icon={faGear} />
                    <span>User Settings</span>
                </Link>

            </nav>

        </header>
    );
}
