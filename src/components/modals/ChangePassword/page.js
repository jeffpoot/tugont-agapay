    "use client";

import {
    useEffect,
    useMemo,
    useState,
    useRef
} from "react";

import { createClient } from "@/lib/supabase/client";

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
                    aria-label={
                        visible
                            ? "Hide password"
                            : "Show password"
                    }
                    aria-pressed={visible}
                >

                    <FontAwesomeIcon
                        icon={visible ? faEyeSlash : faEye}
                    />

                </button>

            </div>

        </div>

    );

}


/* =========================================================
   SUPABASE ERROR MESSAGES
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

        case "reauthentication_not_valid":

            return "The verification code is incorrect or expired. Please try again or request a new code.";

        case "over_email_send_rate_limit":

            return "The email sending limit has been reached. Please try again later.";

        case "over_request_rate_limit":

            return "Too many requests. Please wait before trying again.";

        case "session_not_found":
        case "session_expired":
        case "refresh_token_not_found":

            return "Your session has expired. Please log in again.";

        default:

            return (
                error?.message ||
                "Unable to update your password. Please try again."
            );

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
       PASSWORD VALIDATION
       ===================================================== */

    const meetsRequirements =
        passwordRequirements.every(requirement =>
            requirement.validate(newPassword)
        );

    const passwordsMatch =
        newPassword === confirmPassword;

    const isDifferentPassword =
        currentPassword !== newPassword;

    const busy = loading || sendingCode;

    const canSubmit =
        Boolean(currentPassword) &&
        meetsRequirements &&
        passwordsMatch &&
        isDifferentPassword &&
        (
            !requiresVerification ||
            verificationCode.length === 6
        ) &&
        !busy;


    /* =====================================================
       RESET MODAL WHEN OPENED
       ===================================================== */

    useEffect(() => {

        if (!isOpen) return;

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

        busyRef.current = false;

    }, [isOpen]);


    /* =====================================================
       RESEND COOLDOWN
       ===================================================== */

    useEffect(() => {

        if (resendCooldown <= 0) return;

        const timer = setTimeout(() => {

            setResendCooldown(previous =>
                Math.max(0, previous - 1)
            );

        }, 1000);

        return () => clearTimeout(timer);

    }, [resendCooldown]);


    /* =====================================================
       PREVENT BACKGROUND SCROLLING
       ===================================================== */

    useEffect(() => {

        if (!isOpen) return;

        const previousOverflow =
            document.body.style.overflow;

        const previousFocus =
            document.activeElement;

        document.body.style.overflow = "hidden";

        modalRef.current?.focus();

        return () => {

            document.body.style.overflow =
                previousOverflow;

            previousFocus?.focus?.();

        };

    }, [isOpen]);


    /* =====================================================
       CLOSE MODAL
       ===================================================== */

    function handleClose() {

        if (busyRef.current) return;

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");

        setVerificationCode("");

        setError("");
        setMessage("");

        onClose?.();

    }


    /* =====================================================
       KEYBOARD ACCESSIBILITY
       ===================================================== */

    function handleKeyDown(event) {

        if (event.key === "Escape") {

            handleClose();

            return;

        }

        if (event.key !== "Tab") return;

        const focusableElements =
            modalRef.current?.querySelectorAll(
                'button:not([disabled]), input:not([disabled]), [href], [tabindex="0"]'
            );

        if (!focusableElements?.length) return;

        const firstElement =
            focusableElements[0];

        const lastElement =
            focusableElements[
                focusableElements.length - 1
            ];

        if (
            event.shiftKey &&
            (
                document.activeElement === firstElement ||
                document.activeElement === modalRef.current
            )
        ) {

            event.preventDefault();

            lastElement.focus();

        } else if (
            !event.shiftKey &&
            document.activeElement === lastElement
        ) {

            event.preventDefault();

            firstElement.focus();

        }

    }


    /* =====================================================
       REQUEST EMAIL VERIFICATION CODE
       ===================================================== */

    async function requestVerificationCode() {

        setSendingCode(true);

        setError("");
        setMessage("");

        try {

            const { error: reauthError } =
                await supabase.auth.reauthenticate();

            if (reauthError) {

                throw reauthError;

            }

            setRequiresVerification(true);

            setEmailSent(true);

            setVerificationCode("");

            setResendCooldown(60);

            setMessage(
                "A verification code has been requested. Please check your registered email address."
            );

        } catch (err) {

            setError(getErrorMessage(err));

        } finally {

            setSendingCode(false);

        }

    }


    /* =====================================================
       RESEND VERIFICATION CODE
       ===================================================== */

    async function handleResendCode() {

        if (
            busyRef.current ||
            resendCooldown > 0
        ) return;

        busyRef.current = true;

        try {

            await requestVerificationCode();

        } finally {

            busyRef.current = false;

        }

    }


    /* =====================================================
       UPDATE PASSWORD
       ===================================================== */

    async function handleUpdatePassword(event) {

        event.preventDefault();

        if (busyRef.current) return;

        setError("");
        setMessage("");


        /* Validate current password */

        if (!currentPassword) {

            setError(
                "Please enter your current password."
            );

            return;

        }


        /* Validate password strength */

        if (!meetsRequirements) {

            setError(
                "Please meet all password requirements."
            );

            return;

        }


        /* Validate password confirmation */

        if (!passwordsMatch) {

            setError(
                "Your new passwords do not match."
            );

            return;

        }


        /* Prevent identical passwords */

        if (!isDifferentPassword) {

            setError(
                "Your new password must be different from your current password."
            );

            return;

        }


        /* Validate verification code when required */

        if (
            requiresVerification &&
            !/^\d{6}$/.test(verificationCode)
        ) {

            setError(
                "Please enter the six-digit verification code."
            );

            return;

        }

        busyRef.current = true;

        setLoading(true);

        try {

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) {

                throw authError;

            }

            if (!user) {

                throw new Error(
                    "Your session has expired. Please log in again."
                );

            }


            /* Prepare password update */

            const passwordData = {

                current_password: currentPassword,

                password: newPassword

            };


            /* Include email nonce only when required */

            if (requiresVerification) {

                passwordData.nonce =
                    verificationCode;

            }


            /* Submit password change to Supabase */

            const { error: updateError } =
                await supabase.auth.updateUser(
                    passwordData
                );


            /* =============================================
               SECURE PASSWORD CHANGE:

               Supabase requires an additional verification
               code when the session is no longer recent.
               ============================================= */

            if (
                updateError?.code ===
                "reauthentication_needed"
            ) {

                setRequiresVerification(true);

                if (resendCooldown === 0) {

                    await requestVerificationCode();

                } else {

                    setError(
                        "Please enter the verification code or wait before requesting another one."
                    );

                }

                return;

            }


            /* Handle other authentication errors */

            if (updateError) {

                throw updateError;

            }


            /* =============================================
               PASSWORD UPDATE SUCCESSFUL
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

            setError(getErrorMessage(err));

        } finally {

            setLoading(false);

            busyRef.current = false;

        }

    }


    /* =====================================================
       HIDE MODAL WHEN CLOSED
       ===================================================== */

    if (!isOpen) return null;


    /* =====================================================
       MODAL CONTENT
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

                if (event.target === event.currentTarget) {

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
                tabIndex={-1}
                onKeyDown={handleKeyDown}
            >


                {/* =========================================
                    MODAL HEADER
                    ========================================= */}

                <div className="ChangePassword-header">

                    <div className="ChangePassword-title-group">

                        <FontAwesomeIcon icon={faKey} />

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

                        <FontAwesomeIcon icon={faXmark} />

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


                        {/* MODAL DESCRIPTION */}

                        <p className="ChangePassword-description">

                            Enter your current password and
                            create a new password to secure
                            your account.

                        </p>


                        {/* ERROR MESSAGE */}

                        {error && (

                            <div
                                className="ChangePassword-error"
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
                                className="ChangePassword-message"
                                role="status"
                            >

                                <FontAwesomeIcon
                                    icon={faEnvelope}
                                />

                                <span>{message}</span>

                            </div>

                        )}


                        {/* =============================
                            PASSWORD FORM
                            ============================= */}

                        <form
                            className="ChangePassword-form"
                            onSubmit={handleUpdatePassword}
                        >

                            {/* CURRENT PASSWORD */}

                            <PasswordInput
                                id="change-current-password"
                                label="Current Password"
                                placeholder="Enter current password"
                                value={currentPassword}
                                onChange={setCurrentPassword}
                                autoComplete="current-password"
                                disabled={busy}
                            />


                            {/* NEW PASSWORD */}

                            <PasswordInput
                                id="change-new-password"
                                label="New Password"
                                placeholder="Enter new password"
                                value={newPassword}
                                onChange={setNewPassword}
                                autoComplete="new-password"
                                disabled={busy}
                            />


                            {/* CONFIRM NEW PASSWORD */}

                            <PasswordInput
                                id="change-confirm-password"
                                label="Confirm New Password"
                                placeholder="Confirm new password"
                                value={confirmPassword}
                                onChange={setConfirmPassword}
                                autoComplete="new-password"
                                disabled={busy}
                            />


                            {/* PASSWORD MATCH VALIDATION */}

                            {confirmPassword &&
                                !passwordsMatch && (

                                <p className="ChangePassword-validation-error">

                                    Passwords do not match.

                                </p>

                            )}

                            {newPassword &&
                                currentPassword === newPassword && (

                                <p className="ChangePassword-validation-error">

                                    New password must be different
                                    from your current password.

                                </p>

                            )}


                            {/* =========================
                                PASSWORD REQUIREMENTS
                                ========================= */}

                            <div className="ChangePassword-requirements">

                                <h3>Password Requirements</h3>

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
                                                />

                                                <span>

                                                    {requirement.label}

                                                </span>

                                            </div>

                                        );

                                    }
                                )}

                            </div>


                            {/* =========================
                                EMAIL VERIFICATION

                                ONLY DISPLAYED WHEN
                                SUPABASE REQUIRES IT
                                ========================= */}

                            {requiresVerification && (

                                <div className="ChangePassword-verification">

                                    <div className="ChangePassword-verification-heading">

                                        <FontAwesomeIcon
                                            icon={faEnvelope}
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

                                                    : "Send Verification Code"

                                        }

                                    </button>

                                </div>

                            )}


                            {/* =========================
                                MODAL FOOTER
                                ========================= */}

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
                                        />

                                    )}

                                    {sendingCode

                                        ? "Requesting Code..."

                                        : loading

                                            ? "Updating..."

                                            : requiresVerification

                                                ? "Verify and Update"

                                                : "Update Password"

                                    }

                                </button>

                            </div>

                        </form>

                    </>

                )}

            </div>

        </div>

    );

}