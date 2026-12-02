"use client";

import {
    useEffect,
    useMemo,
    useState,
    useRef
} from "react";

import { createClient } from "@/lib/supabase/client";
import useScrollLock from "@/hooks/useScrollLock";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faKey,
    faXmark,
    faEye,
    faEyeSlash,
    faLock,
    faEnvelope,
    faCircleCheck,
    faCircleExclamation,
    faSpinner,
    faCheck
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   PASSWORD REQUIREMENTS
   ========================================================= */

const MIN_PASSWORD_LENGTH = 8;

const passwordRequirements = [
    {
        label: `At least ${MIN_PASSWORD_LENGTH} characters`,
        validate: value =>
            value.length >= MIN_PASSWORD_LENGTH
    },
    {
        label: "At least one uppercase letter",
        validate: value => /[A-Z]/.test(value)
    },
    {
        label: "At least one lowercase letter",
        validate: value => /[a-z]/.test(value)
    },
    {
        label: "At least one number",
        validate: value => /[0-9]/.test(value)
    },
    {
        label: "At least one symbol",
        validate: value => /[^A-Za-z0-9\s]/.test(value)
    }
];

/* =========================================================
   PASSWORD INPUT COMPONENT
   ========================================================= */

function PasswordInput({
    id,
    label,
    value,
    onChange,
    placeholder,
    autoComplete,
    disabled
}) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="ChangePassword-field">

            <label htmlFor={id}>
                {label}
            </label>

            <div className="ChangePassword-input-wrapper">

                <FontAwesomeIcon
                    icon={faLock}
                    className="ChangePassword-input-icon"
                    aria-hidden="true"
                />

                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    value={value}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    onChange={event =>
                        onChange(event.target.value)
                    }
                    disabled={disabled}
                    required
                />

                <button
                    type="button"
                    className="ChangePassword-toggle"
                    onClick={() =>
                        setVisible(previous => !previous)
                    }
                    disabled={disabled}
                    aria-label={
                        visible
                            ? "Hide password"
                            : "Show password"
                    }
                    aria-pressed={visible}
                >
                    <FontAwesomeIcon
                        icon={visible ? faEyeSlash : faEye}
                        aria-hidden="true"
                    />
                </button>

            </div>

        </div>
    );
}

/* =========================================================
   AUTHENTICATION ERROR MESSAGES
   ========================================================= */

function getErrorMessage(error) {
    switch (error?.code) {

        case "invalid_credentials":
        case "current_password_invalid":
            return "The current password is incorrect.";

        case "same_password":
            return "Your new password must be different from your current password.";

        case "weak_password":
            return "Your password does not meet the required security requirements.";

        case "reauthentication_needed":
            return "Additional verification is required before changing your password.";

        case "reauthentication_not_valid":
        case "otp_expired":
            return "The verification code is incorrect or expired. Please try again or request a new code.";

        case "over_email_send_rate_limit":
            return "The email sending limit has been reached. Please try again later.";

        case "over_request_rate_limit":
            return "Too many requests. Please wait before trying again.";

        case "session_not_found":
        case "session_expired":
        case "refresh_token_not_found":
        case "user_not_found":
            return "Your session has expired. Please log in again.";

        case "insufficient_aal":
            return "Additional account authentication is required. Please verify your identity and try again.";

        default:
            return "Unable to update your password. Please try again.";
    }
}

/* =========================================================
   UNIVERSAL CHANGE PASSWORD MODAL
   ========================================================= */

