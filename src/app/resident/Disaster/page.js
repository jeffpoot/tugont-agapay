"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReportPhoto from "@/components/reports/ReportPhoto/page";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";

import DiscardCreationModal from "@/components/modals/Resident/discardCreation/page";
import ReportSubmittedModal from "@/components/modals/Resident/submitCreation/page";

import ReportPriority from "@/components/reports/ReportPriority/page";

import {
    getReportCategories,
    getReportPriority
} from "@/lib/reports/priorityManager";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faLocationDot,
    faCircleCheck,
    faLock
} from "@fortawesome/free-solid-svg-icons";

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

function validCoordinates(value) {
    return (
        value?.latitude != null &&
        value?.longitude != null &&
        Number.isFinite(Number(value.latitude)) &&
        Number.isFinite(Number(value.longitude)) &&
        Math.abs(Number(value.latitude)) <= 90 &&
        Math.abs(Number(value.longitude)) <= 180
    );
}

// Resolve coordinates from the visible preview, or retry the same geocoder.
async function resolveSubmissionCoordinates(address, coordinates) {
    if (validCoordinates(coordinates)) {
        return { latitude: Number(coordinates.latitude), longitude: Number(coordinates.longitude) };
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
        const response = await fetch(`/api/geocode?q=${encodeURIComponent(address.trim())}`, {
            signal: controller.signal,
            cache: "no-store"
        });
        if (!response.ok) return { ...emptyCoordinates };
        const data = await response.json();
        const match = Array.isArray(data.results) ? data.results.find(validCoordinates) : null;
        return match ? { latitude: Number(match.latitude), longitude: Number(match.longitude) } : { ...emptyCoordinates };
    } catch (error) {
        console.warn("Submission geocoding unavailable:", error);
        return { ...emptyCoordinates };
    } finally {
        clearTimeout(timeout);
    }
}

async function readVerificationStatus(supabase, userId) {
    const { data, error } = await supabase
        .from("resident_verifications")
        .select("status")
        .eq("resident_id", userId)
        .maybeSingle();
    if (error) throw error;
    return data?.status || "missing";
}

function VerificationNotice({ status, onRetry }) {
    const messages = {
        loading: ["Checking Barangay ID", "Please wait while your verification status is checked."],
        missing: ["Barangay ID Required", "You can browse your account, but you must submit a Barangay ID and have it verified before filing reports."],
        pending: ["Barangay ID Verification Pending", "Your ID is awaiting review by a barangay official. You can browse your account, but report submission is locked."],
        rejected: ["Barangay ID Not Verified", "Your ID was not accepted. Contact your barangay office for assistance with verification."],
        error: ["Unable to Check Verification", "Report creation is locked until your verification status can be confirmed."]
    };
    const [heading, message] = messages[status] || messages.error;
    return (
        <section className="resident-verification-notice" role="status" data-status={status}>
            <FontAwesomeIcon icon={faLock} aria-hidden="true" />
            <div><h2>{heading}</h2><p>{message}</p></div>
            {status !== "loading" && <button type="button" onClick={onRetry}>Check Status</button>}
        </section>
    );
}

