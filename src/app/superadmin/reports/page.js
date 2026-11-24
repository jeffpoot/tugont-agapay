"use client";

import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
    faMagnifyingGlass,
    faFilter,
    faChevronLeft,
    faChevronRight,
    faEye
} from "@fortawesome/free-solid-svg-icons";     

export default function SuperAdminReportRecords() {
    return (
        <main className="superadmin-reports">
            {/*Top Container*/}
            <div className="superadmin-reports-top-container">
                <h1>Report Records</h1>
                <p>Final check and manage all community reports from residents</p>
            </div>

            {/* Reports Container */}
                <div className="manage-reports-container">

                    {/* Search and Filter */}
                    <div className="manage-reports-controls">

                        <div className="manage-reports-search">
                            <input
                                type="text"
                                placeholder="Search reports..."
                            />

                            <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </div>

                        <button
                            type="button"
                            className="manage-reports-filter"
                        >
                            <FontAwesomeIcon icon={faFilter} />
                            Filters
                        </button>

                    </div>


                    {/* Reports Table */}
                    <div className="manage-reports-table-container">

                        <table className="manage-reports-table">

                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Report Title</th>
                                    <th>Resident</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {/* 
                                
                                Content of reports 
                                Insert modal here

                                */}
                            </tbody>

                        </table>
                    </div>


                    {/* Table Footer and Pagination */}
                    <div className="manage-reports-footer">

                        <p>
                            {/* Content */}
                            showing 1-10 of 30 reports
                        </p>

                        <div className="manage-reports-pagination">

                            <button type="button">
                                <FontAwesomeIcon icon={faChevronLeft} />
                            </button>

                            {/* Content */}

                            <button type="button">
                                <FontAwesomeIcon icon={faChevronRight} />
                            </button>

                        </div>

                    </div>

                </div>

        </main>
    )
};