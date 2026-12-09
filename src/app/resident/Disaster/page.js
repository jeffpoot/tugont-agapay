"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import ReportPhoto from "@/components/reports/ReportPhoto/page";
import ReportPriority from "@/components/reports/ReportPriority/page";

import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";

import DiscardCreationModal from "@/components/modals/Resident/discardCreation/page";
import ReportSubmittedModal from "@/components/modals/Resident/submitCreation/page";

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

const disasterCategories =
    getReportCategories("disaster_report");

/* =========================================================
   LOCATION UTILITIES
   ========================================================= */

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

async function resolveSubmissionCoordinates(
    address,
    coordinates
) {
    if (validCoordinates(coordinates)) {
        return normalizeCoordinates(coordinates);
    }

    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        10000
    );

    try {
        const response = await fetch(
            `/api/geocode?q=${encodeURIComponent(address.trim())}`,
            {
                signal: controller.signal,
                cache: "no-store"
            }
        );

        if (!response.ok) {
            return { ...emptyCoordinates };
        }

        const data = await response.json();

        const match = Array.isArray(data.results)
            ? data.results.find(validCoordinates)
            : null;

        return normalizeCoordinates(match);

    } catch {
        // Preserve written-address submissions if geocoding fails.
        return { ...emptyCoordinates };

    } finally {
        clearTimeout(timeout);
    }
}

/* =========================================================
   BARANGAY ID VERIFICATION
   ========================================================= */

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
        loading: [
            "Checking Residency Status",
            "Please wait while your verification status is checked."
        ],

        missing: [
            "Proof of Residency Required",
            "You must submit a Proof of Residency and have it verified before filing reports."
        ],

        pending: [
            "Residency Verification Pending",
            "Your proof of residency is awaiting review by a barangay official. Report submission remains unavailable."
        ],

        rejected: [
            "Proof of Residency Not Verified",
            "Your proof of residency was not accepted. Visit User Settings to review the rejection reason and submit a replacement."
        ],

        error: [
            "Unable to Check Verification",
            "Report creation is locked until your verification status can be confirmed."
        ]
    };

    const [heading, message] =
        messages[status] || messages.error;

    return (
        <section
            className="resident-verification-notice"
            role="status"
            data-status={status}
        >
            <FontAwesomeIcon
                icon={faLock}
                aria-hidden="true"
            />

            <div>
                <h2>{heading}</h2>
                <p>{message}</p>
            </div>

            {status !== "loading" && (
                <button
                    type="button"
                    onClick={onRetry}
                >
                    Check Status
                </button>
            )}
        </section>
    );
}

/* =========================================================
   DISASTER REPORT PAGE
   ========================================================= */

