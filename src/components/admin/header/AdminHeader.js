
"use client";

import "@/app/style/admin.css";

import { useEffect, useRef, useState } from "react";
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

import AdminUserServices from "@/components/modals/Admin/Admin_UserServices/page";

import "@/app/style/admin.css";

export default function AdminHeader() {
    const [isUserServicesOpen, setIsUserServicesOpen] = useState(false);

    const userServicesRef = useRef(null);
    const pathname = usePathname();

    useEffect(() => {
        setIsUserServicesOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!isUserServicesOpen) return;

        function handleOutsideClick(event) {
            if (
                userServicesRef.current &&
                !userServicesRef.current.contains(event.target)
            ) {
                setIsUserServicesOpen(false);
            }
        }

        function handleEscape(event) {
            if (event.key === "Escape") {
                setIsUserServicesOpen(false);
            }
        }

        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isUserServicesOpen]);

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

            <div className="admin-header-top">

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

                <div className="admin-header-actions">

                    {/* Notifications */}
                    <button
                        type="button"
                        className="admin-notification-button"
                        aria-label="Notifications"
                    >
                        <FontAwesomeIcon icon={faBell} />
                    </button>

                    <div
                        className="admin-user-services-wrapper"
                        ref={userServicesRef}
                    >
                        <button
                            type="button"
                            className="admin-menu-button"
                            aria-label={
                                isUserServicesOpen
                                    ? "Close user services"
                                    : "Open user services"
                            }
                            aria-expanded={isUserServicesOpen}
                            aria-controls="admin-user-services-menu"
                            aria-haspopup="menu"
                            onClick={() =>
                                setIsUserServicesOpen(previous => !previous)
                            }
                        >
                            <FontAwesomeIcon icon={faBars} />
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

