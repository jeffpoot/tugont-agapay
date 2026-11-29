"use client";

import {
    useEffect,
    useMemo,
    useState,
    useRef
} from "react";

import { createPortal } from "react-dom";

import { createClient } from "@/lib/supabase/client";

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

    const busyRef = useRef(false);

    const statusCallback = useRef(onStatusChange);

    useEffect(() => {
        statusCallback.current = onStatusChange;
    }, [onStatusChange]);


    /* =====================================================
       GENERAL STATES
       ===================================================== */

    const [stage, setStage] = useState("overview");

    const [factors, setFactors] = useState([]);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [message, setMessage] = useState("");


    /* =====================================================
       ENROLLMENT STATES
       ===================================================== */

    const [factorId, setFactorId] = useState("");

    const [qrCode, setQrCode] = useState("");

    const [secret, setSecret] = useState("");

    const [showSecret, setShowSecret] = useState(false);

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
       ERROR HANDLING
       ===================================================== */

    function getErrorMessage(err) {

        switch (err?.code) {

            case "mfa_verification_failed":

                return "Incorrect verification code. Please enter a new code from your authenticator.";

            case "mfa_challenge_expired":

                return "The verification challenge has expired. Please try again.";

            case "over_request_rate_limit":

                return "Too many requests. Please wait before trying again.";

            case "mfa_factor_name_conflict":

                return "An authenticator with this name already exists.";

            case "insufficient_aal":

                return "Additional authentication is required.";

            default:

                return (
                    err?.message ||
                    "Something went wrong. Please try again."
                );

        }

    }


    /* =====================================================
       LOAD AUTHENTICATOR DEVICES
       ===================================================== */

    useEffect(() => {

        if (!isOpen) return;

        let active = true;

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
        setLoading(true);

        busyRef.current = true;

        async function loadFactors() {

            try {

                const { data, error } =
                    await supabase.auth.mfa.listFactors();

                if (error) throw error;

                if (!active) return;

                const verifiedFactors =
                    data.totp.filter(
                        factor => factor.status === "verified"
                    );

                setFactors(verifiedFactors);

                statusCallback.current?.(
                    verifiedFactors.length > 0
                );

            } catch (err) {

                if (active) {
                    setError(getErrorMessage(err));
                }

            } finally {

                if (active) {

                    setLoading(false);

                    busyRef.current = false;

                }

            }

        }

        loadFactors();

        return () => {

            active = false;

        };

    }, [isOpen, supabase]);


    /* =====================================================
       PREVENT BACKGROUND SCROLLING
       ===================================================== */

    useEffect(() => {

        if (!isOpen) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {

            document.body.style.overflow =
                previousOverflow;

        };

    }, [isOpen]);


    /* =====================================================
       SHARED ASYNC OPERATION HANDLER
       ===================================================== */

    async function runAction(action) {

        if (busyRef.current) return;

        busyRef.current = true;

        setLoading(true);

        setError("");
        setMessage("");

        try {

            await action();

        } catch (err) {

            setError(getErrorMessage(err));

        } finally {

            setLoading(false);

            busyRef.current = false;

        }

    }


    /* =====================================================
       REFRESH MFA STATUS
       ===================================================== */

    async function refreshFactors() {

        const { data, error } =
            await supabase.auth.mfa.listFactors();

        if (error) throw error;

        const verifiedFactors =
            data.totp.filter(
                factor => factor.status === "verified"
            );

        setFactors(verifiedFactors);

        statusCallback.current?.(
            verifiedFactors.length > 0
        );

        return verifiedFactors;

    }


    /* =====================================================
       CLEAR SENSITIVE ENROLLMENT DATA
       ===================================================== */

    function clearEnrollment() {

        setFactorId("");

        setQrCode("");

        setSecret("");

        setShowSecret(false);

        setVerificationCode("");

    }


    /* =====================================================
       START MFA ENROLLMENT
       ===================================================== */

    function handleEnroll() {

        runAction(async () => {

            const friendlyName = deviceName.trim();

            if (!friendlyName) {

                throw new Error(
                    "Please enter a name for your authenticator."
                );

            }

            const { data: existing, error: listError } =
                await supabase.auth.mfa.listFactors();

            if (listError) throw listError;


            /* Remove unfinished TOTP enrollments */

            const unfinishedFactors =
                existing.all.filter(factor =>
                    factor.factor_type === "totp" &&
                    factor.status === "unverified"
                );

            for (const factor of unfinishedFactors) {

                const { error: cleanupError } =
                    await supabase.auth.mfa.unenroll({
                        factorId: factor.id
                    });

                if (cleanupError) throw cleanupError;

            }


            /* Create new authenticator */

            const { data, error: enrollError } =
                await supabase.auth.mfa.enroll({

                    factorType: "totp",

                    friendlyName,

                    issuer: "Tugon't Agapay"

                });

            if (enrollError) throw enrollError;

            setFactorId(data.id);

            setQrCode(data.totp.qr_code);

            setSecret(data.totp.secret);

            setVerificationCode("");

            setStage("enrollment");

        });

    }


    /* =====================================================
       VERIFY AND ENABLE MFA
       ===================================================== */

    function handleVerifyEnrollment(event) {

        event.preventDefault();

        runAction(async () => {

            if (!factorId) {

                throw new Error(
                    "Authenticator enrollment is missing."
                );

            }

            if (!/^\d{6}$/.test(verificationCode)) {

                throw new Error(
                    "Please enter a valid six-digit code."
                );

            }

            const { error: verifyError } =
                await supabase.auth.mfa.challengeAndVerify({

                    factorId,

                    code: verificationCode

                });

            if (verifyError) throw verifyError;


            /* Enrollment is now verified */

            clearEnrollment();

            statusCallback.current?.(true);

            setSuccessType("enabled");

            setStage("success");

            try {

                await refreshFactors();

            } catch {

                setMessage(
                    "Your authenticator was enabled, but the device list could not be refreshed. Reopen this window to refresh it."
                );

            }

        });

    }


    /* =====================================================
       COPY MANUAL SETUP KEY
       ===================================================== */

    async function handleCopySecret() {

        try {

            await navigator.clipboard.writeText(secret);

            setMessage("Setup key copied.");

        } catch {

            setError(
                "Unable to copy the key. Please copy it manually."
            );

        }

    }


    /* =====================================================
       CANCEL UNFINISHED ENROLLMENT
       ===================================================== */

    function handleCancelEnrollment() {

        runAction(async () => {

            if (factorId) {

                const { error: cancelError } =
                    await supabase.auth.mfa.unenroll({

                        factorId

                    });

                if (cancelError) throw cancelError;

            }

            clearEnrollment();

            setStage("overview");

        });

    }


    /* =====================================================
       PREPARE AUTHENTICATOR REMOVAL
       ===================================================== */

    function handleSelectRemoval(factor) {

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

        runAction(async () => {

            if (!selectedFactor) {

                throw new Error(
                    "No authenticator has been selected."
                );

            }

            if (!/^\d{6}$/.test(verificationCode)) {

                throw new Error(
                    "Please enter your six-digit authenticator code."
                );

            }


            /* Require a fresh authenticator verification */

            const { error: verifyError } =
                await supabase.auth.mfa.challengeAndVerify({

                    factorId: authorizationFactor,

                    code: verificationCode

                });

            if (verifyError) throw verifyError;


            /* Remove selected authenticator */

            const { error: removeError } =
                await supabase.auth.mfa.unenroll({

                    factorId: selectedFactor.id

                });

            if (removeError) throw removeError;


            /* Refresh local status */

            const remainingFactors = factors.filter(
                factor => factor.id !== selectedFactor.id
            );

            setFactors(remainingFactors);

            statusCallback.current?.(
                remainingFactors.length > 0
            );

            setSelectedFactor(null);

            setVerificationCode("");

            setAuthorizationFactor("");

            setSuccessType("removed");

            setStage("success");


            /* Refresh authentication session */

            const { error: refreshError } =
                await supabase.auth.refreshSession();

            if (refreshError) {

                setMessage(
                    "The authenticator was removed. Please sign in again to refresh your authentication session."
                );

                return;

            }

            try {

                await refreshFactors();

            } catch {

                setMessage(
                    "Authenticator removed. Reopen this window to refresh the device list."
                );

            }

        });

    }


    /* =====================================================
       CLOSE MODAL
       ===================================================== */

    function handleClose() {

        if (busyRef.current) return;

        if (factorId) {

            runAction(async () => {

                const { error: cancelError } =
                    await supabase.auth.mfa.unenroll({

                        factorId

                    });

                if (cancelError) throw cancelError;

                clearEnrollment();

                onClose?.();

            });

            return;

        }

        clearEnrollment();

        onClose?.();

    }


    /* =====================================================
       RETURN TO OVERVIEW
       ===================================================== */

    function handleBack() {

        setError("");

        setMessage("");

        setVerificationCode("");

        setSelectedFactor(null);

        setStage("overview");

    }


    /* =====================================================
       HIDE MODAL
       ===================================================== */

    if (!isOpen || typeof document === "undefined") {

        return null;

    }


    const isEnabled = factors.length > 0;

    const theme =
        role === "admin" || role === "super_admin"
            ? "TwoFactorAuth-admin"
            : "TwoFactorAuth-resident";


    /* =====================================================
       MODAL CONTENT
       ===================================================== */

    return createPortal(

        <div
            className={`TwoFactorAuth-overlay ${theme}`}
            onClick={event => {

                if (event.target === event.currentTarget) {

                    handleClose();

                }

            }}
        >

            <div
                className="TwoFactorAuth-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="TwoFactorAuth-title"
                onKeyDown={event => {

                    if (event.key === "Escape") {

                        handleClose();

                    }

                }}
            >


                {/* HEADER */}

                <div className="TwoFactorAuth-header">

                    <div className="TwoFactorAuth-heading">

                        <FontAwesomeIcon
                            icon={faShieldHalved}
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

                        <FontAwesomeIcon icon={faXmark} />

                    </button>

                </div>


                {/* ERROR MESSAGE */}

                {error && (

                    <div
                        className="TwoFactorAuth-error"
                        role="alert"
                    >

                        <FontAwesomeIcon
                            icon={faCircleExclamation}
                        />

                        <span>{error}</span>

                    </div>

                )}


                {/* INFORMATION MESSAGE */}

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

                            <div className="TwoFactorAuth-loading">

                                <FontAwesomeIcon
                                    icon={faSpinner}
                                    spin
                                />

                                <span>Loading authenticators...</span>

                            </div>

                        ) : (

                            <>

                                <div className="TwoFactorAuth-status">

                                    <FontAwesomeIcon
                                        icon={faShieldHalved}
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


                                {/* CONNECTED DEVICES */}

                                {isEnabled && (

                                    <div className="TwoFactorAuth-devices">

                                        <h3>Connected Authenticators</h3>

                                        {factors.map(factor => (

                                            <div
                                                key={factor.id}
                                                className="TwoFactorAuth-device"
                                            >

                                                <FontAwesomeIcon
                                                    icon={faMobileScreenButton}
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
                                                        handleSelectRemoval(factor)
                                                    }
                                                    aria-label={`Remove ${
                                                        factor.friendly_name ||
                                                        "authenticator"
                                                    }`}
                                                >

                                                    <FontAwesomeIcon
                                                        icon={faTrash}
                                                    />

                                                </button>

                                            </div>

                                        ))}

                                    </div>

                                )}


                                {/* SETUP INSTRUCTIONS */}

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
                                    onClick={() => {

                                        setError("");

                                        setDeviceName("");

                                        setStage("setup");

                                    }}
                                >

                                    <FontAwesomeIcon icon={faPlus} />

                                    {isEnabled
                                        ? "Add Authenticator"
                                        : "Enable Two-Factor Authentication"}

                                </button>

                            </>

                        )}

                    </>

                )}


                {/* =========================================
                    DEVICE NAME STAGE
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
                                maxLength={50}
                                value={deviceName}
                                disabled={loading}
                                onChange={event =>
                                    setDeviceName(event.target.value)
                                }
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
                    QR CODE AND VERIFICATION STAGE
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

                        <div className="TwoFactorAuth-qr-container">

                            {qrCode && (

                                <img
                                    src={qrCode.startsWith("data:")
                                        ? qrCode
                                        : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrCode)}`}
                                    alt="Authenticator setup QR code"
                                    className="TwoFactorAuth-qr"
                                />

                            )}

                        </div>

                        <button
                            type="button"
                            className="TwoFactorAuth-link"
                            onClick={() =>
                                setShowSecret(previous => !previous)
                            }
                        >

                            {showSecret
                                ? "Hide manual setup key"
                                : "Can't scan? Use setup key"}

                        </button>


                        {/* MANUAL SETUP KEY */}

                        {showSecret && (

                            <div className="TwoFactorAuth-secret">

                                <p>

                                    Enter this key in your
                                    authenticator app. Keep
                                    this key private.

                                </p>

                                <div>

                                    <code>{secret}</code>

                                    <button
                                        type="button"
                                        onClick={handleCopySecret}
                                        aria-label="Copy setup key"
                                    >

                                        <FontAwesomeIcon
                                            icon={faCopy}
                                        />

                                    </button>

                                </div>

                            </div>

                        )}


                        {/* AUTHENTICATOR CODE */}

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
                                        event.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 6)
                                    )

                                }
                                required
                            />

                            <small>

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
                                    verificationCode.length !== 6
                                }
                            >

                                {loading && (

                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        spin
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
                            />

                            <h3>Remove Authenticator?</h3>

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


                        {/* ALTERNATE AUTHENTICATOR */}

                        {factors.length > 1 && (

                            <div className="TwoFactorAuth-field">

                                <label htmlFor="mfa-remove-factor">

                                    Verify using

                                </label>

                                <select
                                    id="mfa-remove-factor"
                                    value={authorizationFactor}
                                    disabled={loading}
                                    onChange={event =>
                                        setAuthorizationFactor(
                                            event.target.value
                                        )
                                    }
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
                                        event.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 6)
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
                                    verificationCode.length !== 6
                                }
                            >

                                {loading && (

                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        spin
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
                            />

                        </div>

                        <h3>

                            {successType === "enabled"

                                ? "Authenticator Enabled!"

                                : "Authenticator Removed!"

                            }

                        </h3>

                        <p>

                            {successType === "enabled"

                                ? "Your authenticator has been successfully connected to your account."

                                : "The selected authenticator has been successfully removed from your account."

                            }

                        </p>

                        <button
                            type="button"
                            className="TwoFactorAuth-primary"
                            onClick={handleClose}
                        >

                            Done

                        </button>

                        <button
                            type="button"
                            className="TwoFactorAuth-link"
                            onClick={handleBack}
                        >

                            <FontAwesomeIcon icon={faArrowLeft} />

                            {" "}Manage Authenticators

                        </button>

                    </div>

                )}

            </div>

        </div>,

        document.body

    );

}