
"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faMagnifyingGlass,
    faFilter,
    faEye,
    faXmark,
    faUser,
    faPhone,
    faEnvelope,
    faLocationDot,
    faFileLines
} from "@fortawesome/free-solid-svg-icons";

export default function UserAccounts() {

    const [selectedUser, setSelectedUser] = useState(null);

    // Sample User Accounts
    const users = [
        {
            id: 1,
            full_name: "Juan Dela Cruz",
            phone_number: "0912 345 6789",
            email: "juandelacruz@gmail.com",
            address: "Silang, Cavite",
            total_reports: 3,
            account_type: "Resident",
            reports: [
                {
                    report_number: "001",
                    title: "Flooding on MH Del Pilar St.",
                    status: "pending",
                    created_at: "2026-09-22"
                },
                {
                    report_number: "002",
                    title: "Street Light not Working",
                    status: "in_progress",
                    created_at: "2026-09-23"
                },
                {
                    report_number: "003",
                    title: "Damaged Road",
                    status: "resolved",
                    created_at: "2026-09-24"
                }
            ]
        },
        {
            id: 2,
            full_name: "Maria Santos",
            phone_number: "0998 765 4123",
            email: "mariasantos@gmail.com",
            address: "Silang, Cavite",
            total_reports: 1,
            account_type: "Resident",
            reports: []
        },
        {
            id: 3,
            full_name: "Carlo Mendoza",
            phone_number: "0998 765 4123",
            email: "carlosawankarla@gmail.com",
            address: "Silang, Cavite",
            total_reports: 1,
            account_type: "Resident",
            reports: []
        },
        {
            id: 4,
            full_name: "Angela Reyes",
            phone_number: "0998 765 4123",
            email: "angelareyes@gmail.com",
            address: "Silang, Cavite",
            total_reports: 1,
            account_type: "Resident",
            reports: []
        },
        {
            id: 5,
            full_name: "Joshua Garcia",
            phone_number: "0998 765 4123",
            email: "joshgarciagwapo@gmail.com",
            address: "Silang, Cavite",
            total_reports: 1,
            account_type: "Resident",
            reports: []
        },
        {
            id: 6,
            full_name: "Sofia Garcia",
            phone_number: "0998 765 4123",
            email: "sofiabusiness@gmail.com",
            address: "Silang, Cavite",
            total_reports: 1,
            account_type: "Resident",
            reports: []
        },
        {
            id: 7,
            full_name: "Daniel Bautista",
            phone_number: "0998 765 4123",
            email: "danielbautista123@gmail.com",
            address: "Silang, Cavite",
            total_reports: 1,
            account_type: "Resident",
            reports: []
        }
    ];

    function formatDate(date) {
        return new Date(date).toLocaleDateString("en-PH", {
            month: "2-digit",
            day: "2-digit",
            year: "numeric"
        });
    }

    return (
        <main className="user-accounts-page">

            {/* Page Header */}
            <div className="user-accounts-header">
                <h1>User Accounts</h1>
                <p>View and manage user accounts and their submitted reports.</p>
            </div>


            {/* Search and Filter */}
            <div className="user-accounts-controls">

                <div className="user-accounts-search">
                    <input
                        type="text"
                        placeholder="Search users..."
                    />

                    <FontAwesomeIcon icon={faMagnifyingGlass} />
                </div>

                <button
                    type="button"
                    className="user-accounts-filter"
                >
                    All Types
                    <FontAwesomeIcon icon={faFilter} />
                </button>

            </div>


            {/* User Accounts Table */}
            <div className="user-accounts-table-container">

                <table className="user-accounts-table">

                    <thead>
                        <tr>
                            <th>No.</th>
                            <th>User</th>
                            <th>Phone Number</th>
                            <th>Email</th>
                            <th>Total Reports</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>

                        {users.map((user, index) => (
                            <tr key={user.id}>

                                <td>{index + 1}</td>

                                <td>
                                    <div className="user-account-name">
                                        <span className="user-account-avatar">
                                            <FontAwesomeIcon icon={faUser} />
                                        </span>

                                        {user.full_name}
                                    </div>
                                </td>

                                <td>{user.phone_number}</td>

                                <td>{user.email}</td>

                                <td>
                                    {user.total_reports} {user.total_reports === 1 ? "Report" : "Reports"}
                                </td>

                                <td>
                                    <button
                                        type="button"
                                        className="view-profile-bttn"
                                        onClick={() => setSelectedUser(user)}
                                    >
                                        <FontAwesomeIcon icon={faEye} />
                                        View Profile
                                    </button>
                                </td>

                            </tr>
                        ))}

                    </tbody>

                </table>

            </div>


            {/* User Profile Modal */}
            {selectedUser && (

                <div className="user-profile-modal-overlay">

                    <div className="user-profile-modal">

                        {/* Modal Header */}
                        <div className="user-profile-modal-header">
                            <h2>User Profile</h2>

                            <button
                                type="button"
                                onClick={() => setSelectedUser(null)}
                                className="close-profile-modal-bttn"
                            >
                                <FontAwesomeIcon icon={faXmark} />
                            </button>
                        </div>


                        {/* User Information */}
                        <div className="user-profile-information">

                            <div className="user-profile-avatar">
                                <FontAwesomeIcon icon={faUser} />
                            </div>

                            <h3>{selectedUser.full_name}</h3>
                            <p>{selectedUser.account_type}</p>

                            <div className="user-profile-details">

                                <div>
                                    <FontAwesomeIcon icon={faPhone} />
                                    <span>{selectedUser.phone_number}</span>
                                </div>

                                <div>
                                    <FontAwesomeIcon icon={faEnvelope} />
                                    <span>{selectedUser.email}</span>
                                </div>

                                <div>
                                    <FontAwesomeIcon icon={faLocationDot} />
                                    <span>{selectedUser.address}</span>
                                </div>

                            </div>

                        </div>


                        {/* Submitted Reports */}
                        <div className="user-profile-reports">

                            <div className="user-profile-reports-header">
                                <FontAwesomeIcon icon={faFileLines} />
                                <h3>Submitted Reports</h3>
                                <span>{selectedUser.total_reports}</span>
                            </div>

                            {selectedUser.reports.length > 0 ? (

                                selectedUser.reports.map((report) => (

                                    <div
                                        className="user-profile-report-item"
                                        key={report.report_number}
                                    >
                                        <div>
                                            <h4>{report.title}</h4>
                                            <p>#{report.report_number}</p>
                                            <p>{formatDate(report.created_at)}</p>
                                        </div>

                                        <span className={`report-status status-${report.status}`}>
                                            {report.status.replace("_", " ")}
                                        </span>

                                    </div>

                                ))

                            ) : (

                                <p className="no-user-reports">
                                    No submitted reports available.
                                </p>

                            )}

                        </div>


                        {/* Modal Footer */}
                        <div className="user-profile-modal-actions">

                            <button
                                type="button"
                                onClick={() => setSelectedUser(null)}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </main>
    );
}