export default function CreateDisaster() {

    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();

    /* =====================================================
       REFERENCES
       ===================================================== */

    const locationRequestRef = useRef(0);
    const reverseRequestRef = useRef(0);

    const imagesRef = useRef([]);
    const submittingRef = useRef(false);

    const mountedRef = useRef(false);
    const dirtyRef = useRef(false);

    const leaveAllowedRef = useRef(false);
    const pendingDestinationRef = useRef("/resident");
    const savedRef = useRef(false);

    /* =====================================================
       FORM STATES
       ===================================================== */

    const [fullName, setFullName] = useState("");
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");

    const [incidentDateTime, setIncidentDateTime] =
        useState("");

    const [description, setDescription] =
        useState("");

    const [consentGiven, setConsentGiven] =
        useState(false);

    const [images, setImages] = useState([]);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [submissionBlocked, setSubmissionBlocked] =
        useState(false);

    /* =====================================================
       VERIFICATION STATES
       ===================================================== */

    const [verificationStatus, setVerificationStatus] =
        useState("loading");

    const [verificationRetry, setVerificationRetry] =
        useState(0);

    const canCreateReports =
        verificationStatus === "verified";

    /* =====================================================
       MODAL STATES
       ===================================================== */

    const [
        showDiscardConfirmation,
        setShowDiscardConfirmation
    ] = useState(false);

    const [showSubmittedModal, setShowSubmittedModal] =
        useState(false);

    const [showMapModal, setShowMapModal] =
        useState(false);

    /* =====================================================
       LOCATION STATES
       ===================================================== */

    const [selectedCoordinates, setSelectedCoordinates] =
        useState({ ...emptyCoordinates });

    const [mapCoordinates, setMapCoordinates] =
        useState({ ...emptyCoordinates });

    const [locationLoading, setLocationLoading] =
        useState(false);

    const [
        locatingCurrentLocation,
        setLocatingCurrentLocation
    ] = useState(false);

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

    /* =====================================================
       DERIVED VALUES
       ===================================================== */

    const automaticPriority =
        getReportPriority(category);

    const hasCoordinates =
        validCoordinates(selectedCoordinates);

    const hasUnsavedChanges = Boolean(
        title ||
        category ||
        location ||
        incidentDateTime ||
        description ||
        consentGiven ||
        images.length ||
        hasCoordinates
    );

    const formBusy =
        !canCreateReports ||
        loading ||
        locationLoading ||
        locatingCurrentLocation ||
        showMapModal ||
        showDiscardConfirmation ||
        showSubmittedModal;

    const imageGallery = useMemo(
        () => images.map(image => ({
            src: image.previewUrl,
            alt: image.file.name
        })),
        [images]
    );

    /* =====================================================
       COMPONENT LIFECYCLE
       ===================================================== */

    useEffect(() => {

        mountedRef.current = true;

        return () => {

            mountedRef.current = false;

            locationRequestRef.current += 1;
            reverseRequestRef.current += 1;

            imagesRef.current.forEach(image => {
                URL.revokeObjectURL(image.previewUrl);
            });

            imagesRef.current = [];

        };

    }, []);

    useEffect(() => {
        dirtyRef.current = hasUnsavedChanges;
    }, [hasUnsavedChanges]);

    /* =====================================================
       CHECK BARANGAY ID VERIFICATION
       ===================================================== */

    useEffect(() => {

        let cancelled = false;
        let requestId = 0;

        async function checkVerification() {

            if (submittingRef.current) return;

            const id = ++requestId;

            try {
                const {
                    data: { user },
                    error
                } = await supabase.auth.getUser();

                if (error || !user) {
                    throw error || new Error(
                        "Please log in."
                    );
                }

                const status =
                    await readVerificationStatus(
                        supabase,
                        user.id
                    );

                if (
                    !cancelled &&
                    id === requestId &&
                    !submittingRef.current
                ) {
                    setVerificationStatus(status);
                }

            } catch {

                if (
                    !cancelled &&
                    id === requestId &&
                    !submittingRef.current
                ) {
                    setVerificationStatus("error");
                }

            }
        }

        checkVerification();

        window.addEventListener(
            "focus",
            checkVerification
        );

        const timer = window.setInterval(() => {

            if (document.visibilityState === "visible") {
                checkVerification();
            }

        }, 30000);

        return () => {

            cancelled = true;

            window.removeEventListener(
                "focus",
                checkVerification
            );

            window.clearInterval(timer);

        };

    }, [supabase, verificationRetry]);

    /* =====================================================
       FETCH AUTHENTICATED RESIDENT
       ===================================================== */

    useEffect(() => {

        let cancelled = false;

        async function getUserName() {

            try {
                const {
                    data: { user },
                    error
                } = await supabase.auth.getUser();

                if (error || !user) {
                    throw error || new Error(
                        "Session unavailable."
                    );
                }

                const { data: profile } = await supabase
                    .from("profiles")
                    .select("first_name, last_name")
                    .eq("id", user.id)
                    .maybeSingle();

                const profileName = [
                    profile?.first_name,
                    profile?.last_name
                ]
                    .filter(Boolean)
                    .join(" ")
                    .trim();

                if (!cancelled) {

                    setFullName(
                        profileName ||
                        user.user_metadata?.full_name ||
                        "Resident"
                    );

                }

            } catch {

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

    /* =====================================================
       DISCARD AND NAVIGATION
       ===================================================== */

    function navigateTo(destination) {

        const target = new URL(
            destination,
            window.location.href
        );

        if (target.origin === window.location.origin) {

            router.push(
                target.pathname +
                target.search +
                target.hash
            );

        } else {

            window.location.assign(target.href);

        }
    }

    function requestDiscard(destination = "/resident") {

        if (submittingRef.current) return;

        if (
            savedRef.current ||
            !dirtyRef.current
        ) {

            leaveAllowedRef.current = true;

            navigateTo(destination);

            return;
        }

        pendingDestinationRef.current = destination;

        setShowDiscardConfirmation(true);
    }

    function confirmDiscard() {

        if (submittingRef.current) return;

        leaveAllowedRef.current = true;

        setShowDiscardConfirmation(false);

        navigateTo(pendingDestinationRef.current);
    }

    /* =====================================================
       PROTECT UNSAVED REPORTS
       ===================================================== */

    useEffect(() => {

        function shouldGuard() {
            return (
                !leaveAllowedRef.current &&
                (
                    submittingRef.current ||
                    (
                        !savedRef.current &&
                        dirtyRef.current
                    )
                )
            );
        }

        function beforeUnload(event) {

            if (!shouldGuard()) return;

            event.preventDefault();
            event.returnValue = "";

        }

        function onLinkClick(event) {

            if (
                !shouldGuard() ||
                event.defaultPrevented ||
                event.button !== 0 ||
                event.ctrlKey ||
                event.metaKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const anchor =
                event.target instanceof Element
                    ? event.target.closest("a[href]")
                    : null;

            if (
                !anchor ||
                anchor.hasAttribute("download") ||
                (
                    anchor.target &&
                    anchor.target !== "_self"
                )
            ) {
                return;
            }

            const target = new URL(
                anchor.href,
                window.location.href
            );

            if (!/^https?:$/.test(target.protocol)) {
                return;
            }

            if (
                target.origin === window.location.origin &&
                target.pathname === window.location.pathname &&
                target.search === window.location.search
            ) {
                return;
            }

            event.preventDefault();
            event.stopImmediatePropagation();

            if (submittingRef.current) return;

            pendingDestinationRef.current = target.href;

            setShowDiscardConfirmation(true);

        }

        window.addEventListener(
            "beforeunload",
            beforeUnload
        );

        document.addEventListener(
            "click",
            onLinkClick,
            true
        );

        return () => {

            window.removeEventListener(
                "beforeunload",
                beforeUnload
            );

            document.removeEventListener(
                "click",
                onLinkClick,
                true
            );

        };

    }, []);

    /* =====================================================
       AUTOMATIC ADDRESS SEARCH
       ===================================================== */

    useEffect(() => {

        const query = locationSearchQuery.trim();

        const requestId =
            ++locationRequestRef.current;

        if (
            query.length < 4 ||
            !canCreateReports ||
            loading
        ) {

            setSearchingLocation(false);

            return;
        }

        const controller = new AbortController();

        setSearchingLocation(true);

        let requestTimeout;

        const timer = setTimeout(async () => {

            requestTimeout = setTimeout(
                () => controller.abort(),
                10000
            );

            try {

                const response = await fetch(
                    `/api/geocode?q=${encodeURIComponent(query)}`,
                    {
                        signal: controller.signal,
                        cache: "no-store"
                    }
                );

                const data = await response.json();

                if (
                    controller.signal.aborted ||
                    requestId !== locationRequestRef.current ||
                    !mountedRef.current
                ) {
                    return;
                }

                if (!response.ok) {
                    throw new Error(
                        "Unable to search for locations."
                    );
                }

                const results = (
                    Array.isArray(data.results)
                        ? data.results
                        : []
                ).filter(result =>
                    validCoordinates(result) &&
                    typeof result.location === "string" &&
                    result.location.trim()
                );

                setLocationSuggestions(results);

                if (!results.length) {

                    setSelectedCoordinates({
                        ...emptyCoordinates
                    });

                    setMapCoordinates({
                        ...emptyCoordinates
                    });

                    setLocationSearchError(
                        "No matching location found. You may still submit the written address."
                    );

                    return;
                }

                const coordinates =
                    normalizeCoordinates(results[0]);

                setSelectedCoordinates(coordinates);
                setMapCoordinates(coordinates);

                setLocationConfirmed(false);
                setLocationSearchError("");

            } catch {

                if (
                    requestId !== locationRequestRef.current ||
                    !mountedRef.current
                ) {
                    return;
                }

                setLocationSuggestions([]);

                setLocationSearchError(
                    "Location search is unavailable. You may still submit the written address."
                );

            } finally {

                clearTimeout(requestTimeout);

                if (
                    requestId === locationRequestRef.current &&
                    mountedRef.current
                ) {
                    setSearchingLocation(false);
                }

            }

        }, 800);

        return () => {

            clearTimeout(timer);
            clearTimeout(requestTimeout);

            locationRequestRef.current += 1;

            controller.abort();

        };

    }, [
        locationSearchQuery,
        canCreateReports,
        loading
    ]);

    /* =====================================================
       CLEAR LOCATION SEARCH
       ===================================================== */

    function clearLocationSearch() {

        locationRequestRef.current += 1;

        setLocationSearchQuery("");
        setLocationSuggestions([]);
        setLocationSearchError("");
        setSearchingLocation(false);

    }

    /* =====================================================
       MANUAL LOCATION INPUT
       ===================================================== */

    function handleLocationChange(event) {

        if (submittingRef.current) return;

        const value = event.target.value;

        if (value === location) return;

        locationRequestRef.current += 1;
        reverseRequestRef.current += 1;

        setLocation(value);

        setLocationSuggestions([]);
        setLocationSearchError("");

        setSelectedCoordinates({
            ...emptyCoordinates
        });

        setMapCoordinates({
            ...emptyCoordinates
        });

        setLocationConfirmed(false);

        setSearchingLocation(
            value.trim().length >= 4
        );

        setLocationSearchQuery(value);

    }

    /* =====================================================
       SELECT ADDRESS SUGGESTION
       ===================================================== */

    function handleSelectLocationSuggestion(suggestion) {

        if (
            submittingRef.current ||
            !validCoordinates(suggestion) ||
            !suggestion.location?.trim()
        ) {
            return;
        }

        clearLocationSearch();

        const coordinates =
            normalizeCoordinates(suggestion);

        setLocation(suggestion.location);

        setSelectedCoordinates(coordinates);
        setMapCoordinates(coordinates);

        setLocationConfirmed(true);

    }

    /* =====================================================
       OPEN MAP PICKER
       ===================================================== */

    function handleOpenMap() {

        if (formBusy || submittingRef.current) return;

        clearLocationSearch();

        setMapCoordinates({
            ...selectedCoordinates
        });

        setShowMapModal(true);

    }

    /* =====================================================
       SAVE MAP LOCATION
       ===================================================== */

    async function handleMapSave(coordinates) {

        if (
            submittingRef.current ||
            !validCoordinates(coordinates)
        ) {

            setLocationSearchError(
                "Please select a valid disaster location."
            );

            return;
        }

        clearLocationSearch();

        const newCoordinates =
            normalizeCoordinates(coordinates);

        const { latitude, longitude } =
            newCoordinates;

        const requestId =
            ++reverseRequestRef.current;

        setSelectedCoordinates(newCoordinates);
        setMapCoordinates(newCoordinates);

        setLocationConfirmed(true);
        setShowMapModal(false);
        setLocationLoading(true);

        // Preserve the pin even if reverse geocoding fails.
        const fallbackLocation =
            `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

        setLocation(fallbackLocation);
        setError("");

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            10000
        );

        try {

            const response = await fetch(
                `/api/reverse-geocode?lat=${latitude}&lon=${longitude}`,
                {
                    signal: controller.signal,
                    cache: "no-store"
                }
            );

            const data = await response.json();

            if (
                !mountedRef.current ||
                requestId !== reverseRequestRef.current
            ) {
                return;
            }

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

            setLocation(data.location);

        } catch {

            if (
                mountedRef.current &&
                requestId === reverseRequestRef.current
            ) {

                setLocationSearchError(
                    "The map pin was saved, but its address could not be identified."
                );

            }

        } finally {

            clearTimeout(timeout);

            if (
                mountedRef.current &&
                requestId === reverseRequestRef.current
            ) {
                setLocationLoading(false);
            }

        }
    }

    /* =====================================================
       USE CURRENT LOCATION
       ===================================================== */

    function handleUseCurrentLocation() {

        if (formBusy || submittingRef.current) return;

        if (!navigator.geolocation) {

            setLocationSearchError(
                "Your browser does not support location services."
            );

            return;
        }

        clearLocationSearch();

        setLocatingCurrentLocation(true);

        navigator.geolocation.getCurrentPosition(

            position => {

                if (!mountedRef.current) return;

                const coordinates = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                };

                setLocatingCurrentLocation(false);

                if (!validCoordinates(coordinates)) {

                    setLocationSearchError(
                        "Unable to retrieve a valid current location."
                    );

                    return;
                }

                setMapCoordinates(
                    normalizeCoordinates(coordinates)
                );

                setShowMapModal(true);

            },

            geolocationError => {

                if (!mountedRef.current) return;

                const messages = {
                    1: "Location permission was denied.",
                    2: "Your current location is unavailable.",
                    3: "Location request timed out. Please try again."
                };

                setLocationSearchError(
                    messages[geolocationError.code] ||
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
       HANDLE IMAGE SELECTION
       ===================================================== */

    function handleImageChange(event) {

        if (
            submittingRef.current ||
            !canCreateReports
        ) {

            event.target.value = "";

            return;
        }

        const selectedFiles = Array.from(
            event.target.files || []
        );

        if (!selectedFiles.length) return;

        setError("");

        const remainingSlots = Math.max(
            0,
            MAX_IMAGES - imagesRef.current.length
        );

        if (selectedFiles.length > remainingSlots) {

            setError(
                `You can only upload a maximum of ${MAX_IMAGES} images.`
            );

            event.target.value = "";

            return;
        }

        const validImages = [];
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

        event.target.value = "";

    }

    /* =====================================================
       REMOVE IMAGE
       ===================================================== */

    function removeImage(imageId) {

        if (submittingRef.current) return;

        const image = imagesRef.current.find(
            item => item.id === imageId
        );

        if (image) {
            URL.revokeObjectURL(image.previewUrl);
        }

        const updatedImages =
            imagesRef.current.filter(
                item => item.id !== imageId
            );

        imagesRef.current = updatedImages;

        setImages(updatedImages);
        setError("");

    }

    /* =====================================================
       RESET FORM
       ===================================================== */

    function resetForm() {

        clearLocationSearch();

        reverseRequestRef.current += 1;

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
        setLocationLoading(false);

        imagesRef.current.forEach(image => {
            URL.revokeObjectURL(image.previewUrl);
        });

        imagesRef.current = [];

        setImages([]);

        dirtyRef.current = false;

    }

    /* =====================================================
       SUBMIT DISASTER REPORT
       ===================================================== */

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

        /* -------------------------------------------------
           Validate required information
           ------------------------------------------------- */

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

        if (title.trim().length > 200) {

            setError(
                "Title cannot exceed 200 characters."
            );

            return;
        }

        if (
            !disasterCategories.includes(category) ||
            !automaticPriority
        ) {

            setError(
                "Please select a valid disaster category."
            );

            return;
        }

        if (description.trim().length < 10) {

            setError(
                "Description must contain at least 10 characters."
            );

            return;
        }

        if (!consentGiven) {

            setError(
                "Please agree to the consent statement before submitting."
            );

            return;
        }

        /* -------------------------------------------------
           Validate incident date
           ------------------------------------------------- */

        const incidentDate =
            new Date(incidentDateTime);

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

        /* -------------------------------------------------
           Validate selected attachments
           ------------------------------------------------- */

        if (imagesRef.current.length > MAX_IMAGES) {

            setError(
                `A maximum of ${MAX_IMAGES} images is allowed.`
            );

            return;
        }

        const invalidImage = imagesRef.current.some(
            image =>
                !allowedImageTypes.includes(image.file.type) ||
                image.file.size === 0 ||
                image.file.size > MAX_FILE_SIZE
        );

        if (invalidImage) {

            setError(
                "One or more selected images are invalid. Please review your attachments."
            );

            return;
        }

        /* -------------------------------------------------
           Lock submission and capture form data
           ------------------------------------------------- */

        submittingRef.current = true;

        locationRequestRef.current += 1;

        const submissionImages = [
            ...imagesRef.current
        ];

        const submissionLocation =
            location.trim();

        const submissionCoordinateSnapshot = {
            ...selectedCoordinates
        };

        setSearchingLocation(false);
        setLoading(true);

        let reportId = null;
        let reportCreated = false;
        let insertionAttempted = false;
        let attachmentsSaved = false;

        let verificationFailureStatus = null;

        const uploadedPaths = [];

        try {

            /* =============================================
               STEP 1 — AUTHENTICATE RESIDENT
               ============================================= */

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

            /* =============================================
               STEP 2 — VERIFY LOCATION
               ============================================= */

            const submissionCoordinates =
                await resolveSubmissionCoordinates(
                    submissionLocation,
                    submissionCoordinateSnapshot
                );

            /* =============================================
               STEP 3 — RECHECK BARANGAY ID
               ============================================= */

            const latestVerification =
                await readVerificationStatus(
                    supabase,
                    user.id
                );

            if (latestVerification !== "verified") {

                verificationFailureStatus =
                    latestVerification;

                throw new Error(
                    "Your Proof of Residency is not verified. Your draft has been retained."
                );

            }

            /* =============================================
               STEP 4 — CREATE DISASTER REPORT
               ============================================= */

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

                    location: submissionLocation,

                    latitude:
                        submissionCoordinates.latitude,

                    longitude:
                        submissionCoordinates.longitude,

                    incident_datetime:
                        incidentDate.toISOString(),

                    priority: automaticPriority,
                    status: "pending",
                    consent_given: true
                })
                .select("id")
                .single();

            if (insertError) {

                // Explicit database validation errors indicate
                // that the insertion was rejected.

                if (
                    typeof insertError.code === "string" &&
                    /^(22|23|42)/.test(insertError.code)
                ) {
                    insertionAttempted = false;
                }

                throw insertError;
            }

            reportCreated = true;

            /* =============================================
               STEP 5 — UPLOAD SUPPORTING IMAGES
               ============================================= */

            if (submissionImages.length > 0) {

                const attachmentRecords = [];

                for (const image of submissionImages) {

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

                /* =========================================
                   STEP 6 — SAVE ATTACHMENT RECORDS
                   ========================================= */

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

            /* =============================================
               STEP 7 — SUCCESSFUL SUBMISSION
               ============================================= */

            savedRef.current = true;

            resetForm();

            setShowSubmittedModal(true);

        } catch {

            let insertionUncertain = false;

            /* =============================================
               VERIFY WHETHER REPORT WAS ALREADY CREATED
               ============================================= */

            if (
                !reportCreated &&
                insertionAttempted &&
                reportId
            ) {

                try {

                    const {
                        data: existingReport,
                        error: verificationError
                    } = await supabase
                        .from("reports")
                        .select("id")
                        .eq("id", reportId)
                        .maybeSingle();

                    if (
                        !verificationError &&
                        existingReport
                    ) {

                        reportCreated = true;

                    } else {

                        insertionUncertain = true;

                    }

                } catch {

                    insertionUncertain = true;

                }

            }

            /* =============================================
               CLEAN UP ONLY UNLINKED UPLOADED IMAGES
               ============================================= */

            if (
                uploadedPaths.length > 0 &&
                !attachmentsSaved &&
                reportId
            ) {

                try {

                    const {
                        data: savedAttachments,
                        error: attachmentCheckError
                    } = await supabase
                        .from("report_attachments")
                        .select("file_url")
                        .eq("report_id", reportId)
                        .in("file_url", uploadedPaths);

                    if (!attachmentCheckError) {

                        const linkedPaths = new Set(
                            (savedAttachments || []).map(
                                item => item.file_url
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

                                console.warn(
                                    "Attachment cleanup could not be completed."
                                );

                            }

                        }

                    }

                } catch {

                    console.warn(
                        "Attachment cleanup could not be verified."
                    );

                }

            }

            /* =============================================
               HANDLE SUBMISSION OUTCOME
               ============================================= */

            if (reportCreated) {

                savedRef.current = true;

                resetForm();

                setSubmissionBlocked(true);

                setSuccess(
                    "Your disaster report was submitted successfully."
                );

                setError(
                    submissionImages.length > 0
                        ? "Some supporting images could not be saved or confirmed. Please check your report history instead of submitting again."
                        : "Your report was created. Please check your report history to confirm its details."
                );

            } else if (insertionUncertain) {

                setSubmissionBlocked(true);

                setError(
                    "Your submission could not be verified. Please check your report history before submitting again."
                );

            } else if (verificationFailureStatus) {

                setVerificationStatus(
                    verificationFailureStatus
                );

                setError(
                    "Your Proof of Residency must be verified before submitting. Your draft has been retained."
                );

            } else {

                setError(
                    "Unable to submit your disaster report. Your entered information has been retained. Please try again."
                );

            }

        } finally {

            submittingRef.current = false;

            setLoading(false);

        }

    }

    /* =====================================================
       VERIFICATION GATE
       ===================================================== */

    if (!canCreateReports) {

        return (
            <main className="resident-verification-gate">

                <VerificationNotice
                    status={verificationStatus}
                    onRetry={() =>
                        setVerificationRetry(
                            value => value + 1
                        )
                    }
                />

                {hasUnsavedChanges && (

                    <p role="status">
                        Your unfinished disaster report is
                        retained while you remain on this page.
                    </p>

                )}

                <button
                    type="button"
                    className="resident-verification-home"
                    onClick={() =>
                        requestDiscard("/resident")
                    }
                >
                    Return to Home
                </button>

                <DiscardCreationModal
                    isOpen={showDiscardConfirmation}
                    onCancel={() =>
                        setShowDiscardConfirmation(false)
                    }
                    onConfirm={confirmDiscard}
                />

            </main>
        );
    }

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <main>

            <div className="LeftSidePanel-container">

                <form
                    onSubmit={handleSubmit}
                    className="resident-creation-form"
                    aria-busy={loading}
                >

                    {/* =====================================
                       LEFT COLUMN
                       ===================================== */}

                    <div className="resident-creation-left">

                        {/* Header */}

                        <div className="Disaster-header">

                            <button
                                type="button"
                                className="Disaster-back-bttn"
                                aria-label="Return to Resident Home"
                                onClick={() =>
                                    requestDiscard("/resident")
                                }
                                disabled={formBusy}
                            >
                                Back
                            </button>

                            <h1>Disaster Details</h1>

                            <p>
                                Tell us about the disaster
                                you&apos;d like to report,
                                {" "}{fullName || "Resident"}.
                            </p>

                        </div>

                        {/* Title */}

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

                        {/* Category */}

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

                            {category && (

                                <div className="resident-automatic-priority">

                                    <span>Priority:</span>

                                    <ReportPriority
                                        category={category}
                                    />

                                </div>

                            )}

                        </div>

                        {/* Disaster Location */}

                        <div className="Disaster-location-container resident-location-search">

                            <p className="resident-location-note">

                                <strong>Note:</strong> Type the
                                disaster address or select a
                                location on the map.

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
                                    aria-describedby="disaster-location-feedback"
                                    disabled={
                                        loading ||
                                        locationLoading ||
                                        locatingCurrentLocation ||
                                        showMapModal
                                    }
                                    required
                                />

                                {searchingLocation && (

                                    <span
                                        className="resident-location-spinner"
                                        aria-hidden="true"
                                    />

                                )}

                                {locationConfirmed &&
                                    !searchingLocation &&
                                    !locationLoading && (

                                        <FontAwesomeIcon
                                            icon={faCircleCheck}
                                            className="resident-location-confirmed-icon"
                                            aria-hidden="true"
                                        />

                                    )}

                            </div>

                            {/* Address Suggestions */}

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
                                                    aria-hidden="true"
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
                                id="disaster-location-feedback"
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
                                        {locationSearchError}
                                    </small>

                                ) : locationConfirmed ? (

                                    <small className="resident-location-confirmed">

                                        <FontAwesomeIcon
                                            icon={faCircleCheck}
                                            aria-hidden="true"
                                        />

                                        {" "}Location confirmed.

                                    </small>

                                ) : location.trim() ? (

                                    <small>
                                        You may submit the written address.
                                        A matching map location will be saved
                                        automatically when available.
                                    </small>

                                ) : (

                                    <small>
                                        Enter an address. Suggestions
                                        and map pins are optional.
                                    </small>

                                )}

                            </div>

                        </div>

                        {/* Incident Date and Time */}

                        <div className="Disaster-time&date-container">

                            <label htmlFor="Disaster-time">
                                Time &amp; Date
                            </label>

                            <input
                                id="Disaster-time"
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

                        {/* Description */}

                        <div className="Disaster-Description-Container">

                            <label htmlFor="Disaster-description">
                                Description
                            </label>

                            <textarea
                                id="Disaster-description"
                                placeholder="Provide a detailed description of the disaster."
                                value={description}
                                onChange={event =>
                                    setDescription(
                                        event.target.value
                                    )
                                }
                                minLength={10}
                                disabled={loading}
                                required
                            />

                            <p>
                                Minimum of 10 characters. Please be
                                specific to help us understand the
                                situation and respond appropriately.
                            </p>

                        </div>

                    </div>

                    {/* =====================================
                       RIGHT COLUMN
                       ===================================== */}

                    <div className="resident-creation-right">

                        {/* Supporting Images */}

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

                                                    <ReportPhoto
                                                        src={image.previewUrl}
                                                        alt={image.file.name}
                                                        gallery={imageGallery}
                                                    />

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
                                JPG, PNG, or WebP.
                                Maximum of 5 images, 5 MB each.
                            </p>

                        </div>

                        {/* Map Preview */}

                        <div className="Disaster-map-container">

                            <button
                                type="button"
                                className="Disaster-map-preview"
                                aria-label="Select disaster location on the map"
                                onClick={handleOpenMap}
                                disabled={formBusy}
                            >

                                <MapPreviewWrapper
                                    latitude={selectedCoordinates.latitude}
                                    longitude={selectedCoordinates.longitude}
                                />

                                <div className="Disaster-map-overlay">

                                    <span>
                                        {hasCoordinates
                                            ? "Change Pinned Location"
                                            : "Select Location on Map"}
                                    </span>

                                </div>

                            </button>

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

                        {/* Current Location */}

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

                        {/* Consent Declaration */}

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

                        {/* Error Message */}

                        {error && (

                            <p
                                className="error-message"
                                role="alert"
                            >
                                {error}
                            </p>

                        )}

                        {/* Success Message */}

                        {success && (

                            <p
                                className="success-message"
                                role="status"
                            >
                                {success}
                            </p>

                        )}

                        {/* Submit Button */}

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
                                onClick={() =>
                                    requestDiscard("/resident")
                                }
                            >
                                Return to Home
                            </button>

                        )}

                    </div>

                </form>

            </div>

            {/* =============================================
               REPORT SUBMITTED MODAL
               ============================================= */}

            <ReportSubmittedModal
                isOpen={showSubmittedModal}
                onClose={() => {

                    leaveAllowedRef.current = true;

                    router.push("/resident");

                }}
            />

            {/* =============================================
               DISCARD CONFIRMATION MODAL
               ============================================= */}

            <DiscardCreationModal
                isOpen={showDiscardConfirmation}
                onCancel={() =>
                    setShowDiscardConfirmation(false)
                }
                onConfirm={confirmDiscard}
            />

            {/* =============================================
               MAP MODAL
               ============================================= */}

            <MapModal
                isOpen={showMapModal}
                onClose={() => {

                    setMapCoordinates({
                        ...selectedCoordinates
                    });

                    setShowMapModal(false);

                }}
                latitude={mapCoordinates.latitude}
                longitude={mapCoordinates.longitude}
                onSave={handleMapSave}
                readOnly={false}
            />

        </main>
    );
}