export default function ChangePassword({
    isOpen,
    onClose,
    role = "resident"
}) {
    const supabase = useMemo(
        () => createClient(),
        []
    );

    const modalRef = useRef(null);
    const busyRef = useRef(false);
    const requestRef = useRef(0);

    // Shared background scroll protection.
    useScrollLock(isOpen);

    /* =====================================================
       PASSWORD STATES
       ===================================================== */

    const [currentPassword, setCurrentPassword] =
        useState("");

    const [newPassword, setNewPassword] =
        useState("");

    const [confirmPassword, setConfirmPassword] =
        useState("");

    /* =====================================================
       VERIFICATION STATES
       ===================================================== */

    const [verificationCode, setVerificationCode] =
        useState("");

    const [requiresVerification, setRequiresVerification] =
        useState(false);

    const [emailSent, setEmailSent] =
        useState(false);

    const [resendDeadline, setResendDeadline] =
        useState(0);

    const [resendCooldown, setResendCooldown] =
        useState(0);

    /* =====================================================
       GENERAL STATES
       ===================================================== */

    const [loading, setLoading] =
        useState(false);

    const [sendingCode, setSendingCode] =
        useState(false);

    const [success, setSuccess] =
        useState(false);

    const [error, setError] =
        useState("");

    const [message, setMessage] =
        useState("");

    /* =====================================================
       DERIVED VALIDATION
       ===================================================== */

    const meetsRequirements =
        passwordRequirements.every(requirement =>
            requirement.validate(newPassword)
        );

    const passwordsMatch =
        newPassword === confirmPassword;

    const isDifferentPassword =
        currentPassword !== newPassword;

    const validVerificationCode =
        /^\d{6}$/.test(verificationCode);

    const busy =
        loading || sendingCode;

    const canSubmit =
        Boolean(currentPassword) &&
        meetsRequirements &&
        passwordsMatch &&
        isDifferentPassword &&
        (
            !requiresVerification ||
            validVerificationCode
        ) &&
        !busy &&
        !success;

    /* =====================================================
       RESET MODAL STATE
       ===================================================== */

    useEffect(() => {
        requestRef.current += 1;

        busyRef.current = false;

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");

        setVerificationCode("");
        setRequiresVerification(false);
        setEmailSent(false);

        setLoading(false);
        setSendingCode(false);
        setSuccess(false);

        setError("");
        setMessage("");

        return () => {
            requestRef.current += 1;
        };

    }, [isOpen]);

    /* =====================================================
       VERIFICATION CODE COOLDOWN
       ===================================================== */

    useEffect(() => {
        if (!resendDeadline) {
            setResendCooldown(0);
            return;
        }

        function updateCooldown() {
            const remaining = Math.max(
                0,
                Math.ceil(
                    (resendDeadline - Date.now()) / 1000
                )
            );

            setResendCooldown(remaining);
        }

        updateCooldown();

        const timer = window.setInterval(
            updateCooldown,
            1000
        );

        window.addEventListener(
            "focus",
            updateCooldown
        );

        return () => {
            window.clearInterval(timer);

            window.removeEventListener(
                "focus",
                updateCooldown
            );
        };

    }, [resendDeadline]);

    /* =====================================================
       MODAL FOCUS MANAGEMENT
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

    /* =====================================================
       SUCCESS STATE FOCUS
       ===================================================== */

    useEffect(() => {
        if (!isOpen || !success) return;

        modalRef.current
            ?.querySelector(".ChangePassword-success button")
            ?.focus();

    }, [isOpen, success]);

    /* =====================================================
       CLOSE MODAL
       ===================================================== */

    function handleClose() {
        if (busyRef.current) return;

        requestRef.current += 1;

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");

        setVerificationCode("");
        setRequiresVerification(false);
        setEmailSent(false);

        setSuccess(false);
        setError("");
        setMessage("");

        onClose?.();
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
                    "a[href]",
                    '[tabindex="0"]'
                ].join(", ")
            ) || []
        ).filter(element =>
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
       REQUEST EMAIL VERIFICATION CODE
       ===================================================== */

    async function requestVerificationCode(requestId) {
        if (requestId !== requestRef.current) {
            return;
        }

        if (Date.now() < resendDeadline) {
            setError(
                "Please wait before requesting another verification code."
            );

            return;
        }

        setSendingCode(true);
        setError("");
        setMessage("");

        try {
            const { error: reauthError } =
                await supabase.auth.reauthenticate();

            if (requestId !== requestRef.current) {
                return;
            }

            if (reauthError) {
                throw reauthError;
            }

            setRequiresVerification(true);
            setEmailSent(true);
            setVerificationCode("");

            setResendDeadline(
                Date.now() + 60000
            );

            setResendCooldown(60);

            setMessage(
                "A verification code has been requested. Please check your registered email address."
            );

        } catch (err) {
            if (requestId === requestRef.current) {

                if (
                    err?.code === "over_email_send_rate_limit" ||
                    err?.code === "over_request_rate_limit"
                ) {
                    setResendDeadline(
                        Date.now() + 60000
                    );

                    setResendCooldown(60);
                }

                setError(
                    getErrorMessage(err)
                );
            }

        } finally {
            if (requestId === requestRef.current) {
                setSendingCode(false);
            }
        }
    }

    /* =====================================================
       RESEND VERIFICATION CODE
       ===================================================== */

    async function handleResendCode() {
        if (
            !isOpen ||
            busyRef.current ||
            Date.now() < resendDeadline ||
            success
        ) {
            return;
        }

        busyRef.current = true;

        const requestId =
            ++requestRef.current;

        try {
            await requestVerificationCode(
                requestId
            );

        } finally {
            if (requestId === requestRef.current) {
                busyRef.current = false;
            }
        }
    }

    /* =====================================================
       UPDATE PASSWORD
       ===================================================== */

    async function handleUpdatePassword(event) {
        event.preventDefault();

        if (
            !isOpen ||
            busyRef.current ||
            success
        ) {
            return;
        }

        setError("");
        setMessage("");

        /* Validate current password. */

        if (!currentPassword) {
            setError(
                "Please enter your current password."
            );

            return;
        }

        /* Validate password requirements. */

        if (!meetsRequirements) {
            setError(
                "Please meet all password requirements."
            );

            return;
        }

        /* Validate confirmation password. */

        if (!passwordsMatch) {
            setError(
                "Your new passwords do not match."
            );

            return;
        }

        /* Prevent identical passwords. */

        if (!isDifferentPassword) {
            setError(
                "Your new password must be different from your current password."
            );

            return;
        }

        /* Validate additional verification. */

        if (
            requiresVerification &&
            !validVerificationCode
        ) {
            setError(
                "Please enter the six-digit verification code."
            );

            return;
        }

        /* Lock the operation before sending requests. */

        busyRef.current = true;

        const requestId =
            ++requestRef.current;

        setLoading(true);

        try {

            /* =============================================
               STEP 1 — VERIFY AUTHENTICATED SESSION
               ============================================= */

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (requestId !== requestRef.current) {
                return;
            }

            if (authError) {
                throw authError;
            }

            if (!user) {
                setError(
                    "Your session has expired. Please log in again."
                );

                return;
            }

            /* =============================================
               STEP 2 — PREPARE PASSWORD UPDATE
               ============================================= */

            const passwordData = {
                current_password: currentPassword,
                password: newPassword
            };

            if (requiresVerification) {
                passwordData.nonce =
                    verificationCode;
            }

            /* =============================================
               STEP 3 — SUBMIT PASSWORD UPDATE
               ============================================= */

            const { error: updateError } =
                await supabase.auth.updateUser(
                    passwordData
                );

            if (requestId !== requestRef.current) {
                return;
            }

            /* =============================================
               STEP 4 — HANDLE ADDITIONAL VERIFICATION
               ============================================= */

            if (
                updateError?.code ===
                "reauthentication_needed"
            ) {
                setRequiresVerification(true);

                if (Date.now() >= resendDeadline) {

                    await requestVerificationCode(
                        requestId
                    );

                } else {

                    setError(
                        "Please enter the verification code or wait before requesting another one."
                    );

                }

                return;
            }

            /* Handle invalid or expired verification codes. */

            if (
                updateError?.code ===
                    "reauthentication_not_valid" ||
                updateError?.code ===
                    "otp_expired"
            ) {
                setVerificationCode("");
                setRequiresVerification(true);

                throw updateError;
            }

            if (updateError) {
                throw updateError;
            }

            /* =============================================
               STEP 5 — SUCCESSFUL PASSWORD UPDATE
               ============================================= */

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            setVerificationCode("");
            setRequiresVerification(false);
            setEmailSent(false);

            setError("");
            setMessage("");

            setSuccess(true);

        } catch (err) {
            if (requestId === requestRef.current) {
                setError(
                    getErrorMessage(err)
                );
            }

        } finally {
            if (requestId === requestRef.current) {
                setLoading(false);

                busyRef.current = false;
            }
        }
    }

    /* =====================================================
       HIDE CLOSED MODAL
       ===================================================== */

    if (!isOpen) return null;

    /* =====================================================
       MODAL INTERFACE
       ===================================================== */

    return (
        <div
            className={`ChangePassword-overlay ${
                role === "admin" ||
                role === "super_admin"
                    ? "ChangePassword-admin"
                    : "ChangePassword-resident"
            }`}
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
                className="ChangePassword-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ChangePassword-title"
                aria-busy={busy}
                tabIndex={-1}
                onKeyDown={handleKeyDown}
            >

                {/* =========================================
                   MODAL HEADER
                   ========================================= */}

                <div className="ChangePassword-header">

                    <div className="ChangePassword-title-group">

                        <FontAwesomeIcon
                            icon={faKey}
                            aria-hidden="true"
                        />

                        <h2 id="ChangePassword-title">
                            Change Password
                        </h2>

                    </div>

                    <button
                        type="button"
                        className="ChangePassword-close"
                        onClick={handleClose}
                        disabled={busy}
                        aria-label="Close change password"
                    >
                        <FontAwesomeIcon
                            icon={faXmark}
                            aria-hidden="true"
                        />
                    </button>

                </div>

                {/* =========================================
                   SUCCESS CONFIRMATION
                   ========================================= */}

                {success ? (

                    <div
                        className="ChangePassword-success"
                        role="status"
                    >

                        <div className="ChangePassword-success-icon">

                            <FontAwesomeIcon
                                icon={faCircleCheck}
                                aria-hidden="true"
                            />

                        </div>

                        <h3>
                            Password Updated Successfully!
                        </h3>

                        <p>
                            Your account password has been
                            changed. Please use your new
                            password the next time you log in.
                        </p>

                        <button
                            type="button"
                            className="ChangePassword-submit"
                            onClick={handleClose}
                        >
                            Done
                        </button>

                    </div>

                ) : (

                    <>

                        {/* Modal Description */}

                        <p className="ChangePassword-description">
                            Enter your current password and
                            create a new password to secure
                            your account.
                        </p>

                        {/* Error Feedback */}

                        {error && (

                            <div
                                className="ChangePassword-error"
                                role="alert"
                            >

                                <FontAwesomeIcon
                                    icon={faCircleExclamation}
                                    aria-hidden="true"
                                />

                                <span>{error}</span>

                            </div>

                        )}

                        {/* Information Feedback */}

                        {message && (

                            <div
                                className="ChangePassword-message"
                                role="status"
                            >

                                <FontAwesomeIcon
                                    icon={faEnvelope}
                                    aria-hidden="true"
                                />

                                <span>{message}</span>

                            </div>

                        )}

                        {/* =================================
                           PASSWORD FORM
                           ================================= */}

                        <form
                            className="ChangePassword-form"
                            onSubmit={handleUpdatePassword}
                        >

                            <PasswordInput
                                id="change-current-password"
                                label="Current Password"
                                placeholder="Enter current password"
                                value={currentPassword}
                                onChange={setCurrentPassword}
                                autoComplete="current-password"
                                disabled={busy}
                            />

                            <PasswordInput
                                id="change-new-password"
                                label="New Password"
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={setNewPassword}
                                autoComplete="new-password"
                                disabled={busy}
                            />

                            <PasswordInput
                                id="change-confirm-password"
                                label="Confirm New Password"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={setConfirmPassword}
                                autoComplete="new-password"
                                disabled={busy}
                            />

                            {/* Password Match Validation */}

                            {confirmPassword &&
                                !passwordsMatch && (

                                    <p className="ChangePassword-validation-error">
                                        Passwords do not match.
                                    </p>

                                )}

                            {newPassword &&
                                !isDifferentPassword && (

                                    <p className="ChangePassword-validation-error">
                                        New password must be different
                                        from your current password.
                                    </p>

                                )}

                            {/* =============================
                               PASSWORD REQUIREMENTS
                               ============================= */}

                            <div className="ChangePassword-requirements">

                                <h3>
                                    Password Requirements
                                </h3>

                                {passwordRequirements.map(
                                    requirement => {

                                        const passed =
                                            requirement.validate(
                                                newPassword
                                            );

                                        return (
                                            <div
                                                key={requirement.label}
                                                className={`ChangePassword-requirement ${
                                                    passed
                                                        ? "passed"
                                                        : ""
                                                }`}
                                            >

                                                <FontAwesomeIcon
                                                    icon={
                                                        passed
                                                            ? faCheck
                                                            : faXmark
                                                    }
                                                    aria-hidden="true"
                                                />

                                                <span>
                                                    {requirement.label}
                                                </span>

                                                <span
                                                    style={{
                                                        position: "absolute",
                                                        width: "1px",
                                                        height: "1px",
                                                        overflow: "hidden",
                                                        clipPath: "inset(50%)",
                                                        whiteSpace: "nowrap"
                                                    }}
                                                >
                                                    {passed
                                                        ? "Requirement met"
                                                        : "Requirement not met"}
                                                </span>

                                            </div>
                                        );
                                    }
                                )}

                            </div>

                            {/* =============================
                               EMAIL VERIFICATION
                               ============================= */}

                            {requiresVerification && (

                                <div className="ChangePassword-verification">

                                    <div className="ChangePassword-verification-heading">

                                        <FontAwesomeIcon
                                            icon={faEnvelope}
                                            aria-hidden="true"
                                        />

                                        <h3>
                                            Verify Your Identity
                                        </h3>

                                    </div>

                                    <p>
                                        Additional verification
                                        is required to change
                                        your password.

                                        {emailSent &&
                                            " Enter the code sent to your registered email."}
                                    </p>

                                    <label htmlFor="change-password-code">
                                        Verification Code
                                    </label>

                                    <input
                                        id="change-password-code"
                                        type="text"
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        maxLength={6}
                                        placeholder="000000"
                                        value={verificationCode}
                                        disabled={busy}
                                        required
                                        onChange={event =>
                                            setVerificationCode(
                                                event.target.value
                                                    .replace(/\D/g, "")
                                                    .slice(0, 6)
                                            )
                                        }
                                    />

                                    <button
                                        type="button"
                                        className="ChangePassword-resend"
                                        onClick={handleResendCode}
                                        disabled={
                                            busy ||
                                            resendCooldown > 0
                                        }
                                    >
                                        {sendingCode
                                            ? "Requesting code..."
                                            : resendCooldown > 0
                                                ? `Resend code in ${resendCooldown}s`
                                                : emailSent
                                                    ? "Resend Verification Code"
                                                    : "Send Verification Code"}
                                    </button>

                                </div>

                            )}

                            {/* =============================
                               MODAL FOOTER
                               ============================= */}

                            <div className="ChangePassword-footer">

                                <button
                                    type="button"
                                    className="ChangePassword-cancel"
                                    onClick={handleClose}
                                    disabled={busy}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="ChangePassword-submit"
                                    disabled={!canSubmit}
                                >

                                    {busy && (

                                        <FontAwesomeIcon
                                            icon={faSpinner}
                                            spin
                                            aria-hidden="true"
                                        />

                                    )}

                                    {sendingCode
                                        ? "Requesting Code..."
                                        : loading
                                            ? "Updating..."
                                            : requiresVerification
                                                ? "Verify and Update"
                                                : "Update Password"}

                                </button>

                            </div>

                        </form>

                    </>

                )}

            </div>

        </div>
    );
}