"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import CaseDiscard, {
    ConfirmCaseUpload
} from "@/components/modals/Admin/CreateCase/CaseDiscard/page";

import CaseUpload from "@/components/modals/Admin/CreateCase/CaseUpload/page";
import { getReportReference } from "@/lib/reports/reportSearch";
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

/* =========================================================
   CONFIGURATION
   ========================================================= */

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

const reportTypes = [
    {
        value: "community_complaint",
        title: "Community Complaint",
        description: "Reports about non-disaster issues in the community.",
        iconClass: "complaint-icon"
    },
    {
        value: "disaster_report",
        title: "Disaster Report",
        description: "Reports about natural or man-made disasters.",
        iconClass: "disaster-icon"
    }
];

/* =========================================================
   COORDINATE VALIDATION
   ========================================================= */

function validCoordinates(coordinates) {
    if (
        coordinates?.latitude == null ||
        coordinates?.longitude == null ||
        coordinates.latitude === "" ||
        coordinates.longitude === ""
    ) {
        return false;
    }

    const latitude = Number(coordinates.latitude);
    const longitude = Number(coordinates.longitude);

    return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180
    );
}

/* =========================================================
   REUSABLE SECTION TITLE
   ========================================================= */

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

/* =========================================================
   REUSABLE INPUT FIELD
   ========================================================= */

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
                    <FontAwesomeIcon
                        icon={icon}
                        aria-hidden="true"
                    />
                    {input}
                </div>
            ) : input}
        </div>
    );
}

/* =========================================================
   RESIDENT ADDRESS AUTOCOMPLETE
   ========================================================= */

function ResidentAddressField({
    value,
    onChange,
    disabled
}) {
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

        if (
            !open ||
            disabled ||
            query.trim().length < 4
        ) {
            setSearching(false);
            setResults([]);
            return;
        }

        setSearching(true);

        const timer = setTimeout(async () => {
            try {
                const response = await fetch(
                    `/api/geocode?q=${encodeURIComponent(query.trim())}`,
                    {
                        signal: controller.signal
                    }
                );

                const data = await response.json();

                if (
                    controller.signal.aborted ||
                    id !== requestRef.current
                ) {
                    return;
                }

                if (!response.ok) {
                    throw new Error(
                        data.error ||
                        "Address search unavailable."
                    );
                }

                const matches = Array.isArray(data.results)
                    ? data.results.filter(
                        item =>
                            typeof item.location === "string" &&
                            item.location.trim()
                    ).slice(0, 5)
                    : [];

                setResults(matches);

                setMessage(
                    matches.length
                        ? ""
                        : "No matching address. You can enter it manually."
                );

            } catch {
                if (
                    controller.signal.aborted ||
                    id !== requestRef.current
                ) {
                    return;
                }

                setResults([]);

                setMessage(
                    "Address search unavailable. You can enter it manually."
                );

            } finally {
                if (
                    !controller.signal.aborted &&
                    id === requestRef.current
                ) {
                    setSearching(false);
                }
            }

        }, 800);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };

    }, [query, open, disabled]);

    useEffect(() => {
        function outside(event) {
            if (
                !wrapperRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        }

        document.addEventListener("pointerdown", outside);

        return () => {
            document.removeEventListener(
                "pointerdown",
                outside
            );
        };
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
        <div
            ref={wrapperRef}
            className="create-case-field create-case-resident-address"
            onBlur={event => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget
                    )
                ) {
                    setOpen(false);
                }
            }}
            onKeyDown={event => {
                if (event.key === "Escape") {
                    event.stopPropagation();
                    setOpen(false);
                }
            }}
        >
            <label htmlFor="residentAddress">
                Address
            </label>

            <div className="create-case-input-icon">

                <FontAwesomeIcon
                    icon={faLocationDot}
                    aria-hidden="true"
                />

                <input
                    id="residentAddress"
                    name="residentAddress"
                    type="text"
                    value={value}
                    required
                    disabled={disabled}
                    autoComplete="off"
                    placeholder="Enter resident's address..."
                    onFocus={() => {
                        setQuery(value);
                        setOpen(true);
                    }}
                    onChange={event => {
                        requestRef.current++;

                        onChange(event.target.value);

                        setResults([]);
                        setMessage("");
                        setQuery(event.target.value);
                        setOpen(true);
                    }}
                />

                {open &&
                    !disabled &&
                    (
                        searching ||
                        results.length > 0 ||
                        (
                            message &&
                            query.trim().length >= 4
                        )
                    ) && (

                        <div className="create-case-resident-address-suggestions">

                            {searching ? (
                                <p role="status">
                                    Searching for addresses...
                                </p>
                            ) : (
                                <>
                                    {results.map((item, index) => (
                                        <button
                                            key={`${item.id || item.location}-${index}`}
                                            type="button"
                                            onClick={() =>
                                                selectAddress(item.location)
                                            }
                                        >
                                            <FontAwesomeIcon
                                                icon={faLocationDot}
                                            />

                                            <span>
                                                {item.location}
                                            </span>
                                        </button>
                                    ))}

                                    {message && (
                                        <p role="status">
                                            {message}
                                        </p>
                                    )}
                                </>
                            )}

                        </div>

                    )}

            </div>
        </div>
    );
}

