"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import useScrollLock from "@/hooks/useScrollLock";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faShieldHalved,
    faXmark,
    faCircleCheck,
    faCircleExclamation,
    faMobileScreenButton,
    faSpinner,
    faCopy,
    faTrash,
    faPlus,
    faArrowLeft
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   CONSTANTS AND UTILITIES
   ========================================================= */

const ISSUER = "Tugon't Agapay";
const MAX_DEVICE_NAME_LENGTH = 50;

function validCode(value) {
    return /^\d{6}$/.test(value);
}

function cleanCode(value) {
    return value.replace(/\D/g, "").slice(0, 6);
}

function verifiedFactors(data) {
    return (data?.totp || []).filter(
        factor => factor.status === "verified"
    );
}

function getErrorMessage(error) {
    switch (error?.code) {

        case "mfa_verification_failed":
            return "Incorrect verification code. Enter a new code from your authenticator.";

        case "mfa_challenge_expired":
            return "The verification challenge has expired. Please try again.";

        case "over_request_rate_limit":
            return "Too many requests. Please wait before trying again.";

        case "mfa_factor_name_conflict":
            return "An authenticator with this name already exists.";

        case "mfa_factor_not_found":
            return "This authenticator is no longer available. Reopen the window to refresh your devices.";

        case "mfa_factor_name_too_long":
            return "The authenticator name is too long.";

        case "mfa_max_enrolled_factors_reached":
            return "Your account has reached its authenticator limit.";

        case "insufficient_aal":
            return "Additional account authentication is required.";

        case "session_expired":
        case "session_not_found":
        case "refresh_token_not_found":
            return "Your session has expired. Please log in again.";

        default:
            return "Unable to complete the authentication request. Please try again.";
    }
}

/* =========================================================
   UNIVERSAL TWO-FACTOR AUTHENTICATION MODAL
   ========================================================= */

