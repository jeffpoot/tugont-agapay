"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { createClient } from "@/lib/supabase/client";
import useScrollLock from "@/hooks/useScrollLock";

import ReportPhoto from "@/components/reports/ReportPhoto/page";
import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";

import DiscardChangesModal from "@/components/modals/Resident/discardChanges/page";
import SaveChangesModal from "@/components/modals/Resident/saveChanges/page";

import {
    getReportCategories,
    getReportPriority
} from "@/lib/reports/priorityManager";

/* =========================================================
   CONSTANTS
   ========================================================= */

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const emptyCoordinates = {
    latitude: null,
    longitude: null
};

/* =========================================================
   UTILITY FUNCTIONS
   ========================================================= */

function formatDateTime(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const localDate = new Date(
        date.getTime() -
        date.getTimezoneOffset() * 60000
    );

    return localDate.toISOString().slice(0, 16);
}

function validCoordinates(value) {
    return (
        value?.latitude != null &&
        value?.longitude != null &&
        String(value.latitude).trim() !== "" &&
        String(value.longitude).trim() !== "" &&
        Number.isFinite(Number(value.latitude)) &&
        Number.isFinite(Number(value.longitude)) &&
        Math.abs(Number(value.latitude)) <= 90 &&
        Math.abs(Number(value.longitude)) <= 180
    );
}

function normalizeCoordinates(value) {
    return validCoordinates(value)
        ? {
            latitude: Number(value.latitude),
            longitude: Number(value.longitude)
        }
        : { ...emptyCoordinates };
}

function createInitialForm(report) {
    return {
        title: report.title || "",
        category: report.category || "",
        description: report.description || "",
        location: report.location || "",
        incident_datetime: formatDateTime(
            report.incident_datetime
        )
    };
}

/* =========================================================
   REPORT DETAILS MODAL
   ========================================================= */

