
"use client";

import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function CreateComplaint() {
    const supabase = createClient();

    const [fullName, setFullName] = useState("");
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [incidentDateTime, setIncidentDateTime] = useState("");
    const [description, setDescription] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Complaint Categories
    const complaintCategories = [
        "Infrastructure & Roads",
        "Environment & Sanitation",
        "Animals & Community Complaints",
        "Utilities & Public Service",
        "Accidents"
    ];

    // Get authenticated resident name
    useEffect(() => {
        async function getUserName() {
            const { data: { user }, error } = await supabase.auth.getUser();

            if (error || !user) {
                setFullName("Resident");
                return;
            }

            setFullName(user.user_metadata?.full_name || "Resident");
        }

        getUserName();
    }, []);

    // Submit Complaint
    async function handleSubmit(event) {
        event.preventDefault();

        setError("");
        setSuccess("");

        // Validate required fields
        if (
            !title.trim() ||
            !category ||
            !location.trim() ||
            !incidentDateTime ||
            !description.trim()
        ) {
            setError("Please complete all required fields.");
            return;
        }

        if (description.trim().length < 10) {
            setError("Description must contain at least 10 characters.");
            return;
        }

        setLoading(true);

        try {
            // Step 1: Get authenticated user
            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError || !user) {
                throw new Error("Please log in before submitting a complaint.");
            }

            // Step 2: Get resident profile ID
            const { data: resident, error: residentError } = await supabase
                .from("resident_profiles")
                .select("id")
                .eq("user_id", user.id)
                .single();

            if (residentError || !resident) {
                throw new Error("Resident profile not found.");
            }

            // Step 3: Insert complaint into reports table
            const { error: insertError } = await supabase
                .from("reports")
                .insert({
                    resident_id: resident.id,
                    report_type: "complaint",
                    title: title.trim(),
                    category: category,
                    description: description.trim(),
                    location: location.trim(),
                    incident_datetime: new Date(incidentDateTime).toISOString(),
                    priority: priority,
                    consent_given: false
                });

            if (insertError) {
                throw insertError;
            }

            // Step 4: Display success message
            setSuccess("Your complaint has been submitted successfully!");

            // Step 5: Clear form
            setTitle("");
            setCategory("");
            setLocation("");
            setIncidentDateTime("");
            setPriority("non_urgent");
            setDescription("");

        } catch (err) {
            console.error("Complaint submission error:", err);

            setError(
                err.message || "Failed to submit your complaint. Please try again."
            );

        } finally {
            setLoading(false);
        }
    }

    return (
        <main>

            {/* Left side panel para di malito */}
            <div className="LeftSidePanel-container">

                <div className="Complaint-header">

                    <Link href="/resident">
                        <button
                            type="button"
                            className="complaint-back-bttn"
                        >
                            Back
                        </button>
                    </Link>

                    <h1>Complaint Details</h1>

                    <p>
                        Tell us about the issue you'd like to complain, {fullName}
                    </p>

                </div>

                <form onSubmit={handleSubmit}>

                    {/* Title Container */}
                    <div className="Complaint-title-container">

                        <label htmlFor="Complaint-title">
                            Title
                        </label>

                        <input
                            id="Complaint-title"
                            type="text"
                            placeholder="What is your complaint all about?"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                        />

                    </div>

                    {/* Category Container */}
                    <div className="Complaint-category-container">

                        <label htmlFor="Complaint-category">
                            Category
                        </label>

                        <select
                            id="Complaint-category"
                            className="Complaint-category-dropdown"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            required
                        >
                            <option value="" disabled>
                                Select complaint category
                            </option>

                            {complaintCategories.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}

                        </select>

                    </div>

                    {/* Location Container */}
                    <div className="Complaint-location-container">

                        <label htmlFor="Complaint-location">
                            Location
                        </label>

                        <input
                            id="Complaint-location"
                            type="text"
                            placeholder="Street, address, landmark, area"
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            required
                        />

                    </div>

                    {/* Time & Date Container */}
                    <div className="Complaint-time&date-container">

                        <label htmlFor="Complaint-time&date">
                            Time & Date
                        </label>

                        <input
                            id="Complaint-time&date"
                            type="datetime-local"
                            value={incidentDateTime}
                            onChange={(e) => setIncidentDateTime(e.target.value)}
                            required
                        />

                    </div>

                    

                    {/* Description Container */}
                    <div className="Compaint-Description-Container">

                        <label htmlFor="Complaint-Description">
                            Description
                        </label>

                        <textarea
                            id="Complaint-Description"
                            placeholder="Provide a detailed description/explanation of the issue. Include when and how you noticed it affects the community."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            minLength={10}
                            required
                        />

                        <p>
                            Minimum of 10 characters. Please be specific to help
                            us understand and resolve the issue/complaint faster.
                        </p>

                    </div>

                    {/* Error Message */}
                    {error && (
                        <p className="error-message">
                            {error}
                        </p>
                    )}

                    {/* Success Message */}
                    {success && (
                        <p className="success-message">
                            {success}
                        </p>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="Complaint-submit-bttn"
                        disabled={loading}
                    >
                        {loading ? "Submitting..." : "Submit Complaint"}
                    </button>

                </form>

            </div>

        </main>
    );
}
