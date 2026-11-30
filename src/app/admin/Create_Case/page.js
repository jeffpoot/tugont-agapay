"use client";

import "@/app/style/admin.css";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import CreateCaseMessageModal from "@/components/modals/CreateCase_MessageModal/page";
import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";

import ReportPhoto from "@/components/reports/ReportPhoto/page";
import ReportPriority from "@/components/reports/ReportPriority/page";

import {
    getReportCategories,
    getReportPriority
} from "@/lib/reports/priorityManager";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCloudArrowUp,
    faUser,
    faPhone,
    faLocationDot,
    faBriefcase,
    faMapMarkedAlt,
    faCircleExclamation,
    faXmark
} from "@fortawesome/free-solid-svg-icons";

/* ============================================================
   CONFIGURATION
   ============================================================ */

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedImageTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
];

const initialForm = {
    reportType: "community_complaint",
    category: "",
    title: "",
    description: "",
    location: "",
    incidentDateTime: "",
    residentName: "",
    contactNumber: "",
    residentAddress: "",
    consentGiven: false
};

const emptyCoordinates = {
    latitude: null,
    longitude: null
};

/* ============================================================
   REUSABLE SECTION TITLE
   ============================================================ */

function SectionTitle({ number, title, description }) {
    return (
        <div className="create-case-section-title">
            <span>{number}</span>

            <div>
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
        </div>
    );
}

/* ============================================================
   REUSABLE INPUT FIELD
   ============================================================ */

function InputField({
    label,
    name,
    value,
    onChange,
    icon,
    type = "text",
    placeholder,
    required = false,
    readOnly = false,
    disabled = false,
    maxLength
}) {
    const input = (
        <input
            id={name}
            name={name}
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            readOnly={readOnly}
            disabled={disabled}
            maxLength={maxLength}
        />
    );

    return (
        <div className="create-case-field">
            <label htmlFor={name}>{label}</label>

            {icon ? (
                <div className="create-case-input-icon">
                    <FontAwesomeIcon icon={icon} />
                    {input}
                </div>
            ) : input}
        </div>
    );
}

/* ============================================================
   CREATE CASE PAGE
   ============================================================ */