export default function TwoFactorAuth({
    isOpen,
    onClose,
    onStatusChange,
    role = "resident"
}) {
    const supabase = useMemo(
        () => createClient(),
        []
    );

    const modalRef = useRef(null);
    const busyRef = useRef(false);
    const requestRef = useRef(0);

    const statusCallback = useRef(onStatusChange);

    const enrollmentRef = useRef(null);

    // Shared background scroll protection.
    useScrollLock(isOpen);

    useEffect(() => {
        statusCallback.current = onStatusChange;
    }, [onStatusChange]);

    /* =====================================================
       GENERAL STATES
       ===================================================== */

    const [stage, setStage] = useState("overview");
    const [factors, setFactors] = useState([]);

    const [loading, setLoading] = useState(true);

    const [factorsLoaded, setFactorsLoaded] =
        useState(false);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    /* =====================================================
       ENROLLMENT STATES
       ===================================================== */

    const [factorId, setFactorId] = useState("");
    const [qrCode, setQrCode] = useState("");
    const [secret, setSecret] = useState("");

    const [showSecret, setShowSecret] =
        useState(false);

    const [verificationCode, setVerificationCode] =
        useState("");

    const [deviceName, setDeviceName] =
        useState("");

    /* =====================================================
       REMOVAL STATES
       ===================================================== */

    const [selectedFactor, setSelectedFactor] =
        useState(null);

    const [authorizationFactor, setAuthorizationFactor] =
        useState("");

    const [successType, setSuccessType] =
        useState("enabled");

    /* =====================================================
       DERIVED VALUES
       ===================================================== */

    const isEnabled = factors.length > 0;

    const theme =
        role === "admin" || role === "super_admin"
            ? "TwoFactorAuth-admin"
            : "TwoFactorAuth-resident";

    /* =====================================================
       REQUEST LIFECYCLE
       ===================================================== */

    function isCurrentRequest(requestId) {
        return requestRef.current === requestId;
    }

    /* =====================================================
       CLEAR SENSITIVE ENROLLMENT DATA
       ===================================================== */

    function clearEnrollment() {
        enrollmentRef.current = null;

        setFactorId("");
        setQrCode("");
        setSecret("");
        setShowSecret(false);
        setVerificationCode("");
        setDeviceName("");
    }

    function clearRemoval() {
        setSelectedFactor(null);
        setAuthorizationFactor("");
        setVerificationCode("");
    }

    /* =====================================================
       LOAD AUTHENTICATORS WHEN MODAL OPENS
       ===================================================== */

    useEffect(() => {
        const requestId = ++requestRef.current;

        if (!isOpen) {
            busyRef.current = false;

            setFactorId("");
            setQrCode("");
            setSecret("");
            setShowSecret(false);
            setVerificationCode("");
            setDeviceName("");

            setSelectedFactor(null);
            setAuthorizationFactor("");

            enrollmentRef.current = null;

            return;
        }

        setStage("overview");

        setError("");
        setMessage("");

        setFactorId("");
        setQrCode("");
        setSecret("");
        setShowSecret(false);
        setVerificationCode("");
        setDeviceName("");

        setSelectedFactor(null);
        setAuthorizationFactor("");

        setFactors([]);
        setFactorsLoaded(false);
        setLoading(true);

        enrollmentRef.current = null;
        busyRef.current = true;

        async function loadFactors() {
            try {
                const { data, error } =
                    await supabase.auth.mfa.listFactors();

                if (error) throw error;

                if (requestId !== requestRef.current) {
                    return;
                }

                const devices = verifiedFactors(data);

                setFactors(devices);
                setFactorsLoaded(true);

                statusCallback.current?.(
                    devices.length > 0
                );

            } catch (err) {
                if (requestId === requestRef.current) {
                    setFactorsLoaded(false);

                    setError(
                        "Unable to load your connected authenticators. Please try again."
                    );

                    statusCallback.current?.(null);
                }

            } finally {
                if (requestId === requestRef.current) {
                    setLoading(false);
                    busyRef.current = false;
                }
            }
        }

        loadFactors();

        return () => {
            requestRef.current += 1;
        };

    }, [isOpen, supabase]);

    /* =====================================================
       FOCUS MANAGEMENT
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        const previousFocus =
            document.activeElement;

        modalRef.current?.focus();

        return () => {
            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };

    }, [isOpen]);

    /* Focus newly displayed stages. */

    useEffect(() => {
        if (!isOpen || loading) return;

        modalRef.current?.focus();

    }, [isOpen, stage, loading]);

    /* =====================================================
       SHARED ASYNCHRONOUS OPERATION HANDLER
       ===================================================== */

    async function runAction(action) {
        if (!isOpen || busyRef.current) return;

        busyRef.current = true;

        const requestId =
            ++requestRef.current;

        setLoading(true);
        setError("");
        setMessage("");

        try {
            await action(requestId);

        } catch (err) {
            if (isCurrentRequest(requestId)) {
                setError(getErrorMessage(err));
            }

        } finally {
            if (isCurrentRequest(requestId)) {
                setLoading(false);
                busyRef.current = false;
            }
        }
    }

    /* =====================================================
       REFRESH AUTHENTICATOR STATUS
       ===================================================== */

    async function refreshFactors(requestId) {
        const { data, error } =
            await supabase.auth.mfa.listFactors();

        if (!isCurrentRequest(requestId)) {
            return null;
        }

        if (error) {
            setFactorsLoaded(false);
            statusCallback.current?.(null);

            throw error;
        }

        const devices = verifiedFactors(data);

        setFactors(devices);
        setFactorsLoaded(true);

        statusCallback.current?.(
            devices.length > 0
        );

        return devices;
    }

    function handleRetry() {
        runAction(async requestId => {
            await refreshFactors(requestId);
        });
    }

    /* =====================================================
       PREPARE AUTHENTICATOR SETUP
       ===================================================== */

    function handleSetup() {
        if (
            busyRef.current ||
            !factorsLoaded
        ) {
            return;
        }

        clearEnrollment();

        setError("");
        setMessage("");
        setStage("setup");
    }

    /* =====================================================
       START AUTHENTICATOR ENROLLMENT
       ===================================================== */

    function handleEnroll() {
        if (
            busyRef.current ||
            !factorsLoaded
        ) {
            return;
        }

        const friendlyName = deviceName.trim();

        if (!friendlyName) {
            setError(
                "Please enter a name for your authenticator."
            );

            return;
        }

        if (
            friendlyName.length >
            MAX_DEVICE_NAME_LENGTH
        ) {
            setError(
                `Authenticator names cannot exceed ${MAX_DEVICE_NAME_LENGTH} characters.`
            );

            return;
        }

        runAction(async requestId => {

            /* =============================================
               STEP 1 — LOAD EXISTING AUTHENTICATORS
               ============================================= */

            const {
                data: existing,
                error: listError
            } = await supabase.auth.mfa.listFactors();

            if (!isCurrentRequest(requestId)) return;

            if (listError) throw listError;

            const existingFactors =
                existing?.all || [];

            /* Do not create a duplicate verified device. */

            const duplicateName = existingFactors.some(
                factor =>
                    factor.status === "verified" &&
                    factor.friendly_name?.trim().toLowerCase() ===
                        friendlyName.toLowerCase()
            );

            if (duplicateName) {
                setError(
                    "An authenticator with this name already exists."
                );

                return;
            }

            /* =============================================
               STEP 2 — REMOVE UNFINISHED SAME-NAME SETUP
               ============================================= */

            const unfinishedFactors =
                existingFactors.filter(
                    factor =>
                        factor.factor_type === "totp" &&
                        factor.status === "unverified" &&
                        factor.friendly_name === friendlyName
                );

            for (const factor of unfinishedFactors) {
                const {
                    error: cleanupError
                } = await supabase.auth.mfa.unenroll({
                    factorId: factor.id
                });

                if (!isCurrentRequest(requestId)) return;

                if (cleanupError) throw cleanupError;
            }

            /* =============================================
               STEP 3 — CREATE AUTHENTICATOR
               ============================================= */

            const {
                data,
                error: enrollError
            } = await supabase.auth.mfa.enroll({
                factorType: "totp",
                friendlyName,
                issuer: ISSUER
            });

            if (!isCurrentRequest(requestId)) return;

            if (enrollError) throw enrollError;

            if (
                !data?.id ||
                !data?.totp?.qr_code ||
                !data?.totp?.secret
            ) {
                setError(
                    "Authenticator setup could not be confirmed. Please try again."
                );

                return;
            }

            enrollmentRef.current = {
                id: data.id
            };

            setFactorId(data.id);
            setQrCode(data.totp.qr_code);
            setSecret(data.totp.secret);

            setShowSecret(false);
            setVerificationCode("");

            setStage("enrollment");
        });
    }

    /* =====================================================
       VERIFY AND ENABLE AUTHENTICATOR
       ===================================================== */

    function handleVerifyEnrollment(event) {
        event.preventDefault();

        if (busyRef.current) return;

        if (
            !factorId ||
            enrollmentRef.current?.id !== factorId
        ) {
            setError(
                "Authenticator enrollment is unavailable. Please restart setup."
            );

            return;
        }

        if (!validCode(verificationCode)) {
            setError(
                "Please enter a valid six-digit verification code."
            );

            return;
        }

        const pendingFactorId = factorId;
        const code = verificationCode;

        runAction(async requestId => {

            const {
                error: verifyError
            } = await supabase.auth.mfa.challengeAndVerify({
                factorId: pendingFactorId,
                code
            });

            if (!isCurrentRequest(requestId)) return;

            if (verifyError) {
                setVerificationCode("");

                throw verifyError;
            }

            /* Verification succeeded. Clear the setup key. */

            clearEnrollment();

            statusCallback.current?.(true);

            setSuccessType("enabled");
            setStage("success");

            try {
                await refreshFactors(requestId);

            } catch {
                if (isCurrentRequest(requestId)) {
                    setMessage(
                        "Your authenticator was enabled, but the device list could not be refreshed. Reopen this window to refresh it."
                    );
                }
            }
        });
    }

    /* =====================================================
       COPY MANUAL SETUP KEY
       ===================================================== */

    async function handleCopySecret() {
        if (
            busyRef.current ||
            !secret ||
            !showSecret
        ) {
            return;
        }

        const requestId = requestRef.current;

        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error(
                    "Clipboard unavailable."
                );
            }

            await navigator.clipboard.writeText(secret);

            if (isCurrentRequest(requestId)) {
                setError("");

                setMessage(
                    "Setup key copied. Keep this key private."
                );
            }

        } catch {
            if (isCurrentRequest(requestId)) {
                setError(
                    "Unable to copy the setup key. Please copy it manually."
                );
            }
        }
    }

    /* =====================================================
       CLEAN UP UNFINISHED ENROLLMENT
       ===================================================== */

    async function cancelPendingEnrollment(requestId) {
        const pendingId =
            enrollmentRef.current?.id;

        if (!pendingId) {
            clearEnrollment();

            return true;
        }

        /*
         * Verify that the factor is still unverified before
         * deleting it. A previous verification request might
         * have succeeded despite a lost response.
         */

        const {
            data,
            error: listError
        } = await supabase.auth.mfa.listFactors();

        if (!isCurrentRequest(requestId)) return false;

        if (listError) throw listError;

        const existingFactor =
            (data?.all || []).find(
                factor => factor.id === pendingId
            );

        if (
            existingFactor &&
            existingFactor.status === "verified"
        ) {
            clearEnrollment();

            const devices = verifiedFactors(data);

            setFactors(devices);
            setFactorsLoaded(true);

            statusCallback.current?.(
                devices.length > 0
            );

            setMessage(
                "This authenticator is already verified and was not removed."
            );

            return true;
        }

        if (
            existingFactor &&
            existingFactor.status !== "unverified"
        ) {
            setError(
                "The authenticator status could not be safely determined. No device was removed."
            );

            return false;
        }

        if (existingFactor) {
            const {
                error: cancelError
            } = await supabase.auth.mfa.unenroll({
                factorId: pendingId
            });

            if (!isCurrentRequest(requestId)) return false;

            if (cancelError) throw cancelError;
        }

        clearEnrollment();

        return true;
    }

    /* =====================================================
       CANCEL UNFINISHED SETUP
       ===================================================== */

    function handleCancelEnrollment() {
        if (busyRef.current) return;

        runAction(async requestId => {
            const cancelled =
                await cancelPendingEnrollment(
                    requestId
                );

            if (
                !cancelled ||
                !isCurrentRequest(requestId)
            ) {
                return;
            }

            setStage("overview");

            try {
                await refreshFactors(requestId);

            } catch {
                if (isCurrentRequest(requestId)) {
                    setError(
                        "Unable to refresh your authenticator list. Please try again."
                    );
                }
            }
        });
    }

    /* =====================================================
       SELECT AUTHENTICATOR FOR REMOVAL
       ===================================================== */

    function handleSelectRemoval(factor) {
        if (
            busyRef.current ||
            !factorsLoaded ||
            !factor?.id ||
            !factors.some(
                item => item.id === factor.id
            )
        ) {
            return;
        }

        setSelectedFactor(factor);

        setAuthorizationFactor(factor.id);
        setVerificationCode("");

        setError("");
        setMessage("");

        setStage("remove");
    }

    /* =====================================================
       VERIFY AND REMOVE AUTHENTICATOR
       ===================================================== */

    function handleRemoveFactor(event) {
        event.preventDefault();

        if (busyRef.current) return;

        if (
            !selectedFactor?.id ||
            !authorizationFactor
        ) {
            setError(
                "Please select an authenticator."
            );

            return;
        }

        if (!validCode(verificationCode)) {
            setError(
                "Please enter your six-digit authenticator code."
            );

            return;
        }

        const targetId = selectedFactor.id;
        const authorizationId = authorizationFactor;
        const code = verificationCode;

        runAction(async requestId => {

            /* =============================================
               STEP 1 — VERIFY CURRENT AUTHENTICATORS
               ============================================= */

            const devices =
                await refreshFactors(requestId);

            if (
                !isCurrentRequest(requestId) ||
                !devices
            ) {
                return;
            }

            const targetExists = devices.some(
                factor => factor.id === targetId
            );

            const authorizationExists = devices.some(
                factor => factor.id === authorizationId
            );

            if (!targetExists) {
                clearRemoval();

                setStage("overview");

                setMessage(
                    "The selected authenticator is no longer connected."
                );

                return;
            }

            if (!authorizationExists) {
                clearRemoval();

                setStage("overview");

                setError(
                    "The verification device is no longer available. Please select an authenticator again."
                );

                return;
            }

            /* =============================================
               STEP 2 — REQUIRE FRESH MFA VERIFICATION
               ============================================= */

            const {
                error: verifyError
            } = await supabase.auth.mfa.challengeAndVerify({
                factorId: authorizationId,
                code
            });

            if (!isCurrentRequest(requestId)) return;

            if (verifyError) {
                setVerificationCode("");

                throw verifyError;
            }

            /* =============================================
               STEP 3 — REMOVE SELECTED AUTHENTICATOR
               ============================================= */

            const {
                error: removeError
            } = await supabase.auth.mfa.unenroll({
                factorId: targetId
            });

            if (!isCurrentRequest(requestId)) return;

            if (removeError) {
                setVerificationCode("");

                /*
                 * The request may have failed after the
                 * authenticator was already removed.
                 */

                try {
                    await refreshFactors(requestId);

                } catch {
                    if (isCurrentRequest(requestId)) {
                        setFactorsLoaded(false);
                    }
                }

                if (!isCurrentRequest(requestId)) return;

                clearRemoval();
                setStage("overview");

                setError(
                    "The removal request could not be confirmed. Review your current authenticator list."
                );

                return;
            }

            /* =============================================
               STEP 4 — UPDATE LOCAL AUTHENTICATOR STATUS
               ============================================= */

            const remainingFactors =
                devices.filter(
                    factor => factor.id !== targetId
                );

            setFactors(remainingFactors);

            statusCallback.current?.(
                remainingFactors.length > 0
            );

            clearRemoval();

            setSuccessType("removed");
            setStage("success");

            /* =============================================
               STEP 5 — REFRESH AUTHENTICATION SESSION
               ============================================= */

            try {
                const {
                    error: refreshError
                } = await supabase.auth.refreshSession();

                if (!isCurrentRequest(requestId)) return;

                if (refreshError) throw refreshError;

            } catch {
                if (isCurrentRequest(requestId)) {
                    setMessage(
                        "The authenticator was removed. Please sign in again to refresh your authentication session."
                    );
                }

                return;
            }

            /* =============================================
               STEP 6 — REFRESH CONNECTED DEVICES
               ============================================= */

            try {
                await refreshFactors(requestId);

            } catch {
                if (isCurrentRequest(requestId)) {
                    setMessage(
                        "The authenticator was removed, but the device list could not be refreshed."
                    );
                }
            }
        });
    }

    /* =====================================================
       CLOSE MODAL
       ===================================================== */

    function handleClose() {
        if (busyRef.current) return;

        if (enrollmentRef.current?.id) {
            runAction(async requestId => {
                const cancelled =
                    await cancelPendingEnrollment(
                        requestId
                    );

                if (
                    !cancelled ||
                    !isCurrentRequest(requestId)
                ) {
                    return;
                }

                clearEnrollment();
                clearRemoval();

                onClose?.();
            });

            return;
        }

        requestRef.current += 1;

        clearEnrollment();
        clearRemoval();

        setError("");
        setMessage("");

        onClose?.();
    }

    /* =====================================================
       RETURN TO AUTHENTICATOR OVERVIEW
       ===================================================== */

    function handleBack() {
        if (busyRef.current) return;

        if (enrollmentRef.current?.id) {
            handleCancelEnrollment();

            return;
        }

        clearEnrollment();
        clearRemoval();

        setError("");
        setMessage("");

        setStage("overview");

        if (!factorsLoaded) {
            handleRetry();
        }
    }

    /* =====================================================
       KEYBOARD ACCESSIBILITY
       ===================================================== */

    function handleKeyDown(event) {
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();

            handleClose();

            return;
        }

        if (event.key !== "Tab") return;

        const focusableElements = Array.from(
            modalRef.current?.querySelectorAll(
                [
                    "button:not([disabled])",
                    'input:not([disabled]):not([type="hidden"])',
                    "select:not([disabled])",
                    "a[href]",
                    '[tabindex="0"]'
                ].join(", ")
            ) || []
        ).filter(
            element =>
                element.getClientRects().length > 0
        );

        if (!focusableElements.length) {
            event.preventDefault();

            modalRef.current?.focus();

            return;
        }

        const firstElement =
            focusableElements[0];

        const lastElement =
            focusableElements[
                focusableElements.length - 1
            ];

        const activeElement =
            document.activeElement;

        const focusIsOutside =
            !focusableElements.includes(
                activeElement
            );

        if (
            event.shiftKey &&
            (
                activeElement === firstElement ||
                focusIsOutside
            )
        ) {
            event.preventDefault();

            lastElement.focus();

        } else if (
            !event.shiftKey &&
            (
                activeElement === lastElement ||
                focusIsOutside
            )
        ) {
            event.preventDefault();

            firstElement.focus();
        }
    }

    /* =====================================================
       HIDE CLOSED MODAL
       ===================================================== */

    if (
        !isOpen ||
        typeof document === "undefined"
    ) {
        return null;
    }

    /* =====================================================
       MODAL INTERFACE
       ===================================================== */

    return createPortal(
        <div
            className={`TwoFactorAuth-overlay ${theme}`}
            onClick={event => {
                if (
                    event.target === event.currentTarget
                ) {
                    handleClose();
                }
            }}
        >

            <div
                ref={modalRef}
                className="TwoFactorAuth-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="TwoFactorAuth-title"
                aria-busy={loading}
                tabIndex={-1}
                onKeyDown={handleKeyDown}
            >

                {/* =========================================
                   HEADER
                   ========================================= */}

                <div className="TwoFactorAuth-header">

                    <div className="TwoFactorAuth-heading">

                        <FontAwesomeIcon
                            icon={faShieldHalved}
                            aria-hidden="true"
                        />

                        <h2 id="TwoFactorAuth-title">
                            Two-Factor Authentication
                        </h2>

                    </div>

                    <button
                        type="button"
                        className="TwoFactorAuth-close"
                        onClick={handleClose}
                        disabled={loading}
                        aria-label="Close two-factor authentication"
                    >
                        <FontAwesomeIcon
                            icon={faXmark}
                            aria-hidden="true"
                        />
                    </button>

                </div>

                {/* =========================================
                   FEEDBACK MESSAGES
                   ========================================= */}

                {error && (

                    <div
                        className="TwoFactorAuth-error"
                        role="alert"
                    >

                        <FontAwesomeIcon
                            icon={faCircleExclamation}
                            aria-hidden="true"
                        />

                        <span>{error}</span>

                    </div>

                )}

                {message && (

                    <div
                        className="TwoFactorAuth-message"
                        role="status"
                    >
                        {message}
                    </div>

                )}

                {/* =========================================
                   OVERVIEW STAGE
                   ========================================= */}

                {stage === "overview" && (

                    <>

                        <p className="TwoFactorAuth-description">
                            Add an extra layer of protection
                            to your account by connecting
                            an authenticator application.
                        </p>

                        {loading ? (

                            <div
                                className="TwoFactorAuth-loading"
                                role="status"
                            >

                                <FontAwesomeIcon
                                    icon={faSpinner}
                                    spin
                                    aria-hidden="true"
                                />

                                <span>
                                    Loading authenticators...
                                </span>

                            </div>

                        ) : !factorsLoaded ? (

                            <>

                                <div className="TwoFactorAuth-status">

                                    <FontAwesomeIcon
                                        icon={faShieldHalved}
                                        aria-hidden="true"
                                    />

                                    <div>

                                        <strong>
                                            Authentication Status
                                        </strong>

                                        <p>
                                            Unable to verify your
                                            authentication status.
                                        </p>

                                    </div>

                                    <span className="TwoFactorAuth-badge">
                                        Unknown
                                    </span>

                                </div>

                                <button
                                    type="button"
                                    className="TwoFactorAuth-primary"
                                    onClick={handleRetry}
                                >
                                    Retry
                                </button>

                            </>

                        ) : (

                            <>

                                {/* Authentication Status */}

                                <div className="TwoFactorAuth-status">

                                    <FontAwesomeIcon
                                        icon={faShieldHalved}
                                        aria-hidden="true"
                                    />

                                    <div>

                                        <strong>
                                            Authentication Status
                                        </strong>

                                        <p>
                                            {isEnabled
                                                ? "Authenticator connected"
                                                : "No authenticator connected"}
                                        </p>

                                    </div>

                                    <span
                                        className={`TwoFactorAuth-badge ${
                                            isEnabled
                                                ? "enabled"
                                                : "disabled"
                                        }`}
                                    >
                                        {isEnabled
                                            ? "Enabled"
                                            : "Disabled"}
                                    </span>

                                </div>

                                {/* Connected Devices */}

                                {isEnabled && (

                                    <div className="TwoFactorAuth-devices">

                                        <h3>
                                            Connected Authenticators
                                        </h3>

                                        {factors.map(factor => (

                                            <div
                                                key={factor.id}
                                                className="TwoFactorAuth-device"
                                            >

                                                <FontAwesomeIcon
                                                    icon={faMobileScreenButton}
                                                    aria-hidden="true"
                                                />

                                                <div className="TwoFactorAuth-device-info">

                                                    <strong>
                                                        {factor.friendly_name ||
                                                            "Authenticator"}
                                                    </strong>

                                                    <small>
                                                        Verified device
                                                    </small>

                                                </div>

                                                <button
                                                    type="button"
                                                    className="TwoFactorAuth-remove"
                                                    onClick={() =>
                                                        handleSelectRemoval(
                                                            factor
                                                        )
                                                    }
                                                    disabled={loading}
                                                    aria-label={`Remove ${
                                                        factor.friendly_name ||
                                                        "authenticator"
                                                    }`}
                                                >
                                                    <FontAwesomeIcon
                                                        icon={faTrash}
                                                        aria-hidden="true"
                                                    />
                                                </button>

                                            </div>

                                        ))}

                                    </div>

                                )}

                                {/* Setup Instructions */}

                                <div className="TwoFactorAuth-instructions">

                                    <h3>How to set up</h3>

                                    <p>
                                        1. Install Google Authenticator
                                        or Microsoft Authenticator.
                                    </p>

                                    <p>
                                        2. Scan the generated QR code.
                                    </p>

                                    <p>
                                        3. Enter your six-digit code
                                        to activate authentication.
                                    </p>

                                </div>

                                <button
                                    type="button"
                                    className="TwoFactorAuth-primary"
                                    onClick={handleSetup}
                                    disabled={loading}
                                >

                                    <FontAwesomeIcon
                                        icon={faPlus}
                                        aria-hidden="true"
                                    />

                                    {isEnabled
                                        ? "Add Authenticator"
                                        : "Enable Two-Factor Authentication"}

                                </button>

                            </>

                        )}

                    </>

                )}

                {/* =========================================
                   AUTHENTICATOR NAME STAGE
                   ========================================= */}

                {stage === "setup" && (

                    <>

                        <p className="TwoFactorAuth-description">
                            Give your authenticator a name
                            so you can identify it later.
                        </p>

                        <div className="TwoFactorAuth-field">

                            <label htmlFor="mfa-device-name">
                                Authenticator Name
                            </label>

                            <input
                                id="mfa-device-name"
                                type="text"
                                placeholder="e.g. My Phone"
                                maxLength={MAX_DEVICE_NAME_LENGTH}
                                value={deviceName}
                                disabled={loading}
                                autoComplete="off"
                                onChange={event =>
                                    setDeviceName(
                                        event.target.value
                                    )
                                }
                                onKeyDown={event => {
                                    if (event.key === "Enter") {
                                        event.preventDefault();

                                        handleEnroll();
                                    }
                                }}
                            />

                        </div>

                        <div className="TwoFactorAuth-footer">

                            <button
                                type="button"
                                className="TwoFactorAuth-secondary"
                                disabled={loading}
                                onClick={handleBack}
                            >
                                Back
                            </button>

                            <button
                                type="button"
                                className="TwoFactorAuth-primary"
                                disabled={
                                    loading ||
                                    !deviceName.trim()
                                }
                                onClick={handleEnroll}
                            >

                                {loading && (

                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        spin
                                        aria-hidden="true"
                                    />

                                )}

                                {loading
                                    ? "Generating..."
                                    : "Continue"}

                            </button>

                        </div>

                    </>

                )}

                {/* =========================================
                   QR CODE AND ENROLLMENT STAGE
                   ========================================= */}

                {stage === "enrollment" && (

                    <form
                        className="TwoFactorAuth-form"
                        onSubmit={handleVerifyEnrollment}
                    >

                        <p className="TwoFactorAuth-description">
                            Open your authenticator app
                            and scan the QR code below.
                        </p>

                        {/* QR Code */}

                        <div className="TwoFactorAuth-qr-container">

                            {qrCode && (

                                <img
                                    src={
                                        qrCode.startsWith("data:")
                                            ? qrCode
                                            : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}`
                                    }
                                    alt="Authenticator setup QR code"
                                    className="TwoFactorAuth-qr"
                                    draggable={false}
                                />

                            )}

                        </div>

                        {/* Manual Setup Key Toggle */}

                        <button
                            type="button"
                            className="TwoFactorAuth-link"
                            onClick={() =>
                                setShowSecret(
                                    previous => !previous
                                )
                            }
                            disabled={loading}
                            aria-expanded={showSecret}
                            aria-controls="mfa-manual-key"
                        >
                            {showSecret
                                ? "Hide manual setup key"
                                : "Can't scan? Use setup key"}
                        </button>

                        {/* Manual Setup Key */}

                        {showSecret && (

                            <div
                                id="mfa-manual-key"
                                className="TwoFactorAuth-secret"
                            >

                                <p>
                                    Enter this key in your
                                    authenticator app.
                                    Keep this key private.
                                </p>

                                <div>

                                    <code>{secret}</code>

                                    <button
                                        type="button"
                                        onClick={handleCopySecret}
                                        disabled={loading}
                                        aria-label="Copy setup key"
                                    >
                                        <FontAwesomeIcon
                                            icon={faCopy}
                                            aria-hidden="true"
                                        />
                                    </button>

                                </div>

                            </div>

                        )}

                        {/* Verification Code */}

                        <div className="TwoFactorAuth-field">

                            <label htmlFor="mfa-enrollment-code">
                                Verification Code
                            </label>

                            <input
                                id="mfa-enrollment-code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                className="TwoFactorAuth-code"
                                maxLength={6}
                                placeholder="000000"
                                value={verificationCode}
                                disabled={loading}
                                onChange={event =>
                                    setVerificationCode(
                                        cleanCode(
                                            event.target.value
                                        )
                                    )
                                }
                                aria-describedby="mfa-code-description"
                                required
                            />

                            <small id="mfa-code-description">
                                Enter the six-digit code
                                displayed in your authenticator.
                            </small>

                        </div>

                        <div className="TwoFactorAuth-footer">

                            <button
                                type="button"
                                className="TwoFactorAuth-secondary"
                                disabled={loading}
                                onClick={handleCancelEnrollment}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="TwoFactorAuth-primary"
                                disabled={
                                    loading ||
                                    !validCode(verificationCode)
                                }
                            >

                                {loading && (

                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        spin
                                        aria-hidden="true"
                                    />

                                )}

                                {loading
                                    ? "Verifying..."
                                    : "Verify and Enable"}

                            </button>

                        </div>

                    </form>

                )}

                {/* =========================================
                   REMOVE AUTHENTICATOR STAGE
                   ========================================= */}

                {stage === "remove" && (

                    <form
                        className="TwoFactorAuth-form"
                        onSubmit={handleRemoveFactor}
                    >

                        <div className="TwoFactorAuth-warning">

                            <FontAwesomeIcon
                                icon={faCircleExclamation}
                                aria-hidden="true"
                            />

                            <h3>
                                Remove Authenticator?
                            </h3>

                            <p>

                                You are about to remove{" "}

                                <strong>
                                    {selectedFactor?.friendly_name ||
                                        "this authenticator"}
                                </strong>.

                                {factors.length === 1 &&
                                    " This will disable two-factor authentication for your account."}

                            </p>

                        </div>

                        {/* Alternative Authenticator */}

                        {factors.length > 1 && (

                            <div className="TwoFactorAuth-field">

                                <label htmlFor="mfa-remove-factor">
                                    Verify using
                                </label>

                                <select
                                    id="mfa-remove-factor"
                                    value={authorizationFactor}
                                    disabled={loading}
                                    onChange={event => {

                                        setAuthorizationFactor(
                                            event.target.value
                                        );

                                        setVerificationCode("");
                                        setError("");

                                    }}
                                >

                                    {factors.map(factor => (

                                        <option
                                            key={factor.id}
                                            value={factor.id}
                                        >
                                            {factor.friendly_name ||
                                                "Authenticator"}
                                        </option>

                                    ))}

                                </select>

                            </div>

                        )}

                        {/* Removal Verification Code */}

                        <div className="TwoFactorAuth-field">

                            <label htmlFor="mfa-remove-code">
                                Authenticator Code
                            </label>

                            <input
                                id="mfa-remove-code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                className="TwoFactorAuth-code"
                                maxLength={6}
                                placeholder="000000"
                                value={verificationCode}
                                disabled={loading}
                                onChange={event =>
                                    setVerificationCode(
                                        cleanCode(
                                            event.target.value
                                        )
                                    )
                                }
                                required
                            />

                        </div>

                        <div className="TwoFactorAuth-footer">

                            <button
                                type="button"
                                className="TwoFactorAuth-secondary"
                                disabled={loading}
                                onClick={handleBack}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="TwoFactorAuth-danger"
                                disabled={
                                    loading ||
                                    !validCode(verificationCode) ||
                                    !authorizationFactor
                                }
                            >

                                {loading && (

                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        spin
                                        aria-hidden="true"
                                    />

                                )}

                                {loading
                                    ? "Removing..."
                                    : "Confirm Removal"}

                            </button>

                        </div>

                    </form>

                )}

                {/* =========================================
                   SUCCESS CONFIRMATION
                   ========================================= */}

                {stage === "success" && (

                    <div
                        className="TwoFactorAuth-success"
                        role="status"
                    >

                        <div className="TwoFactorAuth-success-icon">

                            <FontAwesomeIcon
                                icon={faCircleCheck}
                                aria-hidden="true"
                            />

                        </div>

                        <h3>
                            {successType === "enabled"
                                ? "Authenticator Enabled!"
                                : "Authenticator Removed!"}
                        </h3>

                        <p>
                            {successType === "enabled"
                                ? "Your authenticator has been successfully connected to your account."
                                : "The selected authenticator has been successfully removed from your account."}
                        </p>

                        <button
                            type="button"
                            className="TwoFactorAuth-primary"
                            onClick={handleClose}
                            disabled={loading}
                        >
                            Done
                        </button>

                        <button
                            type="button"
                            className="TwoFactorAuth-link"
                            onClick={handleBack}
                            disabled={loading}
                        >

                            <FontAwesomeIcon
                                icon={faArrowLeft}
                                aria-hidden="true"
                            />

                            {" "}Manage Authenticators

                        </button>

                    </div>

                )}

            </div>

        </div>,

        document.body
    );
}