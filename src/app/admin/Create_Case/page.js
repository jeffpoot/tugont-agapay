import "../../style/admin.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircle,
    faCloudArrowUp,
    faUser,
    faPhone,
    faLocationDot,
    faCalendarDays,
    faBriefcase,
    faMapMarkedAlt
} from "@fortawesome/free-solid-svg-icons";

export default function CreateCase() {
    return (
        <main className="create-case-page">

            {/* Main Form Layout */}
            <div className="create-case-layout">
            <h1>Report Creation</h1>
            <p>Create a new community complaint or disaster report manually</p>
                {/* Left Side - Report Details */}
                <section className="create-case-left">

                    {/* 1. Report Type */}
                    <div className="create-case-section">

                        <div className="create-case-section-title">
                            <br/>
                            <span>1</span>
                            <div>
                                <h2>Report Type</h2>
                                <p>Select the type of report to create.</p>
                            </div>
                        </div>
                        <br/>

                        <div className="create-case-type-options">

                            <label className="create-case-type-card">
                                <input
                                    type="radio"
                                    name="reportType"
                                    value="community_complaint"
                                    defaultChecked
                                />

                                <span className="create-case-type-icon complaint-icon"></span>

                                <div>
                                    <h2>Community Complaint</h2>
                                    <p>Reports about non-disaster issues in the community.</p>
                                </div>
                            </label>
                            <br/>
                            
                            <label className="create-case-type-card">
                                <input
                                    type="radio"
                                    name="reportType"
                                    value="disaster_report"
                                />

                                <span className="create-case-type-icon disaster-icon"></span>

                                <div>
                                    <h2>Disaster Report</h2>
                                    <p>Reports about natural or man-made disasters.</p>
                                </div>
                            </label>

                        </div>
                        <br/>
                        {/* Category */}
                        <div className="create-case-field">
                            <label htmlFor="category">Category</label>

                            <select id="category" name="category" defaultValue="">
                                <option value="" disabled>Select a category type</option>
                            </select>
                        </div>

                    </div>


                    {/* 2. Report Details */}
                    <div className="create-case-section">

                        <div className="create-case-section-title">
                            <br/>
                            <span>2</span>
                            <div>
                                <h2>Report Details</h2>
                                <p>Provide the details of the report.</p>
                            </div>
                        </div>

                        {/* Title */}
                        <div className="create-case-field">
                            <label htmlFor="title">Title</label>

                            <input
                                type="text"
                                id="title"
                                name="title"
                                placeholder="Enter report title..."
                            />
                        </div>

                        {/* Description */}
                        <div className="create-case-field">
                            <label htmlFor="description">Description</label>

                            <textarea
                                id="description"
                                name="description"
                                placeholder="Provide a detailed description of the report..."
                                rows="3"
                            />
                        </div>

                        {/* Location and Map */}
                        <div className="create-case-location-layout">

                            <div className="create-case-location-fields">

                                <div className="create-case-field">
                                    <label htmlFor="location">Location</label>

                                    <input
                                        type="text"
                                        id="location"
                                        name="location"
                                        placeholder="Barangay, City, Province"
                                    />
                                </div>

                                <div className="create-case-field">
                                    <label htmlFor="dateTime">Time & Date</label>

                                    <input
                                        type="datetime-local"
                                        id="dateTime"
                                        name="dateTime"
                                    />
                                </div>

                                <div className="create-case-field">
                                    <label htmlFor="priority">Priority</label>

                                    <select
                                        id="priority"
                                        name="priority"
                                        defaultValue=""
                                    >
                                        <option value="" disabled>Select priority level</option>
                                        <option value="urgent">Urgent</option>
                                        <option value="non_urgent">Non-Urgent</option>
                                    </select>
                                </div>

                            </div>

                            {/* Map Placeholder */}
                            <div className="create-case-map-container">
                                <div className="create-case-map-placeholder">
                                    <FontAwesomeIcon icon={faMapMarkedAlt} />
                                    <p>Map Location Preview</p>
                                </div>

                                <p>Tap the map to move the pin.</p>

                                <button type="button">
                                    Use my current location
                                </button>
                            </div>

                        </div>

                    </div>

                </section>


                {/* Right Side - Supporting and Personal Information */}
                <section className="create-case-right">

                    {/* 3. Supporting Documents */}
                    <div className="create-case-section">

                        <div className="create-case-section-title">
                            <br/>
                            <span>3</span>
                            <div>
                                <h2>Supporting Documents</h2>
                                <p>Attach photos or documents (optional).</p>
                            </div>
                        </div>

                        <label
                            htmlFor="supportingDocuments"
                            className="create-case-upload-area"
                        >
                            <FontAwesomeIcon icon={faCloudArrowUp} />

                            <p>Drag and drop files here or click to upload</p>

                            <input
                                type="file"
                                id="supportingDocuments"
                                name="supportingDocuments"
                                accept="image/*,.pdf"
                                multiple
                                hidden
                            />
                        </label>

                    </div>


                    {/* 4. Resident Information */}
                    <div className="create-case-section">

                        <div className="create-case-section-title">
                            <br/>
                            <span>4</span>
                            <div>
                                <h2>Resident Information</h2>
                                <p>Provide the information of the resident who reported.</p>
                            </div>
                        </div>

                        <div className="create-case-field">
                            <label htmlFor="residentName">Name of Resident</label>

                            <div className="create-case-input-icon">
                                <FontAwesomeIcon icon={faUser} />

                                <input
                                    type="text"
                                    id="residentName"
                                    name="residentName"
                                    placeholder="Enter resident's full name..."
                                />
                            </div>
                        </div>

                        <div className="create-case-field">
                            <label htmlFor="contactNumber">Contact Number</label>

                            <div className="create-case-input-icon">
                                <FontAwesomeIcon icon={faPhone} />

                                <input
                                    type="tel"
                                    id="contactNumber"
                                    name="contactNumber"
                                    placeholder="Enter contact number..."
                                />
                            </div>
                        </div>

                        <div className="create-case-field">
                            <label htmlFor="residentAddress">Address</label>

                            <div className="create-case-input-icon">
                                <FontAwesomeIcon icon={faLocationDot} />

                                <input
                                    type="text"
                                    id="residentAddress"
                                    name="residentAddress"
                                    placeholder="Enter address..."
                                />
                            </div>
                        </div>

                    </div>


                    {/* 5. Official Information */}
                    <div className="create-case-section">

                        <div className="create-case-section-title">
                            <br/>
                            <span>5</span>
                            <div>
                                <h2>Official Information</h2>
                                <p>Provide the information of the staff who encoded the report.</p>
                            </div>
                        </div>

                        <div className="create-case-field">
                            <label htmlFor="officialName">Name of Official</label>

                            <div className="create-case-input-icon">
                                <FontAwesomeIcon icon={faUser} />

                                <input
                                    type="text"
                                    id="officialName"
                                    name="officialName"
                                    placeholder="Enter official's full name..."
                                />
                            </div>
                        </div>

                        <div className="create-case-field">
                            <label htmlFor="position">Position</label>

                            <div className="create-case-input-icon">
                                <FontAwesomeIcon icon={faBriefcase} />

                                <input
                                    type="text"
                                    id="position"
                                    name="position"
                                    placeholder="Enter position..."
                                />
                            </div>
                        </div>

                    </div>


                    {/* Form Actions */}
                    <div className="create-case-actions">

                        <button
                            type="button"
                            className="upload-case-bttn"
                        >
                            Upload Case
                        </button>

                        <button
                            type="button"
                            className="discard-case-bttn"
                        >
                            Discard Case
                        </button>

                    </div>

                </section>

            </div>

        </main>
    );
}
