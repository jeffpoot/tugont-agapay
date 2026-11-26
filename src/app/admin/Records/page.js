
"use client";
import "../../style/admin.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faMagnifyingGlass,
    faFilter,
    faEye
} from "@fortawesome/free-solid-svg-icons";

export default function ReportRecords({ onViewDetails }) {

    // Sample Report Records
    const reports = [
        {
            id: 1,
            report_number: "2026-001",
            created_at: "2026-10-28",
            title: "Flooding on M.H. Del Pilar St.",
            type: "Disaster Report",
            status: "resolved",
            action_taken: "Rescue team deployed and clogged drainage cleared"
        },
        {
            id: 2,
            report_number: "2026-002",
            created_at: "2026-10-28",
            title: "Broken streetlight near the plaza",
            type: "Community Complaint",
            status: "in_progress",
            action_taken: "Referred to utilities; repair scheduled this week"
        },
        {
            id: 3,
            report_number: "2026-003",
            created_at: "2026-10-28",
            title: "Sidewalk improvement at Sabutan Elementary",
            type: "Community Complaint",
            status: "pending",
            action_taken: "Sidewalk repaired by barangay public works"
        },
        {
            id: 4,
            report_number: "2026-004",
            created_at: "2026-10-28",
            title: "Fallen tree on Rizal Ave.",
            type: "Disaster Report",
            status: "rejected",
            action_taken: "Tree cleared by barangay tanod and road reopened"
        },
        {
            id: 5,
            report_number: "2026-005",
            created_at: "2026-10-28",
            title: "Uncollected garbage on Rizal Ave.",
            type: "Disaster Report",
            status: "resolved",
            action_taken: "Duplicate of an existing case; reporter notified"
        },
        {
            id: 6,
            report_number: "2026-006",
            created_at: "2026-10-28",
            title: "Stray dogs near the market",
            type: "Community Complaint",
            status: "resolved",
            action_taken: "Awaiting assignment to a barangay official"
        },
        {
            id: 7,
            report_number: "2026-007",
            created_at: "2026-10-28",
            title: "Flooding on M.H. Del Pilar St.",
            type: "Disaster Report",
            status: "resolved",
            action_taken: "Rescue team deployed and clogged drainage cleared"
        }
    ];

    // Status Labels
    const statusLabels = {
        pending: "Pending",
        in_progress: "In Progress",
        rejected: "Rejected",
        resolved: "Resolved"
    };

    // Format Report Date
    function formatDate(date) {
        return new Date(date).toLocaleDateString("en-PH", {
            month: "2-digit",
            day: "2-digit",
            year: "numeric"
        });
    }

    return (
        <main className="report-records-page">

            {/* Page Header */}
            <div className="report-records-header">

                <h1>Report Records</h1>

                <p>
                    Designated records of every report: when it was filed,
                    what it was about, and the action taken to resolve it.
                </p>

            </div>


            {/* Search and Filter */}
            <div className="report-records-controls">

                {/* Search Bar */}
                <div className="report-records-search">

                    <input
                        type="text"
                        placeholder="Search by date, report or action..."
                    />

                    <FontAwesomeIcon icon={faMagnifyingGlass} />

                </div>


                {/* Status Filter */}
                <button
                    type="button"
                    className="report-records-filter"
                >
                    All Status

                    <FontAwesomeIcon icon={faFilter} />

                </button>

            </div>


            {/* Reports Table */}
            <div className="report-records-table-container">

                <table className="report-records-table">

                    <thead>
                        <tr>
                            <th>No.</th>
                            <th>Date</th>
                            <th>Report</th>
                            <th>Type</th>
                            <th>Status</th>
                            <th>Action Made to Resolve</th>
                            <th>Details</th>
                        </tr>
                    </thead>


                    <tbody>

                        {reports.map((report, index) => (

                            <tr key={report.id}>

                                {/* Report Number */}
                                <td>{index + 1}</td>


                                {/* Date */}
                                <td>{formatDate(report.created_at)}</td>


                                {/* Report Title */}
                                <td className="report-record-title">
                                    {report.title}
                                </td>


                                {/* Report Type */}
                                <td>{report.type}</td>


                                {/* Report Status */}
                                <td>
                                    <span className={`report-status status-${report.status}`}>
                                        {statusLabels[report.status] || report.status}
                                    </span>
                                </td>


                                {/* Action Taken */}
                                <td className="report-record-action">
                                    {report.action_taken}
                                </td>


                                {/* View Details */}
                                <td>
                                    <button
                                        type="button"
                                        className="report-record-view-bttn"
                                        onClick={() => onViewDetails?.(report)}
                                    >
                                        <FontAwesomeIcon icon={faEye} />
                                        View Details
                                    </button>
                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </main>
    );
}