/* Resident address autocomplete: independent of incident coordinates. */
function ResidentAddressField({ value, onChange, disabled }) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [message, setMessage] = useState("");
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);
    const requestRef = useRef(0);

    useEffect(() => {
        const id = ++requestRef.current;
        const controller = new AbortController();
        if (!open || disabled || query.trim().length < 4) {
            setSearching(false);
            setResults([]);
            return;
        }
        setSearching(true);
        const timer = setTimeout(async () => {
            try {
                const response = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`, {
                    signal: controller.signal
                });
                const data = await response.json();
                if (controller.signal.aborted || id !== requestRef.current) return;
                if (!response.ok) throw new Error(data.error || "Address search unavailable.");
                const matches = Array.isArray(data.results) ? data.results.filter(item => typeof item.location === "string" && item.location.trim()).slice(0, 5) : [];
                setResults(matches);
                setMessage(matches.length ? "" : "No matching address. You can enter it manually.");
            } catch (error) {
                if (controller.signal.aborted || id !== requestRef.current) return;
                setResults([]);
                setMessage("Address search unavailable. You can enter it manually.");
            } finally {
                if (!controller.signal.aborted && id === requestRef.current) setSearching(false);
            }
        }, 800);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [query, open, disabled]);

    useEffect(() => {
        function outside(event) {
            if (!wrapperRef.current?.contains(event.target)) setOpen(false);
        }
        document.addEventListener("pointerdown", outside);
        return () => document.removeEventListener("pointerdown", outside);
    }, []);

    function selectAddress(address) {
        requestRef.current++;
        onChange(address);
        setQuery("");
        setResults([]);
        setMessage("");
        setOpen(false);
    }

    return (
        <div className="create-case-field create-case-resident-address" ref={wrapperRef}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
            onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); setOpen(false); } }}>
            <label htmlFor="residentAddress">Address</label>
            <div className="create-case-input-icon">
                <FontAwesomeIcon icon={faLocationDot} />
                <input id="residentAddress" name="residentAddress" type="text"
                    value={value} required disabled={disabled} autoComplete="off"
                    placeholder="Enter resident's address..."
                    onFocus={() => { setQuery(value); setOpen(true); }}
                    onChange={event => {
                        requestRef.current++;
                        onChange(event.target.value);
                        setResults([]);
                        setMessage("");
                        setQuery(event.target.value);
                        setOpen(true);
                    }} />
                {open && !disabled && (searching || results.length > 0 || (message && query.trim().length >= 4)) && (
                    <div className="create-case-resident-address-suggestions">
                        {searching ? <p role="status">Searching for addresses...</p> : (
                            <>
                                {results.map((item, index) => (
                                    <button key={`${item.id || item.location}-${index}`} type="button"
                                        onClick={() => selectAddress(item.location)}>
                                        <FontAwesomeIcon icon={faLocationDot} />
                                        <span>{item.location}</span>
                                    </button>
                                ))}
                                {message && <p role="status">{message}</p>}
                                {results.length > 0 && <small>Search powered by Geoapify</small>}
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function CreateCase() {

    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();

    const fileInputRef = useRef(null);
    const imagesRef = useRef([]);
    const submittingRef = useRef(false);

    /* ========================================================
       STATES
       ======================================================== */

    const [form, setForm] = useState({ ...initialForm });
    const [addressResetKey, setAddressResetKey] = useState(0);

    const [official, setOfficial] = useState(null);
    const [loadingOfficial, setLoadingOfficial] = useState(true);

    const [images, setImages] = useState([]);

    const [selectedCoordinates, setSelectedCoordinates] =
        useState({ ...emptyCoordinates });

    const [mapCoordinates, setMapCoordinates] =
        useState({ ...emptyCoordinates });

    const [showMapModal, setShowMapModal] = useState(false);

    const [locationLoading, setLocationLoading] = useState(false);

    const [locationSuggestions, setLocationSuggestions] =
    useState([]);

    const [searchingLocation, setSearchingLocation] =
        useState(false);

    const [locationSearchError, setLocationSearchError] =
        useState("");

    const [locationSearchQuery, setLocationSearchQuery] =
        useState("");

    const locationRequestRef = useRef(0);

    const [locatingCurrentLocation, setLocatingCurrentLocation] =
        useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [caseWarning, setCaseWarning] = useState("");

    const [submissionUncertain, setSubmissionUncertain] =
        useState(false);

    /* ========================================================
       AUTOMATIC CATEGORY AND PRIORITY
       ======================================================== */

    const categories = getReportCategories(form.reportType);

    const automaticPriority = getReportPriority(form.category);

    const hasCoordinates =
        selectedCoordinates.latitude !== null &&
        selectedCoordinates.longitude !== null;

    const formBusy =
        loading ||
        loadingOfficial ||
        locationLoading ||
        locatingCurrentLocation ||
        showMapModal;

    /* ========================================================
       FETCH AUTHENTICATED OFFICIAL
       ======================================================== */

    useEffect(() => {
        let cancelled = false;

        async function loadOfficial() {
            setLoadingOfficial(true);

            try {
                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (authError) throw authError;

                if (!user) {
                    throw new Error("Please log in first.");
                }

                const {
                    data: profile,
                    error: profileError
                } = await supabase
                    .from("profiles")
                    .select("id, first_name, last_name, role")
                    .eq("id", user.id)
                    .single();

                if (profileError) throw profileError;

                if (profile.role !== "admin") {
                    throw new Error(
                        "Only barangay officials can create walk-in reports."
                    );
                }

                const fullName = [
                    profile.first_name,
                    profile.last_name
                ].filter(Boolean).join(" ").trim();

                if (!cancelled) {
                    setOfficial({
                        id: user.id,
                        fullName: fullName || "Barangay Official",
                        position: "Barangay Official",
                        role: profile.role
                    });
                }

            } catch (err) {
                console.error("Official profile error:", err);

                if (!cancelled) {
                    setOfficial(null);
                    setError(err.message);
                }

            } finally {
                if (!cancelled) {
                    setLoadingOfficial(false);
                }
            }
        }

        loadOfficial();

        return () => {
            cancelled = true;
        };
    }, [supabase]);

    /* ========================================================
       IMAGE PREVIEW CLEANUP
       ======================================================== */

    useEffect(() => {
        return () => {
            imagesRef.current.forEach(image => {
                URL.revokeObjectURL(image.previewUrl);
            });

            imagesRef.current = [];
        };
    }, []);

    /* ========================================================
    AUTOMATIC LOCATION SEARCH
    ======================================================== */

    useEffect(() => {
        const query = locationSearchQuery.trim();

        const requestId = ++locationRequestRef.current;

        const controller = new AbortController();

        if (query.length < 4) {
            setLocationSuggestions([]);
            setSearchingLocation(false);
            return;
        }

        setSearchingLocation(true);
        setLocationSearchError("");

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
                        data.error || "Unable to search location."
                    );
                }

                const results = data.results || [];

                setLocationSuggestions(results);

                if (!results.length) {
                    setLocationSearchError(
                        "No matching location found. You can submit the typed address without a map pin."
                    );

                    return;
                }

                /* Automatically update the map preview
                using the best matching result */

                const bestMatch = results[0];

                const coordinates = {
                    latitude: bestMatch.latitude,
                    longitude: bestMatch.longitude
                };

                // Search results are previews only, not confirmed coordinates.
                setMapCoordinates(coordinates);

            } catch (error) {
                if (
                    error.name === "AbortError" ||
                    requestId !== locationRequestRef.current
                ) {
                    return;
                }

                setLocationSuggestions([]);

                setLocationSearchError(
                    error.message || "Unable to search location."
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
       FORM INPUT HANDLING
       ======================================================== */

    function handleChange(event) {
        const {
            name,
            value,
            type,
            checked
        } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: type === "checkbox" ? checked : value
        }));
    }

    function handleReportTypeChange(event) {
        const reportType = event.target.value;

        setForm(previous => ({
            ...previous,
            reportType,
            category: ""
        }));
    }

    /* ========================================================
       SUPPORTING IMAGE UPLOAD
       ======================================================== */

    function addImages(selectedFiles) {
        if (submittingRef.current) return;

        const files = Array.from(selectedFiles || []);

        if (!files.length) return;

        setError("");
        setSuccess("");
        setCaseWarning("");

        if (imagesRef.current.length + files.length > MAX_IMAGES) {
            setError(
                `You can only upload a maximum of ${MAX_IMAGES} images.`
            );
            return;
        }

        const validImages = [];
        const validationErrors = [];

        for (const file of files) {

            if (!allowedImageTypes.includes(file.type)) {
                validationErrors.push(
                    `${file.name}: Only JPG, PNG, and WebP are allowed.`
                );
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                validationErrors.push(
                    `${file.name} exceeds the 5 MB limit.`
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

        if (validationErrors.length > 0) {
            setError(validationErrors.join(" "));
        }
    }

    function handleImageChange(event) {
        addImages(event.target.files);
        event.target.value = "";
    }

    function handleDrop(event) {
        event.preventDefault();
        addImages(event.dataTransfer.files);
    }

    function removeImage(imageId) {
        if (submittingRef.current) return;

        const imageToRemove = imagesRef.current.find(
            image => image.id === imageId
        );

        if (imageToRemove) {
            URL.revokeObjectURL(imageToRemove.previewUrl);
        }

        const updatedImages = imagesRef.current.filter(
            image => image.id !== imageId
        );

        imagesRef.current = updatedImages;
        setImages(updatedImages);
    }

    function clearImages() {
        imagesRef.current.forEach(image => {
            URL.revokeObjectURL(image.previewUrl);
        });

        imagesRef.current = [];
        setImages([]);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    /* ========================================================
    MANUAL LOCATION INPUT
    ======================================================== */

    function handleLocationChange(event) {
        const value = event.target.value;

        // Invalidate previous search results
        locationRequestRef.current += 1;

        setForm(previous => ({
            ...previous,
            location: value
        }));

        setLocationSuggestions([]);
        setLocationSearchError("");

        // Remove outdated coordinates
        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setSearchingLocation(value.trim().length >= 4);

        // Trigger automatic address search
        setLocationSearchQuery(value);
    }


    /* ========================================================
    SELECT LOCATION SUGGESTION
    ======================================================== */

    function handleSelectLocationSuggestion(suggestion) {
        locationRequestRef.current += 1;

        const coordinates = {
            latitude: suggestion.latitude,
            longitude: suggestion.longitude
        };

        setForm(previous => ({
            ...previous,
            location: suggestion.location
        }));

        setSelectedCoordinates(coordinates);
        setMapCoordinates(coordinates);

        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);
    }

    /* ========================================================
       OPEN MAP MODAL
       ======================================================== */

    function handleOpenMap() {
        if (formBusy) return;

        // Keep the current search preview when opening the map.
        if (hasCoordinates) setMapCoordinates({ ...selectedCoordinates });
        setShowMapModal(true);
    }

    /* ========================================================
       SAVE MAP LOCATION
       ======================================================== */

    async function handleMapSave(coordinates) {
        const latitude = Number(coordinates.latitude);
        const longitude = Number(coordinates.longitude);

        if (
            coordinates.latitude == null ||
            coordinates.longitude == null ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 ||
            Math.abs(longitude) > 180
        ) {
            setError("Please select a valid map location.");
            return;
        }

        locationRequestRef.current += 1;
        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);
        setSelectedCoordinates({ latitude, longitude });
        setMapCoordinates({ latitude, longitude });

        setShowMapModal(false);
        setLocationLoading(true);
        setError("");

        setForm(previous => ({
            ...previous,
            location: ""
        }));

        try {
            const response = await fetch(
                `/api/reverse-geocode?lat=${latitude}&lon=${longitude}`
            );

            const data = await response.json();

            if (!response.ok || !data.location) {
                throw new Error(
                    data.error || "Unable to identify location."
                );
            }

            setForm(previous => ({
                ...previous,
                location: data.location
            }));

        } catch (err) {
            console.error("Reverse geocoding error:", err);

            setError(
                "The map pin was saved, but its address could not be identified. Please enter the location manually."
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
            setError(
                "Your browser does not support location services."
            );
            return;
        }

        setLocatingCurrentLocation(true);
        setError("");

        navigator.geolocation.getCurrentPosition(
            position => {

                setMapCoordinates({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });

                setShowMapModal(true);
                setLocatingCurrentLocation(false);
            },

            locationError => {
                const messages = {
                    1: "Location permission was denied.",
                    2: "Your current location is unavailable.",
                    3: "Location request timed out. Please try again."
                };

                setError(
                    messages[locationError.code] ||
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
       RESET FORM
       ======================================================== */

    function resetForm() {
        locationRequestRef.current += 1;
        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);
        setAddressResetKey(previous => previous + 1);
        setForm({ ...initialForm });

        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setShowMapModal(false);
        setSubmissionUncertain(false);

        clearImages();
    }

    /* ========================================================
       DISCARD CASE
       ======================================================== */

    function handleDiscard() {
        if (formBusy || submittingRef.current) return;

        const confirmed = window.confirm(
            "Are you sure you want to discard this form? All unsaved information will be lost."
        );

        if (!confirmed) return;

        resetForm();

        setError("");
        setSuccess("");
        setCaseWarning("");

        router.push("/admin/Overview");
    }

    /* ========================================================
       SUBMIT WALK-IN REPORT
       ======================================================== */

    async function handleSubmit(event) {
        event.preventDefault();

        if (
            formBusy ||
            submittingRef.current ||
            submissionUncertain
        ) return;

        setError("");
        setSuccess("");
        setCaseWarning("");

        /* Validate required information */

        if (
            !form.title.trim() ||
            !form.category ||
            !form.description.trim() ||
            !form.location.trim() ||
            !form.incidentDateTime
        ) {
            setError("Please complete all required report information.");
            return;
        }

        /* Validate category and automatic priority */

        if (
            !categories.includes(form.category) ||
            !automaticPriority
        ) {
            setError(
                "Please select a valid category with a determined priority."
            );
            return;
        }

        /* Validate resident information */

        if (
            !form.residentName.trim() ||
            !form.residentAddress.trim()
        ) {
            setError("Please provide the resident's name and address.");
            return;
        }

        /* Validate title */

        if (form.title.trim().length > 200) {
            setError("The report title cannot exceed 200 characters.");
            return;
        }

        /* Validate description */

        if (form.description.trim().length < 10) {
            setError("Description must contain at least 10 characters.");
            return;
        }

        /* Coordinates are optional. A typed incident address is sufficient. */

        /* Validate consent */

        if (!form.consentGiven) {
            setError("Please confirm that the resident has given consent.");
            return;
        }

        /* Validate authenticated official */

        if (!official?.id) {
            setError("Unable to identify the official creating this case.");
            return;
        }

        /* Validate incident date */

        const incidentDate = new Date(form.incidentDateTime);

        if (Number.isNaN(incidentDate.getTime())) {
            setError("Please enter a valid incident date and time.");
            return;
        }

        if (incidentDate.getTime() > Date.now()) {
            setError("The incident date cannot be in the future.");
            return;
        }

        submittingRef.current = true;
        locationRequestRef.current += 1;
        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setSearchingLocation(false);
        setLoading(true);

        let reportId = null;
        let createdReport = null;
        let reportInsertAttempted = false;
        let attachmentRecordsSaved = false;

        const uploadedPaths = [];

        try {

            reportId = crypto.randomUUID();

            /* STEP 1: Verify authenticated official */

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;

            if (!user || user.id !== official.id) {
                throw new Error(
                    "Your session has expired. Please log in again."
                );
            }

            const {
                data: profile,
                error: profileError
            } = await supabase
                .from("profiles")
                .select("id, role")
                .eq("id", user.id)
                .single();

            if (profileError) throw profileError;

            if (profile.role !== "admin") {
                throw new Error(
                    "You are not authorized to create a walk-in report."
                );
            }

            /* STEP 2: Insert walk-in report */

            reportInsertAttempted = true;

            const {
                data: report,
                error: insertError
            } = await supabase
                .from("reports")
                .insert({

                    id: reportId,

                    // Walk-in resident does not require an account
                    resident_id: null,

                    // Official who encoded the report
                    submitted_by: user.id,

                    submission_source: "walk_in",

                    walk_in_resident_name:
                        form.residentName.trim(),

                    walk_in_resident_phone:
                        form.contactNumber.trim() || null,

                    walk_in_resident_address:
                        form.residentAddress.trim(),

                    report_type: form.reportType,

                    title: form.title.trim(),

                    category: form.category,

                    description: form.description.trim(),

                    location: form.location.trim(),

                    latitude: hasCoordinates ? selectedCoordinates.latitude : null,

                    longitude: hasCoordinates ? selectedCoordinates.longitude : null,

                    incident_datetime:
                        incidentDate.toISOString(),

                    // Automatically calculated priority
                    priority: automaticPriority,

                    status: "pending",

                    consent_given: true

                })
                .select("id, report_number, priority")
                .single();

            if (insertError) throw insertError;

            createdReport = report;

            /* STEP 3: Upload supporting images */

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

                /* STEP 4: Save attachment records */

                const {
                    error: attachmentError
                } = await supabase
                    .from("report_attachments")
                    .insert(attachmentRecords);

                if (attachmentError) throw attachmentError;

                attachmentRecordsSaved = true;
            }

            /* STEP 5: Successful submission */

            resetForm();

            setSuccess(
                `Report #${report.report_number} was successfully created. The case is now pending review.`
            );

        } catch (err) {

            console.error("Walk-in report creation error:", err);

            /* Verify whether the report was already created */

            let insertionUncertain = false;

            if (!createdReport && reportInsertAttempted) {
                try {
                    const {
                        data: existingReport,
                        error: verificationError
                    } = await supabase
                        .from("reports")
                        .select("id, report_number")
                        .eq("id", reportId)
                        .maybeSingle();

                    if (verificationError) {
                        insertionUncertain = true;
                    } else if (existingReport) {
                        createdReport = existingReport;
                    } else {
                        // Do not assume that an unconfirmed insert failed
                        insertionUncertain = true;
                    }

                } catch (verificationError) {
                    insertionUncertain = true;

                    console.error(
                        "Report verification error:",
                        verificationError
                    );
                }
            }

            /* Clean up uploaded files without attachment records */

            if (
                uploadedPaths.length > 0 &&
                !attachmentRecordsSaved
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
                                attachment => attachment.file_url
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
                        "Attachment verification error:",
                        cleanupError
                    );
                }
            }

            /* Prevent accidental duplicate reports */

            if (createdReport) {

                resetForm();

                setSuccess(
                    `Report #${createdReport.report_number} was created.`
                );

                setCaseWarning(
                    `Some supporting photos could not be saved or confirmed. Check the report in Overview instead of submitting it again. ${err.message}`
                );

            } else if (insertionUncertain) {

                setSubmissionUncertain(true);

                setError(
                    `Report submission could not be verified. Check Overview before creating another report. Report ID: ${reportId}. ${err.message}`
                );

            } else {

                setError(
                    err.message ||
                    "Failed to create the report. Please try again."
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

    return (
        <main className="create-case-page">

            <form
                className="create-case-layout"
                onSubmit={handleSubmit}
            >

                <h1>Report Creation</h1>

                <p>
                    Create a new community complaint or disaster
                    report manually.
                </p>

                {/* ============================================
                    LEFT SIDE - REPORT INFORMATION
                    ============================================ */}

                <section className="create-case-left">

                    {/* 1. Report Type */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={1}
                            title="Report Type"
                            description="Select the type of report to create."
                        />

                        <div className="create-case-type-options">

                            {/* Community Complaint */}

                            <label className="create-case-type-card">

                                <input
                                    type="radio"
                                    name="reportType"
                                    value="community_complaint"
                                    checked={
                                        form.reportType ===
                                        "community_complaint"
                                    }
                                    onChange={handleReportTypeChange}
                                    disabled={loading}
                                />

                                <span className="create-case-type-icon complaint-icon" />

                                <div>
                                    <h2>Community Complaint</h2>

                                    <p>
                                        Reports about non-disaster
                                        issues in the community.
                                    </p>
                                </div>

                            </label>

                            {/* Disaster Report */}

                            <label className="create-case-type-card">

                                <input
                                    type="radio"
                                    name="reportType"
                                    value="disaster_report"
                                    checked={
                                        form.reportType ===
                                        "disaster_report"
                                    }
                                    onChange={handleReportTypeChange}
                                    disabled={loading}
                                />

                                <span className="create-case-type-icon disaster-icon" />

                                <div>
                                    <h2>Disaster Report</h2>

                                    <p>
                                        Reports about natural or
                                        man-made disasters.
                                    </p>
                                </div>

                            </label>

                        </div>

                        {/* Category and Automatic Priority */}

                        <div className="create-case-category-priority">

                            <div className="create-case-field">

                                <label htmlFor="category">
                                    Category
                                </label>

                                <select
                                    id="category"
                                    name="category"
                                    value={form.category}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                >

                                    <option value="" disabled>
                                        Select a category type
                                    </option>

                                    {categories.map(category => (
                                        <option
                                            key={category}
                                            value={category}
                                        >
                                            {category}
                                        </option>
                                    ))}

                                </select>

                            </div>

                            <div
                                className="create-case-automatic-priority"
                                aria-live="polite"
                            >

                                <span>Priority:</span>

                                <ReportPriority
                                    category={form.category}
                                />

                            </div>

                        </div>

                    </div>

                    {/* 2. Report Details */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={2}
                            title="Report Details"
                            description="Provide the details of the report."
                        />

                        {/* Title */}

                        <InputField
                            label="Title"
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            placeholder="Enter report title..."
                            maxLength={200}
                            disabled={loading}
                            required
                        />

                        {/* Description */}

                        <div className="create-case-field">

                            <label htmlFor="description">
                                Description
                            </label>

                            <textarea
                                id="description"
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                placeholder="Provide a detailed description of the report..."
                                rows={4}
                                minLength={10}
                                disabled={loading}
                                required
                            />

                            <small className="create-case-field-note">
                                Minimum of 10 characters.
                            </small>

                        </div>

                        {/* Incident Location and Map */}

                        <div className="create-case-location-layout">

                            <div className="create-case-location-fields">

                                {/* Automatic Location Search */}

                                <div className="create-case-field create-case-location-search">

                                    <label htmlFor="location">
                                        Location
                                    </label>

                                    <div className="create-case-location-input-wrapper">

                                        <input
                                            type="text"
                                            id="location"
                                            name="location"
                                            value={form.location}
                                            onChange={handleLocationChange}
                                            placeholder={
                                                locationLoading
                                                    ? "Identifying location..."
                                                    : "Enter barangay, city, or landmark..."
                                            }
                                            autoComplete="off"
                                            disabled={loading || locationLoading}
                                            required
                                        />

                                        {searchingLocation && (
                                            <span className="create-case-location-spinner" />
                                        )}

                                    </div>

                                    {/* Location Suggestions */}

                                    {locationSuggestions.length > 0 && (

                                        <div className="create-case-location-suggestions">

                                            {locationSuggestions.map((suggestion, index) => (

                                                <button
                                                    key={suggestion.id || index}
                                                    type="button"
                                                    className="create-case-location-suggestion"
                                                    onClick={() =>
                                                        handleSelectLocationSuggestion(suggestion)
                                                    }
                                                    disabled={loading}
                                                >

                                                    <FontAwesomeIcon icon={faLocationDot} />

                                                    <span>
                                                        {suggestion.location}
                                                    </span>

                                                </button>

                                            ))}

                                            <small className="create-case-geocoder-credit">
                                                Search powered by Geoapify
                                            </small>

                                        </div>

                                    )}

                                    {/* Location Search Feedback */}

                                    {searchingLocation ? (

                                        <small className="create-case-field-note">
                                            Searching for matching locations...
                                        </small>

                                    ) : locationLoading ? (

                                        <small className="create-case-field-note">
                                            Identifying pinned location...
                                        </small>

                                    ) : locationSearchError ? (

                                        <small className="create-case-location-error">
                                            {locationSearchError}
                                        </small>

                                    ) : (

                                        <small className="create-case-field-note">
                                            Type an address. Selecting a suggestion or map pin is optional.
                                        </small>

                                    )}

                                </div>

                                {/* Incident Date and Time */}

                                <InputField
                                    label="Time & Date"
                                    name="incidentDateTime"
                                    type="datetime-local"
                                    value={form.incidentDateTime}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                />

                            </div>

                            {/* Interactive Map */}

                            <div className="create-case-map-container">

                                <div className="create-case-map-preview">

                                    <MapPreviewWrapper
                                        latitude={mapCoordinates.latitude}
                                        longitude={mapCoordinates.longitude}
                                    />

                                    <button
                                        type="button"
                                        className="create-case-map-select"
                                        onClick={handleOpenMap}
                                        disabled={formBusy}
                                    >

                                        <FontAwesomeIcon icon={faMapMarkedAlt} />

                                        <span>
                                            {hasCoordinates
                                                ? "Change Pinned Location"
                                                : "Select Location on Map"}
                                        </span>

                                    </button>

                                </div>

                                {/* Map Footer */}

                                <div className="create-case-map-footer">

                                    <p>
                                        {searchingLocation
                                            ? "Searching location..."
                                            : locationSuggestions.length > 0
                                                ? "Previewing matching location"
                                                : hasCoordinates
                                                    ? "Location pinned"
                                                    : "Map pin optional."}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={handleUseCurrentLocation}
                                        disabled={formBusy}
                                    >
                                        {locatingCurrentLocation
                                            ? "Locating..."
                                            : "Use my current location"}
                                    </button>

                                </div>

                                {/* Selected Coordinates */}

                                {hasCoordinates && (

                                    <p className="create-case-coordinates">

                                        <FontAwesomeIcon icon={faLocationDot} />

                                        {Number(selectedCoordinates.latitude).toFixed(6)},
                                        {" "}
                                        {Number(selectedCoordinates.longitude).toFixed(6)}

                                    </p>

                                )}

                            </div>

                        </div>

                        </div>

                </section>

                {/* ============================================
                    RIGHT SIDE - SUPPORTING INFORMATION
                    ============================================ */}

                <section className="create-case-right">

                    {/* 3. Supporting Documents */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={3}
                            title="Supporting Documents"
                            description="Attach supporting photos (optional)."
                        />

                        <label
                            htmlFor="supportingDocuments"
                            className="create-case-upload-area"
                            onDragOver={event => event.preventDefault()}
                            onDrop={handleDrop}
                        >

                            <FontAwesomeIcon icon={faCloudArrowUp} />

                            <p>
                                Drag & Drop or Upload Photos
                            </p>

                            <small>
                                JPG, PNG, or WebP. Maximum of
                                5 images, 5 MB each.
                            </small>

                            <input
                                ref={fileInputRef}
                                type="file"
                                id="supportingDocuments"
                                name="supportingDocuments"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleImageChange}
                                multiple
                                hidden
                                disabled={
                                    loading ||
                                    images.length >= MAX_IMAGES
                                }
                            />

                        </label>

                        {/* Selected Photos */}

                        {images.length > 0 && (

                            <div className="create-case-selected-images">

                                <div className="create-case-images-header">

                                    <h3>Selected Photos</h3>

                                    <span>
                                        {images.length}/{MAX_IMAGES}
                                    </span>

                                </div>

                                <div className="create-case-images-grid">

                                    {images.map(image => (

                                        <div
                                            key={image.id}
                                            className="create-case-image-item"
                                        >

                                            <ReportPhoto
                                                gallery={images.map(item => ({ src: item.previewUrl, alt: item.file.name }))}
                                                src={image.previewUrl}
                                                alt={image.file.name}
                                            />

                                            <button
                                                type="button"
                                                className="create-case-remove-image"
                                                onClick={() =>
                                                    removeImage(image.id)
                                                }
                                                disabled={loading}
                                                aria-label={
                                                    `Remove ${image.file.name}`
                                                }
                                            >

                                                <FontAwesomeIcon
                                                    icon={faXmark}
                                                />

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

                    {/* 4. Resident Information */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={4}
                            title="Resident Information"
                            description="Provide the information of the resident who reported."
                        />

                        <InputField
                            label="Name of Resident"
                            name="residentName"
                            value={form.residentName}
                            onChange={handleChange}
                            icon={faUser}
                            placeholder="Enter resident's full name..."
                            maxLength={200}
                            disabled={loading}
                            required
                        />

                        <InputField
                            label="Contact Number (Optional)"
                            name="contactNumber"
                            type="tel"
                            value={form.contactNumber}
                            onChange={handleChange}
                            icon={faPhone}
                            placeholder="Enter contact number..."
                            maxLength={30}
                            disabled={loading}
                        />

                        <ResidentAddressField
                            key={addressResetKey}
                            value={form.residentAddress}
                            onChange={residentAddress => setForm(previous => ({ ...previous, residentAddress }))}
                            disabled={loading}
                        />

                    </div>

                    {/* 5. Official Information */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={5}
                            title="Official Information"
                            description="Information of the official who encoded the report."
                        />

                        <InputField
                            label="Name of Official"
                            name="officialName"
                            value={
                                loadingOfficial
                                    ? "Loading official..."
                                    : official?.fullName || ""
                            }
                            icon={faUser}
                            placeholder="Unable to identify official"
                            readOnly
                        />

                        <InputField
                            label="Position"
                            name="officialPosition"
                            value={official?.position || ""}
                            icon={faBriefcase}
                            readOnly
                        />

                    </div>

                    {/* 6. Consent Declaration */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={6}
                            title="Consent Declaration"
                            description="Confirm the resident's consent before submitting."
                        />

                        <div className="create-case-consent">

                            <p>
                                The resident has been informed that
                                their personal information will be
                                collected and processed for the purpose
                                of evaluating and resolving their report.
                            </p>

                            <label htmlFor="consentGiven">

                                <input
                                    type="checkbox"
                                    id="consentGiven"
                                    name="consentGiven"
                                    checked={form.consentGiven}
                                    onChange={handleChange}
                                    disabled={loading}
                                    required
                                />

                                <span>
                                    I confirm that the resident has
                                    given consent to the processing
                                    of their personal information.
                                </span>

                            </label>

                        </div>

                    </div>

                    {/* Error Message */}

                    {error && (

                        <div
                            className="create-case-error"
                            role="alert"
                        >

                            <FontAwesomeIcon
                                icon={faCircleExclamation}
                            />

                            <p>{error}</p>

                        </div>

                    )}

                    {/* Form Actions */}

                    <div className="create-case-actions">

                        <button
                            type="submit"
                            className="upload-case-bttn"
                            disabled={
                                formBusy ||
                                !official?.id ||
                                submissionUncertain
                            }
                        >

                            {loading
                                ? "Uploading Case..."
                                : "Upload Case"}

                        </button>

                        <button
                            type="button"
                            className="discard-case-bttn"
                            onClick={handleDiscard}
                            disabled={formBusy}
                        >

                            Discard Case

                        </button>

                    </div>

                </section>

            </form>

            <CreateCaseMessageModal
                isOpen={Boolean(success)}
                message={success}
                warning={caseWarning}
                onClose={() => {
                    setSuccess("");
                    setCaseWarning("");
                }}
                onOverview={() => router.push("/admin/Overview")}
            />

            {/* Universal Map Modal */}

            {showMapModal && (

                <MapModal
                    isOpen={showMapModal}
                    onClose={() => setShowMapModal(false)}
                    latitude={mapCoordinates.latitude}
                    longitude={mapCoordinates.longitude}
                    onSave={handleMapSave}
                    readOnly={false}
                />

            )}

        </main>
    );
}