export default function CreateDisaster() {

    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();

    const locationRequestRef = useRef(0);
    const imagesRef = useRef([]);
    const submittingRef = useRef(false);

    /* ========================================================
       FORM STATES
       ======================================================== */

    const [fullName, setFullName] = useState("");
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [incidentDateTime, setIncidentDateTime] = useState("");
    const [description, setDescription] = useState("");
    const [consentGiven, setConsentGiven] = useState(false);

    const [images, setImages] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [submissionBlocked, setSubmissionBlocked] = useState(false);

    /* ========================================================
       MODAL STATES
       ======================================================== */

    const [showDiscardConfirmation, setShowDiscardConfirmation] =
        useState(false);

    const [showSubmittedModal, setShowSubmittedModal] =
        useState(false);

    const [showMapModal, setShowMapModal] =
        useState(false);

    const [verificationStatus, setVerificationStatus] = useState("loading");
    const [verificationRetry, setVerificationRetry] = useState(0);

    useEffect(() => {
        let cancelled = false;
        let requestId = 0;
        async function checkVerification() {
            const id = ++requestId;
            try {
                const { data: { user }, error } = await supabase.auth.getUser();
                if (error || !user) throw error || new Error("Please log in.");
                const status = await readVerificationStatus(supabase, user.id);
                if (!cancelled && id === requestId) setVerificationStatus(status);
            } catch (error) {
                console.error("Verification status check failed:", error);
                if (!cancelled && id === requestId) setVerificationStatus("error");
            }
        }
        checkVerification();
        return () => {
            cancelled = true;
        };
    }, [supabase, verificationRetry]);

    const canCreateReports = verificationStatus === "verified";

    // Keep the intended destination until the resident confirms discard.
    const leaveAllowedRef = useRef(false);
    const pendingDestinationRef = useRef("/resident");
    const savedRef = useRef(false);

    function requestDiscard(destination = "/resident") {
        if (submittingRef.current) return;
        pendingDestinationRef.current = destination;
        setShowDiscardConfirmation(true);
    }

    function confirmDiscard() {
        if (submittingRef.current) return;
        leaveAllowedRef.current = true;
        setShowDiscardConfirmation(false);
        const destination = new URL(pendingDestinationRef.current, window.location.href);
        if (destination.origin === window.location.origin) {
            router.push(destination.pathname + destination.search + destination.hash);
        } else {
            window.location.assign(destination.href);
        }
    }

    useEffect(() => {
        if (!canCreateReports) return;
        const currentUrl = window.location.href;
        const originalState = window.history.state;
        // A same-document entry catches ordinary browser Back before leaving.
        if (!originalState?.__residentDiscardGuard) {
            window.history.pushState({ ...originalState, __residentDiscardGuard: true }, "", currentUrl);
        }

        function guarded() {
            return !leaveAllowedRef.current && !savedRef.current;
        }

        function beforeUnload(event) {
            if (!guarded()) return;
            event.preventDefault();
            event.returnValue = "";
        }

        function onLinkClick(event) {
            if (!guarded() || event.defaultPrevented || event.button !== 0 ||
                event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
            if (!anchor || anchor.hasAttribute("download") ||
                (anchor.target && anchor.target !== "_self")) return;
            const target = new URL(anchor.href, window.location.href);
            if (!/^https?:$/.test(target.protocol)) return;
            if (target.origin === window.location.origin &&
                target.pathname === window.location.pathname &&
                target.search === window.location.search) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            requestDiscard(target.href);
        }

        function onPopState(event) {
            if (!guarded()) return;
            // Restore the creation URL before Next.js processes the traversal.
            event.stopImmediatePropagation();
            const destination = window.location.href;
            window.history.pushState({ ...originalState, __residentDiscardGuard: true }, "", currentUrl);
            requestDiscard(destination === currentUrl ? "/resident" : destination);
        }

        window.addEventListener("beforeunload", beforeUnload);
        document.addEventListener("click", onLinkClick, true);
        window.addEventListener("popstate", onPopState, true);
        return () => {
            window.removeEventListener("beforeunload", beforeUnload);
            document.removeEventListener("click", onLinkClick, true);
            window.removeEventListener("popstate", onPopState, true);
        };
    }, [canCreateReports]);

    /* ========================================================
       LOCATION STATES
       ======================================================== */

    const [selectedCoordinates, setSelectedCoordinates] =
        useState({ ...emptyCoordinates });

    const [mapCoordinates, setMapCoordinates] =
        useState({ ...emptyCoordinates });

    const [locationLoading, setLocationLoading] =
        useState(false);

    const [locatingCurrentLocation, setLocatingCurrentLocation] =
        useState(false);

    const [locationSuggestions, setLocationSuggestions] =
        useState([]);

    const [searchingLocation, setSearchingLocation] =
        useState(false);

    const [locationSearchError, setLocationSearchError] =
        useState("");

    const [locationSearchQuery, setLocationSearchQuery] =
        useState("");

    const [locationConfirmed, setLocationConfirmed] =
        useState(false);

    /* ========================================================
       CATEGORY AND PRIORITY
       ======================================================== */

    const disasterCategories =
        getReportCategories("disaster_report");

    const automaticPriority =
        getReportPriority(category);

    const hasCoordinates =
        validCoordinates(selectedCoordinates);

    const formBusy =
        !canCreateReports ||
        loading ||
        locationLoading ||
        locatingCurrentLocation ||
        showMapModal ||
        showDiscardConfirmation ||
        showSubmittedModal;

    /* ========================================================
       FETCH AUTHENTICATED RESIDENT
       ======================================================== */

    useEffect(() => {

        let cancelled = false;

        async function getUserName() {

            try {

                const {
                    data: { user },
                    error
                } = await supabase.auth.getUser();

                if (error || !user) {

                    if (!cancelled) {
                        setFullName("Resident");
                    }

                    return;
                }

                const { data: profile } = await supabase
                    .from("profiles")
                    .select("first_name, last_name")
                    .eq("id", user.id)
                    .maybeSingle();

                const profileName = [
                    profile?.first_name,
                    profile?.last_name
                ].filter(Boolean).join(" ").trim();

                if (!cancelled) {

                    setFullName(
                        profileName ||
                        user.user_metadata?.full_name ||
                        "Resident"
                    );

                }

            } catch (error) {

                console.error("Resident profile error:", error);

                if (!cancelled) {
                    setFullName("Resident");
                }

            }

        }

        getUserName();

        return () => {
            cancelled = true;
        };

    }, [supabase]);

    /* ========================================================
       AUTOMATIC ADDRESS SEARCH
       ======================================================== */

    useEffect(() => {

        const query = locationSearchQuery.trim();
        const requestId = ++locationRequestRef.current;

        const controller = new AbortController();

        if (query.length < 4) {
            setSearchingLocation(false);
            return;
        }

        setSearchingLocation(true);

        const timer = setTimeout(async () => {

            try {

                const response = await fetch(
                    `/api/geocode?q=${encodeURIComponent(query)}`,
                    {
                        signal: controller.signal
                    }
                );

                const data = await response.json();

                if (
                    controller.signal.aborted ||
                    requestId !== locationRequestRef.current
                ) {
                    return;
                }

                if (!response.ok) {
                    throw new Error(
                        data.error || "Unable to search for locations."
                    );
                }

                const results = (
                    Array.isArray(data.results)
                        ? data.results
                        : []
                ).filter(validCoordinates);

                setLocationSuggestions(results);

                if (!results.length) {

                    setLocationSearchError(
                        "No matching location found. You may submit the typed address or optionally select a location on the map."
                    );

                    return;
                }

                /* Automatically preview matching location */

                const bestMatch = results[0];

                const coordinates = {
                    latitude: Number(bestMatch.latitude),
                    longitude: Number(bestMatch.longitude)
                };

                setSelectedCoordinates(coordinates);
                setMapCoordinates(coordinates);

                setLocationConfirmed(false);

            } catch (error) {

                if (
                    controller.signal.aborted ||
                    requestId !== locationRequestRef.current
                ) {
                    return;
                }

                setLocationSuggestions([]);

                setLocationSearchError(
                    error.message || "Unable to search for locations."
                );

            } finally {

                if (
                    !controller.signal.aborted &&
                    requestId === locationRequestRef.current
                ) {
                    setSearchingLocation(false);
                }

            }

        }, 800);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };

    }, [locationSearchQuery]);

    /* ========================================================
       CLEAR LOCATION SEARCH
       ======================================================== */

    function clearLocationSearch() {

        locationRequestRef.current += 1;

        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);

    }

    /* ========================================================
       MANUAL LOCATION INPUT
       ======================================================== */

    function handleLocationChange(event) {

        const value = event.target.value;

        if (value === location) return;

        locationRequestRef.current += 1;

        setLocation(value);

        setLocationSuggestions([]);
        setLocationSearchError("");

        /* Clear outdated coordinates */

        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setLocationConfirmed(false);

        setSearchingLocation(value.trim().length >= 4);
        setLocationSearchQuery(value);

    }

    /* ========================================================
       SELECT ADDRESS SUGGESTION
       ======================================================== */

    function handleSelectLocationSuggestion(suggestion) {

        if (!validCoordinates(suggestion)) return;

        clearLocationSearch();

        const coordinates = {
            latitude: Number(suggestion.latitude),
            longitude: Number(suggestion.longitude)
        };

        setLocation(suggestion.location);

        setSelectedCoordinates(coordinates);
        setMapCoordinates(coordinates);

        setLocationConfirmed(true);

    }

    /* ========================================================
       OPEN MAP PICKER
       ======================================================== */

    function handleOpenMap() {

        if (formBusy) return;

        setMapCoordinates({
            ...selectedCoordinates
        });

        setShowMapModal(true);

    }

    /* ========================================================
       SAVE MAP LOCATION
       ======================================================== */

    async function handleMapSave(coordinates) {

        if (!validCoordinates(coordinates)) {

            setLocationSearchError(
                "Please select a valid disaster location."
            );

            return;
        }

        clearLocationSearch();

        const latitude = Number(coordinates.latitude);
        const longitude = Number(coordinates.longitude);

        const newCoordinates = {
            latitude,
            longitude
        };

        setSelectedCoordinates(newCoordinates);
        setMapCoordinates(newCoordinates);

        setLocationConfirmed(true);

        setShowMapModal(false);
        setLocationLoading(true);

        setLocation("");
        setError("");

        try {

            const response = await fetch(
                `/api/reverse-geocode?lat=${latitude}&lon=${longitude}`
            );

            const data = await response.json();

            if (
                !response.ok ||
                !data.location ||
                data.location === "Unknown location"
            ) {

                throw new Error(
                    data.error || "Unable to identify location."
                );

            }

            setLocation(data.location);

        } catch (error) {

            console.error("Reverse geocoding error:", error);

            // Preserve the confirmed map pin if address lookup fails.

            setLocation(
                `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
            );

            setLocationSearchError(
                "The map pin was saved, but its address could not be identified."
            );

        } finally {

            setLocationLoading(false);

        }

    }

    /* ========================================================
       USE CURRENT LOCATION
       ======================================================== */

    function handleUseCurrentLocation() {

        if (formBusy) return;

        if (!navigator.geolocation) {

            setLocationSearchError(
                "Your browser does not support location services."
            );

            return;
        }

        setLocatingCurrentLocation(true);
        setLocationSearchError("");

        navigator.geolocation.getCurrentPosition(

            position => {

                setMapCoordinates({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });

                setLocatingCurrentLocation(false);
                setShowMapModal(true);

            },

            error => {

                const messages = {
                    1: "Location permission was denied.",
                    2: "Your current location is unavailable.",
                    3: "Location request timed out. Please try again."
                };

                setLocationSearchError(
                    messages[error.code] ||
                    "Unable to retrieve your current location."
                );

                setLocatingCurrentLocation(false);

            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }

        );

    }

    /* ========================================================
       IMAGE CLEANUP
       ======================================================== */

    useEffect(() => {

        return () => {

            imagesRef.current.forEach(image => {
                URL.revokeObjectURL(image.previewUrl);
            });

        };

    }, []);

    /* ========================================================
       HANDLE IMAGE SELECTION
       ======================================================== */

    function handleImageChange(event) {

        if (submittingRef.current) return;

        const selectedFiles = Array.from(
            event.target.files || []
        );

        setError("");

        if (
            imagesRef.current.length + selectedFiles.length >
            MAX_IMAGES
        ) {

            setError(
                `You can only upload a maximum of ${MAX_IMAGES} images.`
            );

            event.target.value = "";

            return;
        }

        const validImages = [];

        for (const file of selectedFiles) {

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

            validImages.push({
                id: crypto.randomUUID(),
                file,
                previewUrl: URL.createObjectURL(file)
            });

        }

        const updatedImages = [
            ...imagesRef.current,
            ...validImages
        ];

        imagesRef.current = updatedImages;
        setImages(updatedImages);

        event.target.value = "";

    }

    /* ========================================================
       REMOVE IMAGE
       ======================================================== */

    function removeImage(imageId) {

        if (submittingRef.current) return;

        const image = imagesRef.current.find(
            item => item.id === imageId
        );

        if (image) {
            URL.revokeObjectURL(image.previewUrl);
        }

        const updatedImages = imagesRef.current.filter(
            item => item.id !== imageId
        );

        imagesRef.current = updatedImages;
        setImages(updatedImages);

    }

    /* ========================================================
       RESET FORM
       ======================================================== */

    function resetForm() {

        clearLocationSearch();

        setTitle("");
        setCategory("");
        setLocation("");
        setIncidentDateTime("");
        setDescription("");
        setConsentGiven(false);

        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setLocationConfirmed(false);
        setShowMapModal(false);

        imagesRef.current.forEach(image => {
            URL.revokeObjectURL(image.previewUrl);
        });

        imagesRef.current = [];
        setImages([]);

    }

    /* ========================================================
       SUBMIT DISASTER REPORT
       ======================================================== */

    async function handleSubmit(event) {

        event.preventDefault();

        if (
            formBusy ||
            submittingRef.current ||
            submissionBlocked
        ) {
            return;
        }

        setError("");
        setSuccess("");

        /* Validate required information */

        if (
            !title.trim() ||
            !category ||
            !location.trim() ||
            !incidentDateTime ||
            !description.trim()
        ) {

            setError(
                "Please complete all required fields."
            );

            return;
        }

        /* Validate title */

        if (title.trim().length > 200) {

            setError(
                "Title cannot exceed 200 characters."
            );

            return;
        }

        /* Validate disaster category */

        if (
            !disasterCategories.includes(category) ||
            !automaticPriority
        ) {

            setError(
                "Please select a valid disaster category."
            );

            return;
        }

        /* Validate description */

        if (description.trim().length < 10) {

            setError(
                "Description must contain at least 10 characters."
            );

            return;
        }

        /* Validate consent */

        if (!consentGiven) {

            setError(
                "Please agree to the consent statement before submitting."
            );

            return;
        }

        /* Validate incident date */

        const incidentDate = new Date(incidentDateTime);

        if (Number.isNaN(incidentDate.getTime())) {

            setError(
                "Please enter a valid incident date and time."
            );

            return;
        }

        if (incidentDate.getTime() > Date.now()) {

            setError(
                "The incident date cannot be in the future."
            );

            return;
        }

        submittingRef.current = true;
        setLoading(true);

        let reportId = null;
        let reportCreated = false;
        let insertionAttempted = false;
        let attachmentsSaved = false;

        const uploadedPaths = [];

        try {

            /* ================================================
               STEP 1 - GET AUTHENTICATED RESIDENT
               ================================================ */

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;

            if (!user) {

                throw new Error(
                    "Please log in before submitting a disaster report."
                );

            }

            /* ================================================
               STEP 2 - INSERT DISASTER REPORT
               ================================================ */

            // Recheck immediately before insertion; the database RLS is the final authority.
            const latestVerification = await readVerificationStatus(supabase, user.id);
            if (latestVerification !== "verified") {
                throw new Error("Your Barangay ID is not verified. Report submission is unavailable. Your draft has been kept.");
            }

            const submissionCoordinates = await resolveSubmissionCoordinates(location, selectedCoordinates);
            console.debug("Report coordinates before insertion:", submissionCoordinates);

            reportId = crypto.randomUUID();
            insertionAttempted = true;

            const {
                data: report,
                error: insertError
            } = await supabase
                .from("reports")
                .insert({

                    id: reportId,

                    resident_id: user.id,

                    submitted_by: user.id,

                    submission_source: "online",

                    report_type: "disaster_report",

                    title: title.trim(),

                    category,

                    description: description.trim(),

                    location: location.trim(),

                    latitude: submissionCoordinates.latitude,

                    longitude: submissionCoordinates.longitude,

                    incident_datetime:
                        incidentDate.toISOString(),

                    priority: automaticPriority,

                    status: "pending",

                    consent_given: true

                })
                .select("id, latitude, longitude")
                .single();

            if (insertError) {

                if (
                    typeof insertError.code === "string" &&
                    /^(22|23|42)/.test(insertError.code)
                ) {
                    insertionAttempted = false;
                }

                throw insertError;
            }

            console.debug("Report coordinates returned by Supabase:", { latitude: report.latitude, longitude: report.longitude });
            reportCreated = true;

            /* ================================================
               STEP 3 - UPLOAD SUPPORTING IMAGES
               ================================================ */

            if (imagesRef.current.length > 0) {

                const attachmentRecords = [];

                for (const image of imagesRef.current) {

                    const file = image.file;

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

                /* ============================================
                   STEP 4 - SAVE ATTACHMENT RECORDS
                   ============================================ */

                const {
                    error: attachmentError
                } = await supabase
                    .from("report_attachments")
                    .insert(attachmentRecords);

                if (attachmentError) {
                    throw attachmentError;
                }

                attachmentsSaved = true;

            }

            /* ================================================
               STEP 5 - SUCCESSFUL SUBMISSION
               ================================================ */

            savedRef.current = true;
            resetForm();
            setShowSubmittedModal(true);

        } catch (err) {

            console.error(
                "Disaster report submission error:",
                err
            );

            let insertionUncertain = false;

            /* Verify whether the report was already created */

            if (!reportCreated && insertionAttempted) {

                try {

                    const {
                        data: existingReport,
                        error: verificationError
                    } = await supabase
                        .from("reports")
                        .select("id")
                        .eq("id", reportId)
                        .maybeSingle();

                    if (!verificationError && existingReport) {

                        reportCreated = true;

                    } else {

                        insertionUncertain = true;

                    }

                } catch {

                    insertionUncertain = true;

                }

            }

            /* Remove uploaded images without attachment records */

            if (
                uploadedPaths.length > 0 &&
                !attachmentsSaved
            ) {

                try {

                    const {
                        data: savedAttachments,
                        error: verificationError
                    } = await supabase
                        .from("report_attachments")
                        .select("file_url")
                        .eq("report_id", reportId)
                        .in("file_url", uploadedPaths);

                    if (!verificationError) {

                        const linkedPaths = new Set(
                            (savedAttachments || []).map(
                                item => item.file_url
                            )
                        );

                        const unlinkedPaths = uploadedPaths.filter(
                            path => !linkedPaths.has(path)
                        );

                        if (unlinkedPaths.length > 0) {

                            const {
                                error: cleanupError
                            } = await supabase.storage
                                .from("report-attachments")
                                .remove(unlinkedPaths);

                            if (cleanupError) {

                                console.error(
                                    "Attachment cleanup error:",
                                    cleanupError
                                );

                            }

                        }

                    }

                } catch (cleanupError) {

                    console.error(
                        "Attachment cleanup error:",
                        cleanupError
                    );

                }

            }

            /* Prevent duplicate report submission */

            if (reportCreated) {

                savedRef.current = true;
                resetForm();
                setSubmissionBlocked(true);

                setSuccess(
                    "Your disaster report was submitted successfully."
                );

                setError(
                    "Some supporting images could not be saved or confirmed. Please check your report history instead of submitting again."
                );

            } else if (insertionUncertain) {

                setSubmissionBlocked(true);

                setError(
                    "Your submission could not be verified. Please check your report history before submitting again."
                );

            } else {

                setError(
                    err?.message ||
                    "Failed to submit your disaster report. Please try again."
                );

            }

        } finally {

            submittingRef.current = false;
            setLoading(false);

        }

    }

    /* ========================================================
       PAGE INTERFACE
       ======================================================== */
    if (!canCreateReports) {
        return (
            <main className="resident-verification-gate">
                <VerificationNotice status={verificationStatus} onRetry={() => setVerificationRetry(value => value + 1)} />
                <button type="button" className="resident-verification-home" onClick={() => router.replace("/resident")}>Return to Home</button>
            </main>
        );
    }


    return (

        <main>

            <div className="LeftSidePanel-container">

                {/* ============================================
                    HEADER
                    ============================================ */}

                <form onSubmit={handleSubmit} className="resident-creation-form">
                    <div className="resident-creation-left">
                    <div className="Disaster-header">

                    <button
                        type="button"
                        className="Disaster-back-bttn"
                        onClick={() => requestDiscard("/resident")}
                        disabled={formBusy}
                    >

                        Back

                    </button>

                    <h1>Disaster Details</h1>

                    <p>

                        Tell us about the disaster you'd like
                        to report, {fullName}

                    </p>

                </div>


                    {/* ========================================
                        TITLE
                        ======================================== */}

                    <div className="Disaster-title-container">

                        <label htmlFor="Disaster-title">

                            Title

                        </label>

                        <input
                            id="Disaster-title"
                            type="text"
                            placeholder="What is your report all about?"
                            value={title}
                            onChange={event =>
                                setTitle(event.target.value)
                            }
                            maxLength={200}
                            disabled={loading}
                            required
                        />

                    </div>

                    {/* ========================================
                        CATEGORY AND AUTOMATIC PRIORITY
                        ======================================== */}

                    <div className="Disaster-category-container">

                        <label htmlFor="Disaster-category">

                            Category

                        </label>

                        <select
                            id="Disaster-category"
                            className="Disaster-category-dropdown"
                            value={category}
                            onChange={event =>
                                setCategory(event.target.value)
                            }
                            disabled={loading}
                            required
                        >

                            <option value="" disabled>

                                Select disaster category

                            </option>

                            {disasterCategories.map(item => (

                                <option
                                    key={item}
                                    value={item}
                                >

                                    {item}

                                </option>

                            ))}

                        </select>

                        {/* Automatic Priority Indicator */}

                        {category && (

                            <div className="resident-automatic-priority">

                                <span>Priority:</span>

                                <ReportPriority
                                    category={category}
                                />

                            </div>

                        )}

                    </div>

                    {/* ========================================
                        AUTOMATIC LOCATION SEARCH
                        ======================================== */}

                    <div className="Disaster-location-container resident-location-search">

                        <p className="resident-location-note">

                            <strong>Note:</strong> Type the disaster
                            address or select a location on the map.

                        </p>

                        <label htmlFor="Disaster-location">

                            Location

                        </label>

                        <div className="resident-location-input-wrapper">

                            <input
                                id="Disaster-location"
                                type="text"
                                placeholder={
                                    locationLoading
                                        ? "Identifying location..."
                                        : "Street, barangay, city, or landmark"
                                }
                                value={location}
                                onChange={handleLocationChange}
                                autoComplete="off"
                                disabled={
                                    loading ||
                                    locationLoading ||
                                    locatingCurrentLocation ||
                                    showMapModal
                                }
                                required
                            />

                            {/* Loading Spinner */}

                            {searchingLocation && (

                                <span
                                    className="resident-location-spinner"
                                    aria-hidden="true"
                                />

                            )}

                            {/* Confirmed Location Icon */}

                            {locationConfirmed &&
                                !searchingLocation &&
                                !locationLoading && (

                                <FontAwesomeIcon
                                    icon={faCircleCheck}
                                    className="resident-location-confirmed-icon"
                                />

                            )}

                        </div>

                        {/* ====================================
                            LOCATION SUGGESTIONS
                            ==================================== */}

                        {locationSuggestions.length > 0 && (

                            <div className="resident-location-suggestions">

                                {locationSuggestions.map(
                                    (suggestion, index) => (

                                        <button
                                            key={suggestion.id || index}
                                            type="button"
                                            className="resident-location-suggestion"
                                            onClick={() =>
                                                handleSelectLocationSuggestion(
                                                    suggestion
                                                )
                                            }
                                            disabled={
                                                loading ||
                                                showMapModal ||
                                                locatingCurrentLocation
                                            }
                                        >

                                            <FontAwesomeIcon
                                                icon={faLocationDot}
                                            />

                                            <span>

                                                {suggestion.location}

                                            </span>

                                        </button>

                                    )
                                )}

                                <small className="resident-geocoder-credit">

                                    Search powered by Geoapify

                                </small>

                            </div>

                        )}

                        {/* Location Feedback */}

                        <div
                            className="resident-location-feedback"
                            aria-live="polite"
                        >

                            {searchingLocation ? (

                                <small>

                                    Searching for matching locations...

                                </small>

                            ) : locationLoading ? (

                                <small>

                                    Identifying selected location...

                                </small>

                            ) : locationSearchError ? (

                                <small className="resident-location-error">

                                    {locationSearchError} {location.trim() && "You can still submit the typed address."}

                                </small>

                            ) : locationConfirmed ? (

                                <small className="resident-location-confirmed">

                                    <FontAwesomeIcon
                                        icon={faCircleCheck}
                                    />

                                    Location confirmed.

                                </small>

                            ) : location.trim() ? (

                                <small>

                                    You may submit the typed address. The matching map preview will be saved automatically when available. Selecting a suggestion or map pin is optional.

                                </small>

                            ) : (

                                <small>

                                    Enter an address. Suggestions and map pins are optional.

                                </small>

                            )}

                        </div>

                    </div>

                    {/* ========================================
                        TIME AND DATE
                        ======================================== */}

                    <div className="Disaster-time&date-container">

                        <label htmlFor="Disaster-time&date">

                            Time &amp; Date

                        </label>

                        <input
                            id="Disaster-time&date"
                            type="datetime-local"
                            value={incidentDateTime}
                            onChange={event =>
                                setIncidentDateTime(
                                    event.target.value
                                )
                            }
                            disabled={loading}
                            required
                        />

                    </div>

                    {/* ========================================
                        DESCRIPTION
                        ======================================== */}

                    <div className="Disaster-Description-Container">

                        <label htmlFor="Disaster-Description">

                            Description

                        </label>

                        <textarea
                            id="Disaster-Description"
                            placeholder="Provide a detailed description of the disaster. Include what happened, when it occurred, and how it affects the community."
                            value={description}
                            onChange={event =>
                                setDescription(event.target.value)
                            }
                            minLength={10}
                            disabled={loading}
                            required
                        />

                        <p>

                            Minimum of 10 characters. Please provide
                            specific details to help us understand
                            and respond to the disaster report.

                        </p>

                    </div>

                    {/* ========================================
                        IMAGE UPLOAD
                        ======================================== */}

                    </div>
                    <div className="resident-creation-right">
                    <div className="Disaster-image-container">

                        <div className="resident-upload-box">
                        <div className="resident-upload-target">
                        <label htmlFor="Disaster-images">

                            Attach Images (Optional)

                        </label>

                        <input
                            id="Disaster-images"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleImageChange}
                            disabled={
                                images.length >= MAX_IMAGES ||
                                loading
                            }
                        />
                        </div>


                        

                        {/* Selected Images */}

                        {images.length > 0 && (

                            <div className="Disaster-selected-images">

                                <div className="Disaster-selected-images-header">

                                    <h3>Selected Photos</h3>

                                    <span>

                                        {images.length}/{MAX_IMAGES} images

                                    </span>

                                </div>

                                <div className="Disaster-image-carousel">

                                    {images.map(image => (

                                        <div
                                            className="Disaster-image-preview"
                                            key={image.id}
                                        >

                                            <ReportPhoto src={image.previewUrl} alt={image.file.name}
                                                gallery={images.map(item => ({ src: item.previewUrl, alt: item.file.name }))} />

                                            <button
                                                type="button"
                                                className="Disaster-remove-image"
                                                onClick={() =>
                                                    removeImage(image.id)
                                                }
                                                disabled={loading}
                                                aria-label={`Remove ${image.file.name}`}
                                            >

                                                ×

                                            </button>

                                            <p title={image.file.name}>

                                                {image.file.name}

                                            </p>

                                        </div>

                                    ))}

                                </div>

                            </div>

                        )}

                    </div>
                        <p>

                            JPG, PNG, or WebP. Maximum of
                            5 images, 5 MB each.

                        </p>
                    </div>

                    {/* ========================================
                        MAP PREVIEW
                        ======================================== */}

                    <div className="Disaster-map-container">

                        <button
                            type="button"
                            className="Disaster-map-preview"
                            onClick={handleOpenMap}
                            disabled={formBusy}
                        >

                            <MapPreviewWrapper
                                latitude={
                                    selectedCoordinates.latitude
                                }
                                longitude={
                                    selectedCoordinates.longitude
                                }
                            />

                            <div className="Disaster-map-overlay">

                                <span>

                                    {hasCoordinates
                                        ? "Change Pinned Location"
                                        : "Select Location on Map"}

                                </span>

                            </div>

                        </button>

                        {/* Selected Coordinates */}

                        {hasCoordinates && (

                            <p className="Disaster-map-selected">

                                <span>

                                    {locationConfirmed
                                        ? "Location pinned"
                                        : "Approximate location (saved on submission)"}

                                </span>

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

                        )}

                    </div>

                    {/* ========================================
                        USE CURRENT LOCATION
                        ======================================== */}

                    <div className="Disaster-current-location-container resident-current-location-container">

                        <button
                            type="button"
                            onClick={handleUseCurrentLocation}
                            disabled={formBusy}
                        >

                            {locatingCurrentLocation
                                ? "Locating..."
                                : "Use My Current Location"}

                        </button>

                    </div>

                    {/* ========================================
                        CONSENT DECLARATION
                        ======================================== */}

                    <div className="Disaster-consent-container">

                        <h3>Consent Declaration</h3>

                        <p>

                            I agree that the information I provide
                            may be collected and processed for the
                            purpose of evaluating and resolving my
                            disaster report, in accordance with
                            applicable data privacy laws.

                        </p>

                        <label htmlFor="Disaster-consent">

                            <input
                                id="Disaster-consent"
                                type="checkbox"
                                checked={consentGiven}
                                onChange={event =>
                                    setConsentGiven(
                                        event.target.checked
                                    )
                                }
                                disabled={loading}
                                required
                            />

                            I agree and consent to the processing
                            of my information.

                        </label>

                    </div>

                    {/* ========================================
                        ERROR MESSAGE
                        ======================================== */}

                    {error && (

                        <p
                            className="error-message"
                            role="alert"
                        >

                            {error}

                        </p>

                    )}

                    {/* ========================================
                        SUCCESS MESSAGE
                        ======================================== */}

                    {success && (

                        <p
                            className="success-message"
                            role="status"
                        >

                            {success}

                        </p>

                    )}

                    {/* ========================================
                        SUBMIT BUTTON
                        ======================================== */}

                    <button
                        type="submit"
                        className="Disaster-submit-bttn"
                        disabled={
                            formBusy ||
                            submissionBlocked
                        }
                    >

                        {loading
                            ? "Submitting..."
                            : "Submit Disaster Report"}

                    </button>

                    {submissionBlocked && (

                        <button
                            type="button"
                            className="resident-return-home"
                            onClick={() => savedRef.current ? router.push("/resident") : requestDiscard("/resident")}
                        >

                            Return to Home

                        </button>

                    )}

                </div>
                </form>

            </div>

            {/* ================================================
                REPORT SUBMITTED MODAL
                ================================================ */}

            <ReportSubmittedModal
                isOpen={showSubmittedModal}
                onClose={() =>
                    router.push("/resident")
                }
            />

            {/* ================================================
                DISCARD CONFIRMATION MODAL
                ================================================ */}

            <DiscardCreationModal
                isOpen={showDiscardConfirmation}
                onCancel={() =>
                    setShowDiscardConfirmation(false)
                }
                onConfirm={confirmDiscard}
            />

            {/* ================================================
                MAP MODAL
                ================================================ */}

            <MapModal
                isOpen={showMapModal}
                onClose={() =>
                    setShowMapModal(false)
                }
                latitude={mapCoordinates.latitude}
                longitude={mapCoordinates.longitude}
                onSave={handleMapSave}
                readOnly={false}
            />

        </main>

    );

}