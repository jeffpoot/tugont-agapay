
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faXmark,
    faCalendarDays,
    faLocationDot,
    faPhone,
    faUser,


    faImages,
    faCircleExclamation,
    faSpinner,
    faCircleCheck,
    faTimesCircle

} from "@fortawesome/free-solid-svg-icons";

export default function ReportPreview() {

    return (
        <div className="report-review-overlay">

            <div className="report-review-modal">

                {/* Modal Header */}
                <div className="report-review-header">

                    <span className="report-review-id">
                        Report ID: #
                    </span>

                    <button
                        type="button"
                        className="report-review-close-bttn"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>
                </div>


                {/* Report Title and Status */}
                <div className="report-review-title-section">

                    <h2>Title</h2>

                    <div className="report-review-labels">
                        {/*
                        
                        Progress Status Label
                        Insert logic here to determine the status of the report and display the appropriate label

                        */}

                    </div>

                </div>


                {/* Resident's Report Information */}
                <section className="report-review-section">

                    <div className="report-review-section-header">
                        <h3>Resident's Report Information</h3>
                    </div>


                    {/* Resident and Report Information */}
                    <div className="report-review-information">

                        {/* Resident Information */}
                        <div className="report-review-resident">

                            <img
                                src={"/images/default-profile.png"}
                                alt="Resident Profile"
                                className="report-review-avatar"
                            />

                            <div className="report-review-resident-details">

                                <p>Resident Name</p>

                                <p>
                                    <FontAwesomeIcon icon={faPhone} />
                                    Phone Number
                                </p>

                                <p>
                                    <FontAwesomeIcon icon={faLocationDot} />
                                    Address
                                </p>

                            </div>
                        </div>


                        {/* Report Information */}
                        <div className="report-review-metadata">

                            <div>
                                <FontAwesomeIcon icon={faCalendarDays} />

                                <div>
                                    <label>Date Reported</label>
                                    <p>inserted date</p>
                                </div>
                            </div>

                            <div>
                                <FontAwesomeIcon icon={faLocationDot} />

                                <div>
                                    <label>Location</label>
                                    <p>inserted location</p>
                                </div>
                            </div>

                            <div>
                                <div>
                                    <label>Type</label>
                                    <p>inserted type</p>
                                </div>
                            </div>

                        </div>

                    </div>


                    {/* Report Description */}
                    <div className="report-review-description">

                        <label>Report Description</label>

                        <p>inserted description</p>

                    </div>


                    {/* Supporting Evidence */}
                    <div className="report-review-evidence">

                        <h3>Supporting Evidence</h3>

                        <div className="report-review-photos">
                                {/*
                                
                                Insert images for supporting evidence

                                */}
                                <p>No supporting evidence attached.</p>
                        </div>

                    </div>

                </section>


                {/* Barangay Official Checking Information */}
                <section className="report-review-section">

                    <div className="report-review-section-header">
                        <h3>Barangay Official Checking Information</h3>
                    </div>


                    {/* Official Information */}
                    <div className="report-review-official-information">

                        <div className="report-review-checked-by">

                            <label>Checked By</label>

                            <div>
                                <span className="report-review-official-avatar">
                                    <FontAwesomeIcon icon={faUser} />
                                </span>

                                <p>inserted official name</p>

                            </div>

                        </div>


                        <div className="report-review-date-checked">

                            <FontAwesomeIcon icon={faCalendarDays} />

                            <div>
                                <label>Date Checked</label>

                                <p>
                                    inserted date
                                </p>
                            </div>

                        </div>

                    </div>


                    {/* Admin Explanation */}
                    <div className="report-review-explanation">

                        <label className="admin-explanation">
                            Review Remarks
                        </label>

                        <p>inserted review remarks</p>
                    </div>

                </section>


                {/* Modal Actions */}
                <div className="report-review-actions">

                    <button
                        type="button"
                        className="report-review-reject-bttn"
                    >
                        <FontAwesomeIcon icon={faTimesCircle} />
                        Reject Report
                    </button>

                    <button
                        type="button"
                        className="report-review-confirm-bttn"
                    >
                        Confirm Report
                    </button>

                </div>

            </div>

        </div>
    );
}
