
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";
import "@/app/style/resident.css";
import DiscardChangesModal from "@/components/modals/Resident/discardChanges/page";
import SaveChangesModal from "@/components/modals/Resident/saveChanges/page";

const complaintCategories = [
    "Infrastructure & Roads",
    "Environment & Sanitation",
    "Animals & Community Complaints",
    "Utilities & Public Service",
    "Accidents"
];

const disasterCategories = [
    "Flooding",
    "Fire Hazards",
    "Fallen Trees",
    "Earthquake",
    "Landslide",
    "Storm Damage"
];

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

function formatDateTime(value) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
}

export default function RecentReportDetailsModal({
    report,
    onClose,
    onSaved,
    onDiscard,
    discardLoading
}) {

    const supabase = useMemo(() => createClient(), []);

    const [assignment, setAssignment] = useState(null);
    const [loadingAssignment, setLoadingAssignment] = useState(true);
    const [assignmentError, setAssignmentError] = useState("");

    const [form, setForm] = useState({
        title: report.title || "",
        category: report.category || "",
        description: report.description || "",
        location: report.location || "",
        incident_datetime: formatDateTime(report.incident_datetime)
    });

    const [selectedCoordinates, setSelectedCoordinates] = useState({
        latitude: report.latitude ?? null,
        longitude: report.longitude ?? null
    });

    const [showMapModal, setShowMapModal] = useState(false);
    const [locationLoading, setLocationLoading] = useState(false);

    const [photos, setPhotos] = useState([]);
    const [newPhotos, setNewPhotos] = useState([]);
    const [loadingPhotos, setLoadingPhotos] = useState(true);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [showDiscardConfirmation, setShowDiscardConfirmation] =
        useState(false);
    const [showDiscardChangesConfirmation, setShowDiscardChangesConfirmation] =
    useState(false);
    const [showSaveConfirmation, setShowSaveConfirmation] =
    useState(false);    

    const isEditable =
        report.status === "pending" &&
        !loadingAssignment &&
        !assignment &&
        !assignmentError;

    const categories =
        report.report_type === "disaster_report"
            ? disasterCategories
            : complaintCategories;

   const assignedName = assignment?.official_name || "";


    useEffect(() => {
        let cancelled = false;

        async function loadAssignment() {
            setLoadingAssignment(true);
            setAssignmentError("");
            setAssignment(null);

            try {
                const { data, error } = await supabase.rpc(
                    "get_report_assigned_official",
                    {
                        p_report_id: report.id
                    }
                );

                if (error) throw error;

                if (!cancelled) {
                    if (data && data.length > 0) {
                        setAssignment({
                            official_id: data[0].official_id,
                            official_name: data[0].official_name
                        });
                    } else {
                        setAssignment(null);
                    }
                }
            } catch (error) {
                console.error("Assignment loading error:", error);

                if (!cancelled) {
                    setAssignmentError(
                        "Unable to check case assignment."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingAssignment(false);
                }
            }
        }

        loadAssignment();

        return () => {
            cancelled = true;
        };
    }, [supabase, report.id]);


    useEffect(() => {
        let cancelled = false;

        async function loadPhotos() {
            setLoadingPhotos(true);

            try {
                const { data, error: fetchError } = await supabase
                    .from("report_attachments")
                    .select("*")
                    .eq("report_id", report.id)
                    .order("uploaded_at", { ascending: true });

                if (fetchError) throw fetchError;

                const attachments = await Promise.all(
                    (data || []).map(async attachment => {
                        const {
                            data: signedData,
                            error: signedError
                        } = await supabase.storage
                            .from("report-attachments")
                            .createSignedUrl(attachment.file_url, 3600);

                        if (signedError) {
                            console.error(
                                "Unable to load attachment:",
                                signedError
                            );

                            return {
                                ...attachment,
                                signedUrl: null
                            };
                        }

                        return {
                            ...attachment,
                            signedUrl: signedData?.signedUrl || null
                        };
                    })
                );

                if (!cancelled) {
                    setPhotos(attachments);
                }
            } catch (err) {
                console.error("Attachment loading error:", err);

                if (!cancelled) {
                    setError("Unable to load report attachments.");
                }
            } finally {
                if (!cancelled) {
                    setLoadingPhotos(false);
                }
            }
        }

        loadPhotos();

        return () => {
            cancelled = true;
        };
    }, [supabase, report.id]);

    useEffect(() => {
        return () => {
            newPhotos.forEach(photo => {
                URL.revokeObjectURL(photo.preview);
            });
        };
    }, [newPhotos]);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));
    }

    async function handleMapSave(coordinates) {
        if (!isEditable) return;

        setSelectedCoordinates({
            latitude: coordinates.latitude,
            longitude: coordinates.longitude
        });

        setLocationLoading(true);
        setError("");

        try {
            const response = await fetch(
                `/api/reverse-geocode?lat=${coordinates.latitude}&lon=${coordinates.longitude}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Unable to identify location."
                );
            }

            setForm(previous => ({
                ...previous,
                location: data.location
            }));
        } catch (err) {
            console.error("Location lookup error:", err);

            setError(
                "The map pin was saved, but its address could not be identified. You can enter the location manually."
            );
        } finally {
            setLocationLoading(false);
        }
    }

    function handleAddPhotos(event) {
        if (!isEditable) return;

        const selectedFiles = Array.from(
            event.target.files || []
        );

        setError("");

        const remainingSlots =
            MAX_IMAGES - photos.length - newPhotos.length;

        if (selectedFiles.length > remainingSlots) {
            setError(
                `You can only attach ${MAX_IMAGES} images in total.`
            );
        }

        const validFiles = [];

        for (const file of selectedFiles.slice(0, remainingSlots)) {
            if (!allowedImageTypes.includes(file.type)) {
                setError(
                    "Only JPG, PNG, and WebP images are allowed."
                );
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                setError(
                    `${file.name} exceeds the 5 MB file size limit.`
                );
                continue;
            }

            validFiles.push(file);
        }

        const addedPhotos = validFiles.map(file => ({
            file,
            preview: URL.createObjectURL(file)
        }));

        setNewPhotos(previous => [
            ...previous,
            ...addedPhotos
        ]);

        event.target.value = "";
    }

    function handleRemoveNewPhoto(index) {
        setNewPhotos(previous =>
            previous.filter((_, i) => i !== index)
        );
    }

    async function handleRemoveExistingPhoto(photo) {
        if (!isEditable || loading) return;

        const confirmed = window.confirm(
            "Are you sure you want to remove this photo?"
        );

        if (!confirmed) return;

        setLoading(true);
        setError("");

        try {
            const { error: storageError } = await supabase.storage
                .from("report-attachments")
                .remove([photo.file_url]);

            if (storageError) throw storageError;

            const { error: deleteError } = await supabase
                .from("report_attachments")
                .delete()
                .eq("id", photo.id)
                .eq("report_id", report.id);

            if (deleteError) throw deleteError;

            setPhotos(previous =>
                previous.filter(item => item.id !== photo.id)
            );
        } catch (err) {
            console.error("Photo removal error:", err);

            setError(
                err.message || "Unable to remove this photo."
            );
        } finally {
            setLoading(false);
        }
    }

    async function handleSave() {
        if (!isEditable || loading) return;

        if (
            !form.title.trim() ||
            !form.category ||
            !form.description.trim() ||
            !form.location.trim()
        ) {
            setError("Please complete all required fields.");
            return;
        }

        if (
            selectedCoordinates.latitude === null ||
            selectedCoordinates.longitude === null
        ) {
            setError(
                "Please select the incident location on the map."
            );
            return;
        }

        if (form.description.trim().length < 10) {
            setError(
                "Description must contain at least 10 characters."
            );
            return;
        }

        const incidentDate = form.incident_datetime
            ? new Date(form.incident_datetime)
            : null;

        if (
            incidentDate &&
            Number.isNaN(incidentDate.getTime())
        ) {
            setError(
                "Please enter a valid incident date and time."
            );
            return;
        }

        const uploadedPaths = [];

        setLoading(true);
        setError("");

        try {
            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                throw new Error("Please log in again.");
            }

            const {
                data: activeAssignment,
                error: assignmentCheckError
            } = await supabase
                .from("report_assignments")
                .select("id")
                .eq("report_id", report.id)
                .is("unassigned_at", null)
                .limit(1);

            if (assignmentCheckError) {
                throw assignmentCheckError;
            }

            if (activeAssignment?.length) {
                throw new Error(
                    "This case has already been assigned and can no longer be edited."
                );
            }

            const { data, error: updateError } = await supabase
                .from("reports")
                .update({
                    title: form.title.trim(),
                    category: form.category,
                    description: form.description.trim(),
                    location: form.location.trim(),
                    latitude: selectedCoordinates.latitude,
                    longitude: selectedCoordinates.longitude,
                    incident_datetime: incidentDate
                        ? incidentDate.toISOString()
                        : null
                })
                .eq("id", report.id)
                .eq("resident_id", user.id)
                .eq("status", "pending")
                .select();

            if (updateError) throw updateError;

            if (!data?.length) {
                throw new Error(
                    "The report could not be updated."
                );
            }

            if (newPhotos.length > 0) {
                const attachmentRecords = [];

                for (const photo of newPhotos) {
                    const file = photo.file;

                    const safeFileName = file.name.replace(
                        /[^a-zA-Z0-9._-]/g,
                        "_"
                    );

                    const filePath =
                        `${user.id}/${report.id}/${crypto.randomUUID()}-${safeFileName}`;

                    const {
                        data: uploadData,
                        error: uploadError
                    } = await supabase.storage
                        .from("report-attachments")
                        .upload(filePath, file, {
                            contentType: file.type,
                            upsert: false
                        });

                    if (uploadError) {
                        throw new Error(
                            `Failed to upload ${file.name}: ${uploadError.message}`
                        );
                    }

                    uploadedPaths.push(uploadData.path);

                    attachmentRecords.push({
                        report_id: report.id,
                        file_url: uploadData.path,
                        file_name: file.name,
                        file_type: file.type,
                        uploaded_by: user.id
                    });
                }

                const { error: attachmentError } = await supabase
                    .from("report_attachments")
                    .insert(attachmentRecords);

                if (attachmentError) {
                    throw attachmentError;
                }
            }

            onSaved?.(data[0]);
            onClose?.();
        } catch (err) {
            console.error("Report update error:", err);

            if (uploadedPaths.length > 0) {
                const { error: cleanupError } = await supabase.storage
                    .from("report-attachments")
                    .remove(uploadedPaths);

                if (cleanupError) {
                    console.error(
                        "Attachment cleanup error:",
                        cleanupError
                    );
                }
            }

            setError(
                err.message ||
                "Unable to save changes. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    function handleDiscard() {
        setShowDiscardConfirmation(false);
        onClose?.();
    }

    return (
        <div className="report-modal-overlay">
            <div className="report-details-modal">

                <div className="report-modal-header">
                    <button
                        type="button"
                        className="report-back-bttn"
                        onClick={() =>
                            setShowDiscardConfirmation(true)
                        }
                    >
                        ←
                    </button>

                    <div>
                        <h2>Complaint Details</h2>

                        <p>
                            {isEditable
                                ? "View and edit information about this complaint"
                                : "View detailed information about this report"}
                        </p>
                    </div>
                </div>

                {!loadingAssignment && !isEditable && (
                    <div className="report-readonly-notice">
                        This report can no longer be edited.
                    </div>
                )}

                <div className="report-modal-content">

                    <section className="report-edit-section">

                        <div
                            className={`report-assignment-notice ${
                                report.status === "rejected"
                                    ? "rejected"
                                    : assignment
                                        ? "assigned"
                                        : ""
                            }`}
                        >
                            <span>
                                {report.status === "rejected"
                                    ? "ⓘ"
                                    : assignment
                                        ? "✓"
                                        : "◷"}
                            </span>

                            {report.status === "rejected"
                                ? "This report can no longer be edited. Please review the rejection reason for more information."
                                : loadingAssignment
                                    ? "Checking case assignment..."
                                    : assignmentError
                                        ? assignmentError
                                        : assignment
                                            ? `Assigned Barangay Official: ${assignedName || "Name unavailable"}`
                                            : "Case is currently unassigned"}
                        </div>

                        <div className="report-form-grid">

                            <div className="report-form-left">

                                <label>
                                    Title

                                    <input
                                        name="title"
                                        value={form.title}
                                        onChange={handleChange}
                                        disabled={!isEditable}
                                        placeholder="What is your complaint about?"
                                    />
                                </label>

                                <label>
                                    Category

                                    <select
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        disabled={!isEditable}
                                    >
                                        <option value="">
                                            Select category
                                        </option>

                                        {!categories.includes(form.category) &&
                                            form.category && (
                                                <option value={form.category}>
                                                    {form.category}
                                                </option>
                                            )}

                                        {categories.map(category => (
                                            <option
                                                key={category}
                                                value={category}
                                            >
                                                {category}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label>
                                    Time & Date

                                    <input
                                        type="datetime-local"
                                        name="incident_datetime"
                                        value={form.incident_datetime}
                                        onChange={handleChange}
                                        disabled={!isEditable}
                                    />
                                </label>

                                <label>
                                    Location

                                    <input
                                        name="location"
                                        value={form.location}
                                        onChange={handleChange}
                                        disabled={!isEditable}
                                        placeholder="Street, address, landmark, area"
                                    />
                                </label>

                            </div>

                            <div className="report-form-right">
                                <label>
                                    Description

                                    <textarea
                                        name="description"
                                        value={form.description}
                                        onChange={handleChange}
                                        disabled={!isEditable}
                                        placeholder="Provide a detailed description of the issue."
                                    />
                                </label>
                            </div>

                        </div>
                    </section>

                    <section className="report-location-section">
                        <h3>📍 Location</h3>

                        <button
                            type="button"
                            className="report-map-preview"
                            onClick={() => setShowMapModal(true)}
                            disabled={!isEditable || loading}
                        >
                            <MapPreviewWrapper
                                latitude={selectedCoordinates.latitude}
                                longitude={selectedCoordinates.longitude}
                            />

                            {isEditable && (
                                <div className="Complaint-map-overlay">
                                    <span>
                                        {selectedCoordinates.latitude !== null
                                            ? "Change Pinned Location"
                                            : "Select Location on Map"}
                                    </span>
                                </div>
                            )}
                        </button>

                        {selectedCoordinates.latitude !== null &&
                            selectedCoordinates.longitude !== null && (
                                <p className="Complaint-map-selected">
                                    <span>Location pinned</span>
                                    <span>
                                        {Number(selectedCoordinates.latitude).toFixed(6)},
                                        {Number(selectedCoordinates.longitude).toFixed(6)}
                                    </span>
                                </p>
                            )}
                    </section>
                </div>

                <section className="report-photos-section">
                    <h3>▣ Attached Photos</h3>

                    <div className="report-photos-list">

                        {photos.map(photo => (
                            <div
                                className="report-photo-item"
                                key={photo.id}
                            >
                                {photo.signedUrl ? (
                                    <img
                                        src={photo.signedUrl}
                                        alt={
                                            photo.file_name ||
                                            "Report attachment"
                                        }
                                    />
                                ) : (
                                    <p>Unable to load image</p>
                                )}

                                {isEditable && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveExistingPhoto(photo)
                                        }
                                        disabled={loading}
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        ))}

                        {newPhotos.map((photo, index) => (
                            <div
                                className="report-photo-item"
                                key={photo.preview}
                            >
                                <img
                                    src={photo.preview}
                                    alt={`New attachment ${index + 1}`}
                                />

                                {isEditable && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveNewPhoto(index)
                                        }
                                        disabled={loading}
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        ))}

                        {loadingPhotos && (
                            <p className="no-report-photos">
                                Loading attachments...
                            </p>
                        )}

                        {!loadingPhotos &&
                            photos.length === 0 &&
                            newPhotos.length === 0 && (
                                <p className="no-report-photos">
                                    No attached photos.
                                </p>
                            )}
                    </div>

                    {isEditable && (
                        <label className="add-report-photo-bttn">
                            <span>▣</span>
                            Add Photo

                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                multiple
                                onChange={handleAddPhotos}
                                disabled={
                                    loading ||
                                    photos.length + newPhotos.length >= MAX_IMAGES
                                }
                                hidden
                            />
                        </label>
                    )}

                    {isEditable && (
                        <p>
                            JPG, PNG, or WebP. Maximum of 5 images in total,
                            5 MB each.
                        </p>
                    )}
                </section>

                {locationLoading && (
                    <p>Identifying selected location...</p>
                )}

                {error && (
                    <p className="report-modal-error" role="alert">
                        {error}
                    </p>
                )}

                {report.status === "pending" && (
                    <div className="report-modal-footer">

                        {isEditable && (
                            <>
                                <button
                                    type="button"
                                    className="save-report-changes-bttn"
                                    onClick={() => setShowSaveConfirmation(true)}
                                    disabled={
                                        loading ||
                                        loadingPhotos ||
                                        locationLoading
                                    }
                                >
                                    Save Changes
                                </button>

                                <button
                                    type="button"
                                    className="discard-report-changes-bttn"
                                    onClick={() =>
                                        setShowDiscardChangesConfirmation(true)
                                    }
                                     disabled={loading || discardLoading}
                                >
                                    Discard Changes
                                </button>
                            </>
                        )}


                    </div>
                )}  

                {!isEditable && (
                    <div className="report-modal-footer">
                        <button
                            type="button"
                            className="discard-report-changes-bttn"
                            onClick={onClose}
                        >
                            Close
                        </button>
                    </div>
                )}

                {showDiscardConfirmation && (
                    <div className="report-confirm-overlay">
                        <div className="report-confirm-modal">
                            <h3>Discard Changes?</h3>

                            <p>
                                Are you sure you want to discard your changes?
                            </p>

                            <div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowDiscardConfirmation(false)
                                    }
                                >
                                    Keep Editing
                                </button>

                                <button
                                    type="button"
                                    onClick={handleDiscard}
                                >
                                    Discard
                                </button>
                            </div>
                        </div>
                    </div>
                )}  

                {/* Save Changes Confirmation Modal */}
                <SaveChangesModal
                    isOpen={showSaveConfirmation}
                    loading={loading}
                    onCancel={() => setShowSaveConfirmation(false)}
                    onConfirm={handleSave}
                />
                
                <DiscardChangesModal
                    isOpen={showDiscardChangesConfirmation}
                    loading={discardLoading}
                    onCancel={() =>
                        setShowDiscardChangesConfirmation(false)
                    }
                    onConfirm={() => onDiscard?.(report)}
                />
                <MapModal
                    isOpen={showMapModal}
                    onClose={() => setShowMapModal(false)}
                    latitude={selectedCoordinates.latitude}
                    longitude={selectedCoordinates.longitude}
                    onSave={handleMapSave}
                />

            </div>
        </div>
    );
}