/* =========================================================
   MAIN CREATE CASE COMPONENT
   ========================================================= */

export default function CreateCase() {

    const supabase = useMemo(
        () => createClient(),
        []
    );

    const router = useRouter();

    const fileInputRef = useRef(null);
    const imagesRef = useRef([]);
    const submittingRef = useRef(false);
    const locationRequestRef = useRef(0);

    /* =====================================================
       FORM STATES
       ===================================================== */

    const [form, setForm] = useState({
        ...initialForm
    });

    const [addressResetKey, setAddressResetKey] =
        useState(0);

    const [official, setOfficial] =
        useState(null);

    const [loadingOfficial, setLoadingOfficial] =
        useState(true);

    const [images, setImages] =
        useState([]);

    /* =====================================================
       LOCATION STATES
       ===================================================== */

    const [selectedCoordinates, setSelectedCoordinates] =
        useState({ ...emptyCoordinates });

    const [mapCoordinates, setMapCoordinates] =
        useState({ ...emptyCoordinates });

    const [showMapModal, setShowMapModal] =
        useState(false);

    const [locationLoading, setLocationLoading] =
        useState(false);

    const [locationSuggestions, setLocationSuggestions] =
        useState([]);

    const [searchingLocation, setSearchingLocation] =
        useState(false);

    const [locationSearchError, setLocationSearchError] =
        useState("");

    const [locationSearchQuery, setLocationSearchQuery] =
        useState("");

    const [
        locatingCurrentLocation,
        setLocatingCurrentLocation
    ] = useState(false);

    /* =====================================================
       SUBMISSION STATES
       ===================================================== */

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [caseWarning, setCaseWarning] = useState("");

    const [
        submissionUncertain,
        setSubmissionUncertain
    ] = useState(false);

    /* =====================================================
       CONFIRMATION MODALS
       ===================================================== */

    const [activeDialog, setActiveDialog] =
        useState(null);

    /* =====================================================
       AUTOMATIC CATEGORY AND PRIORITY
       ===================================================== */

    const categories = getReportCategories(
        form.reportType
    );

    const automaticPriority = getReportPriority(
        form.category
    );

    const hasCoordinates = validCoordinates(
        selectedCoordinates
    );

    const formBusy =
        loading ||
        loadingOfficial ||
        locationLoading ||
        locatingCurrentLocation ||
        showMapModal;

    const controlsDisabled =
        formBusy ||
        Boolean(activeDialog) ||
        Boolean(success);

    /* =====================================================
       FETCH AUTHENTICATED OFFICIAL
       ===================================================== */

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
                    throw new Error(
                        "Please log in first."
                    );
                }

                const {
                    data: profile,
                    error: profileError
                } = await supabase
                    .from("profiles")
                    .select(`
                        id,
                        first_name,
                        last_name,
                        role
                    `)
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
                        fullName:
                            fullName ||
                            "Barangay Official",
                        position: "Barangay Official",
                        role: profile.role
                    });
                }

            } catch (err) {
                console.error(
                    "Official profile error:",
                    err
                );

                if (!cancelled) {
                    setOfficial(null);

                    setError(
                        err.message ||
                        "Unable to identify the official."
                    );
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

    /* =====================================================
       CLEANUP IMAGE PREVIEWS
       ===================================================== */

    useEffect(() => {
        return () => {
            imagesRef.current.forEach(image => {
                URL.revokeObjectURL(image.previewUrl);
            });

            imagesRef.current = [];
        };
    }, []);

    /* =====================================================
       AUTOMATIC INCIDENT LOCATION SEARCH
       ===================================================== */

    useEffect(() => {
        const query = locationSearchQuery.trim();

        const requestId =
            ++locationRequestRef.current;

        const controller =
            new AbortController();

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
                        data.error ||
                        "Unable to search location."
                    );
                }

                const results = Array.isArray(data.results)
                    ? data.results.filter(
                        item =>
                            typeof item.location === "string" &&
                            item.location.trim() &&
                            validCoordinates(item)
                    )
                    : [];

                setLocationSuggestions(results);

                if (!results.length) {
                    setLocationSearchError(
                        "No matching location found. You can submit the typed address without a map pin."
                    );

                    return;
                }

                /*
                 * The first result is only a map preview.
                 * It is not saved as a confirmed location.
                 */

                const bestMatch = results[0];

                setMapCoordinates({
                    latitude: Number(bestMatch.latitude),
                    longitude: Number(bestMatch.longitude)
                });

            } catch (err) {
                if (
                    controller.signal.aborted ||
                    requestId !== locationRequestRef.current
                ) {
                    return;
                }

                setLocationSuggestions([]);

                setLocationSearchError(
                    err.message ||
                    "Unable to search location."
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

    /* =====================================================
       FORM INPUT HANDLERS
       ===================================================== */

    function handleChange(event) {
        const {
            name,
            value,
            type,
            checked
        } = event.target;

        setForm(previous => ({
            ...previous,
            [name]:
                type === "checkbox"
                    ? checked
                    : value
        }));
    }

    function handleReportTypeChange(event) {
        setForm(previous => ({
            ...previous,
            reportType: event.target.value,
            category: ""
        }));
    }

    /* =====================================================
       IMAGE ATTACHMENTS
       ===================================================== */

    function addImages(selectedFiles) {
        if (
            controlsDisabled ||
            submittingRef.current
        ) {
            return;
        }

        const files = Array.from(
            selectedFiles || []
        );

        if (!files.length) return;

        setError("");

        if (
            imagesRef.current.length +
            files.length >
            MAX_IMAGES
        ) {
            setError(
                `You can only upload a maximum of ${MAX_IMAGES} images.`
            );

            return;
        }

        const validImages = [];
        const validationErrors = [];

        for (const file of files) {

            if (
                !allowedImageTypes.includes(file.type)
            ) {
                validationErrors.push(
                    `${file.name}: Only JPG, PNG, and WebP are allowed.`
                );

                continue;
            }

            if (
                file.size <= 0 ||
                file.size > MAX_FILE_SIZE
            ) {
                validationErrors.push(
                    `${file.name}: The image must not be empty or exceed 5 MB.`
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

        if (validationErrors.length) {
            setError(validationErrors.join(" "));
        }
    }

    function handleImageChange(event) {
        addImages(event.target.files);

        event.target.value = "";
    }

    function handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();

        if (!controlsDisabled) {
            addImages(event.dataTransfer.files);
        }
    }

    function removeImage(imageId) {
        if (
            controlsDisabled ||
            submittingRef.current
        ) {
            return;
        }

        const imageToRemove =
            imagesRef.current.find(
                image => image.id === imageId
            );

        if (imageToRemove) {
            URL.revokeObjectURL(
                imageToRemove.previewUrl
            );
        }

        const updatedImages =
            imagesRef.current.filter(
                image => image.id !== imageId
            );

        imagesRef.current = updatedImages;

        setImages(updatedImages);
    }

    function clearImages() {
        imagesRef.current.forEach(image => {
            URL.revokeObjectURL(
                image.previewUrl
            );
        });

        imagesRef.current = [];

        setImages([]);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    /* =====================================================
       MANUAL INCIDENT LOCATION
       ===================================================== */

    function handleLocationChange(event) {
        const value = event.target.value;

        locationRequestRef.current++;

        setForm(previous => ({
            ...previous,
            location: value
        }));

        setLocationSuggestions([]);
        setLocationSearchError("");

        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setSearchingLocation(
            value.trim().length >= 4
        );

        setLocationSearchQuery(value);
    }

    /* =====================================================
       SELECT LOCATION SUGGESTION
       ===================================================== */

    function handleSelectLocationSuggestion(suggestion) {
        if (!validCoordinates(suggestion)) return;

        locationRequestRef.current++;

        const coordinates = {
            latitude: Number(suggestion.latitude),
            longitude: Number(suggestion.longitude)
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

    /* =====================================================
       OPEN MAP MODAL
       ===================================================== */

    function handleOpenMap() {
        if (controlsDisabled) return;

        if (hasCoordinates) {
            setMapCoordinates({
                ...selectedCoordinates
            });
        }

        setShowMapModal(true);
    }

    /* =====================================================
       SAVE MAP LOCATION
       ===================================================== */

    async function handleMapSave(coordinates) {
        if (!validCoordinates(coordinates)) {
            setError(
                "Please select a valid map location."
            );

            return;
        }

        const latitude =
            Number(coordinates.latitude);

        const longitude =
            Number(coordinates.longitude);

        locationRequestRef.current++;

        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);

        setSelectedCoordinates({
            latitude,
            longitude
        });

        setMapCoordinates({
            latitude,
            longitude
        });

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

            if (
                !response.ok ||
                !data.location
            ) {
                throw new Error(
                    data.error ||
                    "Unable to identify location."
                );
            }

            setForm(previous => ({
                ...previous,
                location: data.location
            }));

        } catch (err) {
            console.error(
                "Reverse geocoding error:",
                err
            );

            setError(
                "The map location could not be identified. Please enter the address manually or select another map location."
            );

        } finally {
            setLocationLoading(false);
        }
    }

    /* =====================================================
       USE CURRENT LOCATION
       ===================================================== */

    function handleUseCurrentLocation() {
        if (controlsDisabled) return;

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

    /* =====================================================
       RESET FORM
       ===================================================== */

    function resetForm() {
        locationRequestRef.current++;

        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);

        setAddressResetKey(
            previous => previous + 1
        );

        setForm({
            ...initialForm
        });

        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setShowMapModal(false);
        setSubmissionUncertain(false);
        setActiveDialog(null);

        clearImages();
    }

    /* =====================================================
       FORM VALIDATION
       ===================================================== */

    function validateForm() {
        if (
            !form.title.trim() ||
            !form.category ||
            !form.description.trim() ||
            !form.location.trim() ||
            !form.incidentDateTime
        ) {
            return "Please complete all required report information.";
        }

        if (
            !categories.includes(form.category) ||
            !automaticPriority
        ) {
            return "Please select a valid category with a determined priority.";
        }

        if (
            !form.residentName.trim() ||
            !form.residentAddress.trim()
        ) {
            return "Please provide the resident's name and address.";
        }

        if (form.title.trim().length > 200) {
            return "The report title cannot exceed 200 characters.";
        }

        if (form.description.trim().length < 10) {
            return "Description must contain at least 10 characters.";
        }

        if (!form.consentGiven) {
            return "Please confirm that the resident has given consent.";
        }

        if (!official?.id) {
            return "Unable to identify the official creating this case.";
        }

        const incidentDate = new Date(
            form.incidentDateTime
        );

        if (
            Number.isNaN(incidentDate.getTime())
        ) {
            return "Please enter a valid incident date and time.";
        }

        if (incidentDate.getTime() > Date.now()) {
            return "The incident date cannot be in the future.";
        }

        return "";
    }

    /* =====================================================
       OPEN SUBMISSION CONFIRMATION
       ===================================================== */

    function handleSubmitRequest(event) {
        event.preventDefault();

        if (
            controlsDisabled ||
            submittingRef.current ||
            submissionUncertain
        ) {
            return;
        }

        setError("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        setActiveDialog("upload");
    }

    /* =====================================================
       DISCARD CASE REQUEST

       Opens the confirmation modal only.
       Does not reset the form or navigate.
       ===================================================== */

    function handleDiscardRequest(event) {
        event.preventDefault();
        event.stopPropagation();

        if (
            loading ||
            submittingRef.current ||
            activeDialog !== null
        ) {
            return;
        }

        setActiveDialog("discard");
    }

    /* =====================================================
       CONFIRM DISCARD CASE

       Runs only while the discard modal is active.
       ===================================================== */

    function handleConfirmDiscard() {
        if (
            loading ||
            submittingRef.current ||
            activeDialog !== "discard"
        ) {
            return;
        }

        resetForm();

        setError("");
        setSuccess("");
        setCaseWarning("");
        setActiveDialog(null);

        router.push("/admin/Overview");
    }

    /* =====================================================
       CANCEL CONFIRMATION

       Closes the modal without removing form information.
       ===================================================== */

    function handleCloseDialog() {
        if (
            loading ||
            submittingRef.current
        ) {
            return;
        }

        setActiveDialog(null);
    }

    /* =====================================================
       SUBMIT WALK-IN REPORT
       ===================================================== */

    async function handleConfirmUpload() {
        if (
            formBusy ||
            submittingRef.current ||
            submissionUncertain ||
            activeDialog !== "upload"
        ) {
            return;
        }

        setError("");
        setSuccess("");
        setCaseWarning("");

        const validationError = validateForm();

        if (validationError) {
            setActiveDialog(null);
            setError(validationError);
            return;
        }

        const incidentDate = new Date(
            form.incidentDateTime
        );

        submittingRef.current = true;

        locationRequestRef.current++;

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

            /* =============================================
               STEP 1 — VERIFY AUTHENTICATED OFFICIAL
               ============================================= */

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;

            if (
                !user ||
                user.id !== official.id
            ) {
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

            /* =============================================
               STEP 2 — INSERT WALK-IN REPORT
               ============================================= */

            reportInsertAttempted = true;

            const {
                data: report,
                error: insertError
            } = await supabase
                .from("reports")
                .insert({

                    id: reportId,

                    resident_id: null,

                    submitted_by: user.id,

                    submission_source: "walk_in",

                    walk_in_resident_name:
                        form.residentName.trim(),

                    walk_in_resident_phone:
                        form.contactNumber.trim() ||
                        null,

                    walk_in_resident_address:
                        form.residentAddress.trim(),

                    report_type:
                        form.reportType,

                    title:
                        form.title.trim(),

                    category:
                        form.category,

                    description:
                        form.description.trim(),

                    location:
                        form.location.trim(),

                    latitude:
                        hasCoordinates
                            ? Number(selectedCoordinates.latitude)
                            : null,

                    longitude:
                        hasCoordinates
                            ? Number(selectedCoordinates.longitude)
                            : null,

                    incident_datetime:
                        incidentDate.toISOString(),

                    priority:
                        automaticPriority,

                    status: "pending",

                    consent_given: true

                })
                .select(`
                    id,
                    report_number,
                    report_reference,
                    priority
                `)
                .single();

            if (insertError) throw insertError;

            createdReport = report;

            /* =============================================
               STEP 3 — UPLOAD SUPPORTING IMAGES
               ============================================= */

            if (imagesRef.current.length > 0) {

                const attachmentRecords = [];

                for (const image of imagesRef.current) {

                    const file = image.file;

                    const safeFileName =
                        file.name.replace(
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
                        .upload(
                            filePath,
                            file,
                            {
                                contentType: file.type,
                                upsert: false
                            }
                        );

                    if (uploadError) {
                        throw new Error(
                            `Failed to upload ${file.name}: ${uploadError.message}`
                        );
                    }

                    uploadedPaths.push(
                        uploadData.path
                    );

                    attachmentRecords.push({

                        report_id: report.id,

                        file_url: uploadData.path,

                        file_name: file.name,

                        file_type: file.type,

                        uploaded_by: user.id

                    });
                }

                /* =========================================
                   STEP 4 — SAVE ATTACHMENT RECORDS
                   ========================================= */

                const {
                    error: attachmentError
                } = await supabase
                    .from("report_attachments")
                    .insert(attachmentRecords);

                if (attachmentError) {
                    throw attachmentError;
                }

                attachmentRecordsSaved = true;
            }

            /* =============================================
               STEP 5 — SUCCESS
               ============================================= */

            resetForm();

            setSuccess(
                `Report ${getReportReference(report)} has been successfully uploaded. The information has been saved and the case is now pending review.`
            );
        } catch (err) {

            console.error(
                "Walk-in report creation error:",
                err
            );

            /* =============================================
               VERIFY WHETHER REPORT WAS CREATED
               ============================================= */

            let insertionUncertain = false;

            if (
                !createdReport &&
                reportInsertAttempted
            ) {
                try {
                    const {
                        data: existingReport,
                        error: verificationError
                    } = await supabase
                        .from("reports")
                        .select("id, report_number, report_reference")                        .eq("id", reportId)
                        .maybeSingle();

                    if (verificationError) {
                        insertionUncertain = true;

                    } else if (existingReport) {
                        createdReport = existingReport;

                    } else {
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

            /* =============================================
               CLEAN UP UNLINKED UPLOADED FILES
               ============================================= */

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
                                attachment =>
                                    attachment.file_url
                            )
                        );

                        const unlinkedPaths =
                            uploadedPaths.filter(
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

            /* =============================================
               PREVENT DUPLICATE REPORT SUBMISSION
               ============================================= */

            if (createdReport) {

                resetForm();

               setSuccess(
                    `Report ${getReportReference(createdReport)} was created.`
                );

                setCaseWarning(
                    `Some supporting photos could not be saved or confirmed. Check the report in Overview instead of submitting it again. ${err.message || ""}`
                );

            } else if (insertionUncertain) {

                setSubmissionUncertain(true);

                setError(
                    `Report submission could not be verified. Check Overview before creating another report. Report ID: ${reportId}. ${err.message || ""}`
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
            setActiveDialog(null);
        }
    }

    /* =====================================================
       CLOSE SUCCESS MODAL
       ===================================================== */

    function handleCloseSuccess() {
        setSuccess("");
        setCaseWarning("");
    }

    /* =====================================================
       RETURN TO OVERVIEW
       ===================================================== */

    function handleReturnToOverview() {
        setSuccess("");
        setCaseWarning("");

        router.push("/admin/Overview");
    }

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <main className="create-case-page">

            <form
                className="create-case-layout"
                onSubmit={handleSubmitRequest}
            >

                <h1>Report Creation</h1>

                <p>
                    Create a new community complaint
                    or disaster report manually.
                </p>

                {/* =========================================
                   LEFT SIDE — REPORT INFORMATION
                   ========================================= */}

                <section className="create-case-left">

                    {/* =====================================
                       1. REPORT TYPE
                       ===================================== */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={1}
                            title="Report Type"
                            description="Select the type of report to create."
                        />

                        <div className="create-case-type-options">

                            {reportTypes.map(item => (
                                <label
                                    key={item.value}
                                    className="create-case-type-card"
                                >
                                    <input
                                        type="radio"
                                        name="reportType"
                                        value={item.value}
                                        checked={
                                            form.reportType ===
                                            item.value
                                        }
                                        onChange={
                                            handleReportTypeChange
                                        }
                                        disabled={controlsDisabled}
                                    />

                                    <span
                                        className={`create-case-type-icon ${item.iconClass}`}
                                        aria-hidden="true"
                                    />

                                    <div>
                                        <h2>{item.title}</h2>

                                        <p>{item.description}</p>
                                    </div>

                                </label>
                            ))}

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
                                    disabled={controlsDisabled}
                                    required
                                >
                                    <option
                                        value=""
                                        disabled
                                    >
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

                    {/* =====================================
                       2. REPORT DETAILS
                       ===================================== */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={2}
                            title="Report Details"
                            description="Provide the details of the report."
                        />

                        <InputField
                            label="Title"
                            name="title"
                            value={form.title}
                            onChange={handleChange}
                            placeholder="Enter report title..."
                            maxLength={200}
                            disabled={controlsDisabled}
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
                                disabled={controlsDisabled}
                                required
                            />

                            <small className="create-case-field-note">
                                Minimum of 10 characters.
                            </small>

                        </div>

                        {/* Incident Location and Map */}

                        <div className="create-case-location-layout">

                            <div className="create-case-location-fields">

                                {/* Location Search */}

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
                                            disabled={controlsDisabled}
                                            required
                                        />

                                        {searchingLocation && (
                                            <span className="create-case-location-spinner" />
                                        )}

                                    </div>

                                    {/* Search Suggestions */}

                                    {locationSuggestions.length > 0 && (

                                        <div className="create-case-location-suggestions">

                                            {locationSuggestions.map(
                                                (suggestion, index) => (

                                                    <button
                                                        key={`${suggestion.id || suggestion.location}-${index}`}
                                                        type="button"
                                                        className="create-case-location-suggestion"
                                                        onClick={() =>
                                                            handleSelectLocationSuggestion(
                                                                suggestion
                                                            )
                                                        }
                                                        disabled={controlsDisabled}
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
                                            Type an address.
                                            Selecting a suggestion
                                            or map pin is optional.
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
                                    disabled={controlsDisabled}
                                    required
                                />

                            </div>

                            {/* Map Preview */}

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
                                        disabled={controlsDisabled}
                                    >
                                        <FontAwesomeIcon
                                            icon={faMapMarkedAlt}
                                        />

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
                                        disabled={controlsDisabled}
                                    >
                                        {locatingCurrentLocation
                                            ? "Locating..."
                                            : "Use my current location"}
                                    </button>

                                </div>

                                {hasCoordinates && (

                                    <p className="create-case-coordinates">

                                        <FontAwesomeIcon
                                            icon={faLocationDot}
                                        />

                                        {Number(
                                            selectedCoordinates.latitude
                                        ).toFixed(6)}

                                        {", "}

                                        {Number(
                                            selectedCoordinates.longitude
                                        ).toFixed(6)}

                                    </p>

                                )}

                            </div>

                        </div>

                    </div>

                </section>

                {/* =========================================
                   RIGHT SIDE — SUPPORTING INFORMATION
                   ========================================= */}

                <section className="create-case-right">

                    {/* =====================================
                       3. SUPPORTING DOCUMENTS
                       ===================================== */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={3}
                            title="Supporting Documents"
                            description="Attach supporting photos (optional)."
                        />

                        <div
                            className="create-case-upload-area"
                            onDragOver={event => {
                                event.preventDefault();
                            }}
                            onDrop={handleDrop}
                        >

                            <FontAwesomeIcon
                                icon={faCloudArrowUp}
                                aria-hidden="true"
                            />

                            <p>
                                Drag and drop photos here
                            </p>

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
                                    controlsDisabled ||
                                    images.length >= MAX_IMAGES
                                }
                            />

                            <button
                                type="button"
                                className="create-case-browse-button"
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                disabled={
                                    controlsDisabled ||
                                    images.length >= MAX_IMAGES
                                }
                            >
                                {images.length >= MAX_IMAGES
                                    ? "Maximum Images Reached"
                                    : "Browse Files"}
                            </button>

                            <small>
                                JPG, PNG, or WebP.
                                Maximum of 5 images,
                                5 MB each.
                            </small>

                        </div>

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
                                                gallery={
                                                    images.map(item => ({
                                                        src: item.previewUrl,
                                                        alt: item.file.name
                                                    }))
                                                }
                                                src={image.previewUrl}
                                                alt={image.file.name}
                                            />

                                            <button
                                                type="button"
                                                className="create-case-remove-image"
                                                onClick={() =>
                                                    removeImage(image.id)
                                                }
                                                disabled={controlsDisabled}
                                                aria-label={`Remove ${image.file.name}`}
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

                    {/* =====================================
                       4. RESIDENT INFORMATION
                       ===================================== */}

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
                            disabled={controlsDisabled}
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
                            disabled={controlsDisabled}
                        />

                        <ResidentAddressField
                            key={addressResetKey}
                            value={form.residentAddress}
                            onChange={residentAddress =>
                                setForm(previous => ({
                                    ...previous,
                                    residentAddress
                                }))
                            }
                            disabled={controlsDisabled}
                        />

                    </div>

                    {/* =====================================
                       5. OFFICIAL INFORMATION
                       ===================================== */}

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

                    {/* =====================================
                       6. CONSENT DECLARATION
                       ===================================== */}

                    <div className="create-case-section">

                        <SectionTitle
                            number={6}
                            title="Consent Declaration"
                            description="Confirm the resident's consent before submitting."
                        />

                        <div className="create-case-consent">

                            <p>
                                The resident has been informed
                                that their personal information
                                will be collected and processed
                                for the purpose of evaluating
                                and resolving their report.
                            </p>

                            <label htmlFor="consentGiven">

                                <input
                                    type="checkbox"
                                    id="consentGiven"
                                    name="consentGiven"
                                    checked={form.consentGiven}
                                    onChange={handleChange}
                                    disabled={controlsDisabled}
                                    required
                                />

                                <span>
                                    I confirm that the resident
                                    has given consent to the
                                    processing of their
                                    personal information.
                                </span>

                            </label>

                        </div>

                    </div>

                    {/* =====================================
                       ERROR MESSAGE
                       ===================================== */}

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

                    {/* =====================================
                       FORM ACTIONS
                       ===================================== */}

                    <div className="create-case-actions">

                        {/* Upload Case */}

                        <button
                            type="submit"
                            className="upload-case-bttn"
                            disabled={
                                controlsDisabled ||
                                !official?.id ||
                                submissionUncertain
                            }
                        >
                            {loading
                                ? "Uploading Case..."
                                : "Upload Case"}
                        </button>

                        {/* Discard Case */}

                        <button
                            type="button"
                            className="discard-case-bttn"
                            onClick={handleDiscardRequest}
                            disabled={
                                loading ||
                                Boolean(activeDialog) ||
                                Boolean(success)
                            }
                        >
                            Discard Case
                        </button>

                    </div>

                </section>

            </form>

            {/* =============================================
               DISCARD CASE CONFIRMATION

               Render only when explicitly requested.
               ============================================= */}

            {activeDialog === "discard" && (

                <CaseDiscard
                    isOpen={true}
                    onCancel={handleCloseDialog}
                    onConfirm={handleConfirmDiscard}
                    loading={loading}
                />

            )}

            {/* =============================================
               UPLOAD CASE CONFIRMATION
               ============================================= */}

            {activeDialog === "upload" && (

                <ConfirmCaseUpload
                    isOpen={true}
                    onCancel={handleCloseDialog}
                    onConfirm={handleConfirmUpload}
                    loading={loading}
                />

            )}

            {/* =============================================
               UPLOAD SUCCESS / PARTIAL SUCCESS
               ============================================= */}

            {success && (

                <CaseUpload
                    isOpen={true}
                    message={success}
                    warning={caseWarning}
                    onClose={handleCloseSuccess}
                    onOverview={handleReturnToOverview}
                />

            )}

            {/* =============================================
               UNIVERSAL MAP MODAL
               ============================================= */}

            {showMapModal && (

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

            )}

        </main>
    );
}