export default function RecentReportDetailsModal({
    report,
    onClose,
    onSaved
}) {

    const supabase = useMemo(
        () => createClient(),
        []
    );

    // Keep the background page locked while this modal exists.
    useScrollLock(true);

    /* =====================================================
       REFERENCES
       ===================================================== */

    const saveLock = useRef(false);
    const mountedRef = useRef(false);
    const locationRequestRef = useRef(0);
    const locationControllerRef = useRef(null);

    const previewUrls = useRef(new Set());

    /* =====================================================
       REPORT ASSIGNMENT STATES
       ===================================================== */

    const [assignment, setAssignment] = useState(null);

    const [loadingAssignment, setLoadingAssignment] =
        useState(true);

    const [assignmentError, setAssignmentError] =
        useState("");

    /* =====================================================
       FORM STATES
       ===================================================== */

    const [initialForm] = useState(
        () => createInitialForm(report)
    );

    const [form, setForm] = useState(
        () => createInitialForm(report)
    );

    const [initialCoordinates] = useState(
        () => normalizeCoordinates(report)
    );

    const [
        selectedCoordinates,
        setSelectedCoordinates
    ] = useState(
        () => normalizeCoordinates(report)
    );

    /* =====================================================
       LOCATION STATES
       ===================================================== */

    const [showMapModal, setShowMapModal] =
        useState(false);

    const [locationLoading, setLocationLoading] =
        useState(false);

    const [locationMessage, setLocationMessage] =
        useState("");

    /* =====================================================
       ATTACHMENT STATES
       ===================================================== */

    const [photos, setPhotos] = useState([]);
    const [newPhotos, setNewPhotos] = useState([]);
    const [removedPhotos, setRemovedPhotos] = useState([]);

    const [loadingPhotos, setLoadingPhotos] =
        useState(true);

    const [photosError, setPhotosError] =
        useState("");

    /* =====================================================
       SAVE AND CONFIRMATION STATES
       ===================================================== */

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [editingBlocked, setEditingBlocked] =
        useState(false);

    const [
        showDiscardChangesConfirmation,
        setShowDiscardChangesConfirmation
    ] = useState(false);

    const [
        showSaveConfirmation,
        setShowSaveConfirmation
    ] = useState(false);

    /* =====================================================
       DERIVED VALUES
       ===================================================== */

    const isDisaster =
        report.report_type === "disaster_report";

    const categories =
        getReportCategories(report.report_type);

    const assignedName =
        assignment?.official_name || "";

    const isEditable =
        report.status === "pending" &&
        !report.archived_at &&
        !loadingAssignment &&
        !assignment &&
        !assignmentError &&
        !editingBlocked;

    const hasCoordinates =
        validCoordinates(selectedCoordinates);

    const totalPhotos =
        photos.length + newPhotos.length;

    const hasUnsavedChanges =
        Object.keys(initialForm).some(
            key => initialForm[key] !== form[key]
        ) ||
        initialCoordinates.latitude !==
            selectedCoordinates.latitude ||
        initialCoordinates.longitude !==
            selectedCoordinates.longitude ||
        newPhotos.length > 0 ||
        removedPhotos.length > 0;

    const controlsDisabled =
        !isEditable ||
        loading ||
        showMapModal ||
        showSaveConfirmation ||
        showDiscardChangesConfirmation;

    const attachmentControlsDisabled =
        controlsDisabled ||
        loadingPhotos ||
        Boolean(photosError);

    /* =====================================================
       IMAGE GALLERY
       ===================================================== */

    const imageGallery = useMemo(
        () => [

            ...photos
                .filter(photo => photo.signedUrl)
                .map(photo => ({
                    src: photo.signedUrl,
                    alt:
                        photo.file_name ||
                        "Report attachment"
                })),

            ...newPhotos.map((photo, index) => ({
                src: photo.preview,
                alt: `New attachment ${index + 1}`
            }))

        ],
        [photos, newPhotos]
    );

    /* =====================================================
       COMPONENT LIFECYCLE
       ===================================================== */

    useEffect(() => {

        mountedRef.current = true;

        const urls = previewUrls.current;

        return () => {

            mountedRef.current = false;

            locationRequestRef.current += 1;

            locationControllerRef.current?.abort();

            urls.forEach(url =>
                URL.revokeObjectURL(url)
            );

            urls.clear();

        };

    }, []);

    /* =====================================================
       LOAD CASE ASSIGNMENT
       ===================================================== */

    useEffect(() => {

        let cancelled = false;

        async function loadAssignment() {

            setLoadingAssignment(true);
            setAssignmentError("");
            setAssignment(null);

            try {

                const { data, error } =
                    await supabase.rpc(
                        "get_report_assigned_official",
                        {
                            p_report_id: report.id
                        }
                    );

                if (error) throw error;

                if (cancelled) return;

                if (Array.isArray(data) && data.length) {

                    setAssignment({
                        official_id: data[0].official_id,
                        official_name: data[0].official_name
                    });

                } else {

                    setAssignment(null);

                }

            } catch {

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

    /* =====================================================
       LOAD EXISTING ATTACHMENTS
       ===================================================== */

    useEffect(() => {

        let cancelled = false;

        async function loadPhotos() {

            setLoadingPhotos(true);
            setPhotosError("");

            try {

                const {
                    data,
                    error: fetchError
                } = await supabase
                    .from("report_attachments")
                    .select("*")
                    .eq("report_id", report.id)
                    .order("uploaded_at", {
                        ascending: true
                    });

                if (fetchError) throw fetchError;

                const attachments = await Promise.all(

                    (data || []).map(
                        async attachment => {

                            const {
                                data: signedData,
                                error: signedError
                            } = await supabase.storage
                                .from("report-attachments")
                                .createSignedUrl(
                                    attachment.file_url,
                                    3600
                                );

                            return {
                                ...attachment,
                                signedUrl: signedError
                                    ? null
                                    : signedData?.signedUrl || null
                            };

                        }
                    )

                );

                if (!cancelled) {
                    setPhotos(attachments);
                }

            } catch {

                if (!cancelled) {

                    setPhotosError(
                        "Unable to load report attachments. Reopen this report to try again."
                    );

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

    /* =====================================================
       HANDLE FORM CHANGES
       ===================================================== */

    function handleChange(event) {

        if (
            controlsDisabled ||
            saveLock.current
        ) {
            return;
        }

        const { name, value } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: value
        }));

        setError("");

        // Do not retain an old pin for a newly entered address.
        if (
            name === "location" &&
            value !== form.location
        ) {

            locationRequestRef.current += 1;

            locationControllerRef.current?.abort();

            setSelectedCoordinates({
                ...emptyCoordinates
            });

            setLocationLoading(false);
            setLocationMessage("");

        }

    }

    /* =====================================================
       OPEN LOCATION MAP
       ===================================================== */

    function handleOpenMap() {

        if (
            loading ||
            locationLoading ||
            saveLock.current
        ) {
            return;
        }

        // Read-only reports can open the map if a pin exists.
        if (!isEditable && !hasCoordinates) {
            return;
        }

        setShowMapModal(true);

    }

    /* =====================================================
       SAVE SELECTED MAP LOCATION
       ===================================================== */

    async function handleMapSave(coordinates) {

        if (
            !isEditable ||
            saveLock.current ||
            !validCoordinates(coordinates)
        ) {
            return;
        }

        locationControllerRef.current?.abort();

        const controller = new AbortController();

        locationControllerRef.current = controller;

        const requestId =
            ++locationRequestRef.current;

        const normalized =
            normalizeCoordinates(coordinates);

        const { latitude, longitude } = normalized;

        const fallbackLocation =
            `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

        setSelectedCoordinates(normalized);

        setForm(previous => ({
            ...previous,
            location: fallbackLocation
        }));

        setLocationLoading(true);
        setLocationMessage("");
        setError("");

        const timeout = setTimeout(
            () => controller.abort(),
            10000
        );

        function isCurrentRequest() {
            return (
                mountedRef.current &&
                requestId === locationRequestRef.current
            );
        }

        try {

            const response = await fetch(
                `/api/reverse-geocode?lat=${latitude}&lon=${longitude}`,
                {
                    signal: controller.signal,
                    cache: "no-store"
                }
            );

            const data = await response.json();

            if (!isCurrentRequest()) return;

            if (
                !response.ok ||
                typeof data.location !== "string" ||
                !data.location.trim() ||
                data.location === "Unknown location"
            ) {

                throw new Error(
                    "Unable to identify location."
                );

            }

            setForm(previous => ({
                ...previous,
                location: data.location
            }));

        } catch {

            if (isCurrentRequest()) {

                setLocationMessage(
                    "The map pin was saved, but its address could not be identified."
                );

            }

        } finally {

            clearTimeout(timeout);

            if (isCurrentRequest()) {

                setLocationLoading(false);

            }

        }

    }

    /* =====================================================
       HANDLE NEW ATTACHMENTS
       ===================================================== */

    function handleAddPhotos(event) {

        if (
            attachmentControlsDisabled ||
            saveLock.current
        ) {

            event.target.value = "";

            return;
        }

        const selectedFiles = Array.from(
            event.target.files || []
        );

        event.target.value = "";

        if (!selectedFiles.length) return;

        setError("");

        const remainingSlots = Math.max(
            0,
            MAX_IMAGES - totalPhotos
        );

        if (selectedFiles.length > remainingSlots) {

            setError(
                `You can only attach ${MAX_IMAGES} images in total.`
            );

            return;
        }

        const addedPhotos = [];
        const validationErrors = [];

        for (const file of selectedFiles) {

            if (!allowedImageTypes.includes(file.type)) {

                validationErrors.push(
                    `${file.name}: Unsupported image format.`
                );

                continue;
            }

            if (file.size === 0) {

                validationErrors.push(
                    `${file.name}: The selected image is empty.`
                );

                continue;
            }

            if (file.size > MAX_FILE_SIZE) {

                validationErrors.push(
                    `${file.name}: Exceeds the 5 MB file size limit.`
                );

                continue;
            }

            const preview = URL.createObjectURL(file);

            previewUrls.current.add(preview);

            addedPhotos.push({
                id: crypto.randomUUID(),
                file,
                preview
            });

        }

        setNewPhotos(previous => [
            ...previous,
            ...addedPhotos
        ]);

        if (validationErrors.length > 0) {

            setError(
                validationErrors.join(" ")
            );

        }

    }

    /* =====================================================
       REMOVE UNSAVED ATTACHMENT
       ===================================================== */

    function handleRemoveNewPhoto(photoId) {

        if (
            attachmentControlsDisabled ||
            saveLock.current
        ) {
            return;
        }

        const photo = newPhotos.find(
            item => item.id === photoId
        );

        if (!photo) return;

        URL.revokeObjectURL(photo.preview);

        previewUrls.current.delete(photo.preview);

        setNewPhotos(previous =>
            previous.filter(
                item => item.id !== photoId
            )
        );

        setError("");

    }

    /* =====================================================
       MARK EXISTING ATTACHMENT FOR REMOVAL
       ===================================================== */

    function handleRemoveExistingPhoto(photo) {

        if (
            attachmentControlsDisabled ||
            saveLock.current
        ) {
            return;
        }

        setRemovedPhotos(previous => {

            if (
                previous.some(
                    item => item.id === photo.id
                )
            ) {
                return previous;
            }

            return [
                ...previous,
                photo
            ];

        });

        setPhotos(previous =>
            previous.filter(
                item => item.id !== photo.id
            )
        );

        setError("");

    }

    /* =====================================================
       VALIDATE REPORT CHANGES
       ===================================================== */

    function validateForm() {

        if (
            !form.title.trim() ||
            !form.category ||
            !form.description.trim() ||
            !form.location.trim() ||
            !form.incident_datetime
        ) {

            return "Please complete all required fields.";

        }

        if (form.title.trim().length > 200) {

            return "Title cannot exceed 200 characters.";

        }

        if (
            !categories.includes(form.category) ||
            !getReportPriority(form.category)
        ) {

            return "Please select a valid report category.";

        }

        if (form.description.trim().length < 10) {

            return "Description must contain at least 10 characters.";

        }

        const incidentDate = new Date(
            form.incident_datetime
        );

        if (Number.isNaN(incidentDate.getTime())) {

            return "Please enter a valid incident date and time.";

        }

        if (incidentDate.getTime() > Date.now()) {

            return "The incident date cannot be in the future.";

        }

        const hasPartialCoordinates =
            selectedCoordinates.latitude != null ||
            selectedCoordinates.longitude != null;

        if (
            hasPartialCoordinates &&
            !validCoordinates(selectedCoordinates)
        ) {

            return "The selected map coordinates are invalid.";

        }

        if (totalPhotos > MAX_IMAGES) {

            return `A maximum of ${MAX_IMAGES} images is allowed.`;

        }

        const invalidImage = newPhotos.some(
            photo =>
                !allowedImageTypes.includes(photo.file.type) ||
                photo.file.size === 0 ||
                photo.file.size > MAX_FILE_SIZE
        );

        if (invalidImage) {

            return "Please review your selected attachments.";

        }

        return "";

    }

    /* =====================================================
       REQUEST SAVE CONFIRMATION
       ===================================================== */

    function requestSave() {

        if (
            !isEditable ||
            saveLock.current ||
            loadingPhotos ||
            photosError ||
            locationLoading ||
            !hasUnsavedChanges
        ) {
            return;
        }

        const validationError = validateForm();

        if (validationError) {

            setError(validationError);

            return;
        }

        setError("");

        setShowSaveConfirmation(true);

    }

    /* =====================================================
       CHECK LATEST CASE ASSIGNMENT
       ===================================================== */

    async function checkLatestAssignment() {

        const { data, error } = await supabase.rpc(
            "get_report_assigned_official",
            {
                p_report_id: report.id
            }
        );

        if (error) {

            throw new Error(
                "Unable to verify case assignment. Please try again."
            );

        }

        if (Array.isArray(data) && data.length) {

            if (mountedRef.current) {

                setAssignment({
                    official_id: data[0].official_id,
                    official_name: data[0].official_name
                });

            }

            throw new Error(
                "This case has already been assigned and can no longer be edited."
            );

        }

    }

    /* =====================================================
       REMOVE DEFINITELY UNCOMMITTED UPLOADS
       ===================================================== */

    async function cleanupUncommittedUploads(paths) {

        if (!paths.length) return;

        try {

            const { error } = await supabase.storage
                .from("report-attachments")
                .remove(paths);

            if (error) {

                console.warn(
                    "Uncommitted attachment cleanup failed."
                );

            }

        } catch {

            console.warn(
                "Uncommitted attachment cleanup could not be completed."
            );

        }

    }

    /* =====================================================
       SAVE REPORT CHANGES
       ===================================================== */

    async function handleSave() {

        if (
            !isEditable ||
            saveLock.current ||
            loadingPhotos ||
            photosError ||
            locationLoading
        ) {
            return;
        }

        const validationError = validateForm();

        if (validationError) {

            setShowSaveConfirmation(false);
            setError(validationError);

            return;
        }

        saveLock.current = true;

        setLoading(true);
        setError("");

        const uploadedPaths = [];

        let updatedReport = null;
        let reportUpdateAttempted = false;
        let attachmentInsertAttempted = false;

        try {

            /* =============================================
               STEP 1 — AUTHENTICATE RESIDENT
               ============================================= */

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError || !user) {

                throw new Error(
                    "Please log in again."
                );

            }

            /* =============================================
               STEP 2 — VERIFY OWNERSHIP AND STATUS
               ============================================= */

            const {
                data: currentReport,
                error: reportCheckError
            } = await supabase
                .from("reports")
                .select("id, status, archived_at, updated_at")
                .eq("id", report.id)
                .eq("resident_id", user.id)
                .maybeSingle();

            if (reportCheckError) {

                throw new Error(
                    "Unable to verify the current report."
                );

            }

            if (
                !currentReport ||
                currentReport.status !== "pending" ||
                currentReport.archived_at
            ) {

                setEditingBlocked(true);

                throw new Error(
                    "This report can no longer be edited."
                );

            }

            if (
                report.updated_at &&
                currentReport.updated_at !== report.updated_at
            ) {

                setEditingBlocked(true);

                throw new Error(
                    "This report has changed since it was opened. Close and reopen it before editing."
                );

            }

            await checkLatestAssignment();

            /* =============================================
               STEP 3 — UPLOAD NEW ATTACHMENTS
               ============================================= */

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
                        "Unable to upload one or more supporting images."
                    );

                }

                const uploadedPath =
                    uploadData?.path || filePath;

                uploadedPaths.push(uploadedPath);

                attachmentRecords.push({
                    report_id: report.id,
                    file_url: uploadedPath,
                    file_name: file.name,
                    file_type: file.type,
                    uploaded_by: user.id
                });

            }

            /* =============================================
               STEP 4 — RECHECK CASE ASSIGNMENT
               ============================================= */

            await checkLatestAssignment();

            /* =============================================
               STEP 5 — UPDATE REPORT INFORMATION
               ============================================= */

            const coordinates =
                normalizeCoordinates(
                    selectedCoordinates
                );

            let updateQuery = supabase
                .from("reports")
                .update({
                    title: form.title.trim(),
                    category: form.category,
                    description: form.description.trim(),
                    location: form.location.trim(),

                    latitude: coordinates.latitude,
                    longitude: coordinates.longitude,

                    incident_datetime: new Date(
                        form.incident_datetime
                    ).toISOString(),

                    priority: getReportPriority(
                        form.category
                    )
                })
                .eq("id", report.id)
                .eq("resident_id", user.id)
                .eq("status", "pending")
                .is("archived_at", null);

            // Prevent overwriting a newer version of the report.
            if (currentReport.updated_at) {

                updateQuery = updateQuery.eq(
                    "updated_at",
                    currentReport.updated_at
                );

            }

            reportUpdateAttempted = true;

            const {
                data,
                error: updateError
            } = await updateQuery.select();

            if (updateError) {

                throw new Error(
                    "Unable to confirm the report update."
                );

            }

            if (!data?.length) {

                reportUpdateAttempted = false;

                setEditingBlocked(true);

                throw new Error(
                    "The report has changed or can no longer be edited."
                );

            }

            updatedReport = data[0];

            /* =============================================
               STEP 6 — SAVE NEW ATTACHMENT RECORDS
               ============================================= */

            if (attachmentRecords.length > 0) {

                await checkLatestAssignment();

                attachmentInsertAttempted = true;

                const {
                    error: attachmentError
                } = await supabase
                    .from("report_attachments")
                    .insert(attachmentRecords);

                if (attachmentError) {

                    throw new Error(
                        "Unable to confirm the new attachment records."
                    );

                }

            }

            /* =============================================
               STEP 7 — REMOVE SELECTED ATTACHMENTS
               ============================================= */

            if (removedPhotos.length > 0) {

                await checkLatestAssignment();

                const {
                    data: removed,
                    error: removalError
                } = await supabase
                    .from("report_attachments")
                    .delete()
                    .eq("report_id", report.id)
                    .in(
                        "id",
                        removedPhotos.map(
                            photo => photo.id
                        )
                    )
                    .select("id");

                if (removalError) {

                    throw new Error(
                        "Unable to confirm attachment removal."
                    );

                }

                const removedIds = new Set(
                    (removed || []).map(
                        item => item.id
                    )
                );

                const confirmedRemovedPaths =
                    removedPhotos
                        .filter(photo =>
                            removedIds.has(photo.id)
                        )
                        .map(photo => photo.file_url);

                if (confirmedRemovedPaths.length > 0) {

                    const {
                        error: storageError
                    } = await supabase.storage
                        .from("report-attachments")
                        .remove(
                            confirmedRemovedPaths
                        );

                    if (storageError) {

                        console.warn(
                            "Removed attachment storage cleanup failed."
                        );

                    }

                }

                if (
                    removedIds.size !== removedPhotos.length
                ) {

                    throw new Error(
                        "Some attachment removals could not be completed."
                    );

                }

            }

            /* =============================================
               STEP 8 — COMPLETE SAVE
               ============================================= */

            if (mountedRef.current) {

                setShowSaveConfirmation(false);

                onSaved?.(updatedReport);

                onClose?.();

            }

        } catch (err) {

            /*
             * Only delete new uploads if attachment metadata
             * insertion has definitely not been attempted.
             *
             * If insertion was attempted but its result is
             * uncertain, preserve the files to avoid deleting
             * an attachment that may already be linked.
             */

            if (!attachmentInsertAttempted) {

                await cleanupUncommittedUploads(
                    uploadedPaths
                );

            }

            if (!mountedRef.current) return;

            setShowSaveConfirmation(false);

            if (updatedReport) {

                /*
                 * Report fields were saved, but an attachment
                 * operation failed or could not be confirmed.
                 * Block another save to prevent duplication.
                 */

                setEditingBlocked(true);

                onSaved?.(updatedReport);

                setError(
                    "Your report information was saved, but some attachment changes could not be completed or confirmed. Close and reopen the report to review its current attachments."
                );

            } else if (reportUpdateAttempted) {

                setEditingBlocked(true);

                setError(
                    "The result of your report update could not be confirmed. Close and reopen your report history before making further changes."
                );

            } else {

                setError(
                    err.message ||
                    "Unable to save changes. Please try again."
                );

            }

        } finally {

            saveLock.current = false;

            if (mountedRef.current) {

                setLoading(false);

            }

        }

    }

    /* =====================================================
       CLOSE OR DISCARD REPORT
       ===================================================== */

    function requestClose() {

        if (saveLock.current || loading) return;

        if (
            !editingBlocked &&
            hasUnsavedChanges
        ) {

            setShowDiscardChangesConfirmation(true);

        } else {

            onClose?.();

        }

    }

    function handleDiscard() {

        if (saveLock.current || loading) return;

        setShowDiscardChangesConfirmation(false);

        onClose?.();

    }

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (

        <div className="report-modal-overlay">

            <div
                className="report-details-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-details-heading"
                aria-busy={loading}
            >

                {/* =========================================
                   MODAL HEADER
                   ========================================= */}

                <div className="report-modal-header">

                    <button
                        type="button"
                        className="report-back-bttn"
                        onClick={requestClose}
                        disabled={loading}
                        aria-label="Close report details"
                    >
                        ←
                    </button>

                    <div>

                        <h2 id="report-details-heading">

                            {isDisaster
                                ? "Disaster Report Details"
                                : "Complaint Details"}

                        </h2>

                        <p>

                            {isEditable
                                ? isDisaster
                                    ? "View and edit information about this disaster report"
                                    : "View and edit information about this complaint"
                                : "View detailed information about this report"}

                        </p>

                    </div>

                </div>

                {/* Read-only Notice */}

                {!loadingAssignment && !isEditable && (

                    <div className="report-readonly-notice">

                        {assignmentError
                            ? "Editing is unavailable because case assignment could not be verified."
                            : editingBlocked
                                ? "Editing is temporarily unavailable. Reopen the report to review its latest information."
                                : "This report can no longer be edited."}

                    </div>

                )}

                {/* =========================================
                   REPORT CONTENT
                   ========================================= */}

                <div className="report-modal-content">

                    {/* =====================================
                       REPORT INFORMATION
                       ===================================== */}

                    <section className="report-edit-section">

                        {/* Assignment Notice */}

                        <div
                            className={`report-assignment-notice ${
                                report.status === "rejected"
                                    ? "rejected"
                                    : assignment
                                        ? "assigned"
                                        : ""
                            }`}
                            role="status"
                        >

                            <span aria-hidden="true">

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

                        {/* Form Grid */}

                        <div className="report-form-grid">

                            {/* Left Column */}

                            <div className="report-form-left">

                                <label>

                                    Title

                                    <input
                                        name="title"
                                        value={form.title}
                                        onChange={handleChange}
                                        maxLength={200}
                                        disabled={controlsDisabled}
                                        placeholder={
                                            isDisaster
                                                ? "What is your report about?"
                                                : "What is your complaint about?"
                                        }
                                    />

                                </label>

                                <label>

                                    Category

                                    <select
                                        name="category"
                                        value={form.category}
                                        onChange={handleChange}
                                        disabled={controlsDisabled}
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

                                    Time &amp; Date

                                    <input
                                        type="datetime-local"
                                        name="incident_datetime"
                                        value={form.incident_datetime}
                                        onChange={handleChange}
                                        disabled={controlsDisabled}
                                    />

                                </label>

                                <label>

                                    Location

                                    <input
                                        name="location"
                                        value={form.location}
                                        onChange={handleChange}
                                        disabled={
                                            controlsDisabled ||
                                            locationLoading
                                        }
                                        placeholder="Street, address, landmark, area"
                                    />

                                </label>

                            </div>

                            {/* Right Column */}

                            <div className="report-form-right">

                                <label>

                                    Description

                                    <textarea
                                        name="description"
                                        value={form.description}
                                        onChange={handleChange}
                                        minLength={10}
                                        disabled={controlsDisabled}
                                        placeholder={
                                            isDisaster
                                                ? "Provide a detailed description of the disaster."
                                                : "Provide a detailed description of the issue."
                                        }
                                    />

                                </label>

                            </div>

                        </div>

                    </section>

                    {/* =====================================
                       LOCATION SECTION
                       ===================================== */}

                    <section className="report-location-section">

                        <h3>📍 Location</h3>

                        <button
                            type="button"
                            className="report-map-preview"
                            onClick={handleOpenMap}
                            disabled={
                                loading ||
                                locationLoading ||
                                (!isEditable && !hasCoordinates)
                            }
                            aria-label={
                                isEditable
                                    ? "Select report location on map"
                                    : "View recorded report location"
                            }
                        >

                            <MapPreviewWrapper
                                latitude={selectedCoordinates.latitude}
                                longitude={selectedCoordinates.longitude}
                            />

                            {(isEditable || hasCoordinates) && (

                                <div className="Complaint-map-overlay">

                                    <span>

                                        {isEditable
                                            ? hasCoordinates
                                                ? "Change Pinned Location"
                                                : "Select Location on Map"
                                            : "View Report Location"}

                                    </span>

                                </div>

                            )}

                        </button>

                        {hasCoordinates ? (

                            <p className="Complaint-map-selected">

                                <span>Location pinned</span>

                                <span>

                                    {Number(
                                        selectedCoordinates.latitude
                                    ).toFixed(6)},

                                    {" "}

                                    {Number(
                                        selectedCoordinates.longitude
                                    ).toFixed(6)}

                                </span>

                            </p>

                        ) : (

                            <p className="Complaint-map-selected">

                                <span>

                                    {isEditable
                                        ? "Map pin is optional"
                                        : "No map coordinates recorded"}

                                </span>

                            </p>

                        )}

                    </section>

                </div>

                {/* =========================================
                   ATTACHED PHOTOS
                   ========================================= */}

                <section className="report-photos-section">

                    <h3>▣ Attached Photos</h3>

                    <div
                        className="report-photos-list"
                        aria-busy={loadingPhotos}
                    >

                        {/* Existing Photos */}

                        {photos.map(photo => (

                            <div
                                className="report-photo-item"
                                key={photo.id}
                            >

                                {photo.signedUrl ? (

                                    <ReportPhoto
                                        gallery={imageGallery}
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
                                            handleRemoveExistingPhoto(
                                                photo
                                            )
                                        }
                                        disabled={
                                            attachmentControlsDisabled
                                        }
                                        aria-label={`Remove ${photo.file_name || "attachment"}`}
                                    >
                                        ×
                                    </button>

                                )}

                            </div>

                        ))}

                        {/* Newly Added Photos */}

                        {newPhotos.map((photo, index) => (

                            <div
                                className="report-photo-item"
                                key={photo.id}
                            >

                                <ReportPhoto
                                    gallery={imageGallery}
                                    src={photo.preview}
                                    alt={`New attachment ${index + 1}`}
                                />

                                {isEditable && (

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleRemoveNewPhoto(
                                                photo.id
                                            )
                                        }
                                        disabled={
                                            attachmentControlsDisabled
                                        }
                                        aria-label={`Remove ${photo.file.name}`}
                                    >
                                        ×
                                    </button>

                                )}

                            </div>

                        ))}

                        {/* Loading State */}

                        {loadingPhotos && (

                            <p
                                className="no-report-photos"
                                role="status"
                            >
                                Loading attachments...
                            </p>

                        )}

                        {/* Empty State */}

                        {!loadingPhotos &&
                            !photosError &&
                            photos.length === 0 &&
                            newPhotos.length === 0 && (

                                <p className="no-report-photos">
                                    No attached photos.
                                </p>

                            )}

                        {/* Attachment Error */}

                        {photosError && (

                            <p
                                className="report-modal-error"
                                role="alert"
                            >
                                {photosError}
                            </p>

                        )}

                    </div>

                    {/* Add Photo */}

                    {isEditable && (

                        <>

                            <label className="add-report-photo-bttn">

                                <span aria-hidden="true">▣</span>

                                Add Photo

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={handleAddPhotos}
                                    disabled={
                                        attachmentControlsDisabled ||
                                        totalPhotos >= MAX_IMAGES
                                    }
                                    hidden
                                />

                            </label>

                            <p>

                                JPG, PNG, or WebP.
                                Maximum of 5 images in total,
                                5 MB each.

                            </p>

                        </>

                    )}

                </section>

                {/* =========================================
                   FEEDBACK MESSAGES
                   ========================================= */}

                {locationLoading && (

                    <p role="status">
                        Identifying selected location...
                    </p>

                )}

                {locationMessage && (

                    <p role="status">
                        {locationMessage}
                    </p>

                )}

                {error && (

                    <p
                        className="report-modal-error"
                        role="alert"
                    >
                        {error}
                    </p>

                )}

                {/* =========================================
                   FOOTER ACTIONS
                   ========================================= */}

                <div className="report-modal-footer">

                    {isEditable ? (

                        <>

                            <button
                                type="button"
                                className="save-report-changes-bttn"
                                onClick={requestSave}
                                disabled={
                                    loading ||
                                    loadingPhotos ||
                                    Boolean(photosError) ||
                                    locationLoading ||
                                    !hasUnsavedChanges
                                }
                            >
                                {loading
                                    ? "Saving..."
                                    : "Save Changes"}
                            </button>

                            <button
                                type="button"
                                className="discard-report-changes-bttn"
                                onClick={requestClose}
                                disabled={loading}
                            >
                                {hasUnsavedChanges
                                    ? "Discard Changes"
                                    : "Close"}
                            </button>

                        </>

                    ) : (

                        <button
                            type="button"
                            className="discard-report-changes-bttn"
                            onClick={requestClose}
                            disabled={loading}
                        >
                            Close
                        </button>

                    )}

                </div>

                {/* =========================================
                   SAVE CONFIRMATION
                   ========================================= */}

                <SaveChangesModal
                    isOpen={showSaveConfirmation}
                    loading={loading}
                    onCancel={() => {

                        if (!saveLock.current) {

                            setShowSaveConfirmation(false);

                        }

                    }}
                    onConfirm={handleSave}
                />

                {/* =========================================
                   DISCARD CONFIRMATION
                   ========================================= */}

                <DiscardChangesModal
                    isOpen={showDiscardChangesConfirmation}
                    loading={loading}
                    onCancel={() => {

                        if (!saveLock.current) {

                            setShowDiscardChangesConfirmation(false);

                        }

                    }}
                    onConfirm={handleDiscard}
                />

                {/* =========================================
                   MAP MODAL
                   ========================================= */}

                <MapModal
                    isOpen={showMapModal}
                    onClose={() => setShowMapModal(false)}
                    latitude={selectedCoordinates.latitude}
                    longitude={selectedCoordinates.longitude}
                    onSave={handleMapSave}
                    readOnly={!isEditable}
                />

            </div>

        </div>

    );

}