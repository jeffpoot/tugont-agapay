"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import Image from "next/image";
import { useRouter } from "next/navigation";

import {
    cleanPhilippineMobile,
    normalizePhilippineMobile
} from "@/lib/phone-number";

import { createClient } from "@/lib/supabase/client";

import BarangayID from "@/components/resident/BarangayID/page";
import ChangePassword from "@/components/modals/ChangePassword/page";
import TwoFactorAuth from "@/components/modals/TwoFactorAuth/page";
import { cleanName, isValidName } from "@/lib/name-validation";
import LogoutConfirmation from "@/components/modals/LogoutConfirmation/page";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faIdCard,
    faUser,
    faEnvelope,
    faPhone,
    faLocationDot,
    faPencil,
    faAngleRight,
    faKey,
    faCamera
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   CONSTANTS
   ========================================================= */

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const imageExtensions = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
};

function formatFullName(firstName, lastName) {
    return [firstName, lastName]
        .filter(Boolean)
        .join(" ")
        .trim();
}

function normalizeName(value) {
    return value.trim().replace(/\s+/g, " ");
}

/* =========================================================
   USER SETTINGS PAGE
   ========================================================= */

export default function UserSettings() {

    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();

    /* =====================================================
       REFERENCES
       ===================================================== */

    const fileInputRef = useRef(null);
    const operationLock = useRef(false);
    const mountedRef = useRef(false);
    const previewUrlRef = useRef(null);

    const originalNameRef = useRef({
        firstName: "",
        lastName: ""
    });

    /* =====================================================
       ACCOUNT STATES
       ===================================================== */

    const [userId, setUserId] = useState(null);

    const [fullname, setFullname] = useState("");
    const [email, setEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [address, setAddress] = useState("");

    const [profilePhoto, setProfilePhoto] = useState("");
    const [photoPreview, setPhotoPreview] = useState("");
    const [photoLoadFailed, setPhotoLoadFailed] =
        useState(false);

    /* =====================================================
       SECURITY STATES
       ===================================================== */

    const [showChangePassword, setShowChangePassword] =
        useState(false);

    const [showTwoFactor, setShowTwoFactor] =
        useState(false);

    const [mfaEnabled, setMfaEnabled] = useState(null);

    /* =====================================================
       LOADING AND FEEDBACK STATES
       ===================================================== */

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [showLogoutConfirmation, setShowLogoutConfirmation] =
        useState(false);

    const [logoutError, setLogoutError] = useState("");

    const [profileLoaded, setProfileLoaded] =
        useState(false);

    const [profileRetry, setProfileRetry] = useState(0);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    /* =====================================================
       DERIVED VALUES
       ===================================================== */

    const busy =
        loading ||
        saving ||
        uploading ||
        loggingOut;

    const controlsDisabled =
        !userId ||
        !profileLoaded ||
        busy ||
        showChangePassword ||
        showTwoFactor;

    const displayedPhoto =
        photoPreview || profilePhoto;

    const invalidPhoneNumber = Boolean(
        phoneNumber.trim() &&
        !normalizePhilippineMobile(phoneNumber)
    );

    /* =====================================================
       COMPONENT LIFECYCLE
       ===================================================== */

    useEffect(() => {

        mountedRef.current = true;

        return () => {

            mountedRef.current = false;

            if (previewUrlRef.current) {

                URL.revokeObjectURL(
                    previewUrlRef.current
                );

                previewUrlRef.current = null;

            }

        };

    }, []);

    useEffect(() => {
        setPhotoLoadFailed(false);
    }, [displayedPhoto]);

    /* =====================================================
       CLEAR PHOTO PREVIEW
       ===================================================== */

    function clearPhotoPreview() {

        if (previewUrlRef.current) {

            URL.revokeObjectURL(
                previewUrlRef.current
            );

            previewUrlRef.current = null;

        }

        if (mountedRef.current) {
            setPhotoPreview("");
        }

    }

    /* =====================================================
       VERIFY AUTHENTICATED USER
       ===================================================== */

    async function getAuthenticatedUser() {

        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser();

        if (
            authError ||
            !user ||
            user.id !== userId
        ) {

            throw new Error(
                "Your session could not be verified. Please log in again."
            );

        }

        return user;

    }

    /* =====================================================
       LOAD RESIDENT PROFILE
       ===================================================== */

    useEffect(() => {

        let active = true;

        async function loadProfile() {

            setLoading(true);
            setProfileLoaded(false);
            setError("");
            setMessage("");

            try {

                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (!active) return;

                if (authError) {

                    throw new Error(
                        "Unable to verify your account. Please try again."
                    );

                }

                if (!user) {

                    router.replace("/login");

                    return;

                }

                setUserId(user.id);

                const {
                    data: profile,
                    error: profileError
                } = await supabase
                    .from("profiles")
                    .select(`
                        first_name,
                        last_name,
                        email,
                        phone_number,
                        address,
                        profile_photo_url
                    `)
                    .eq("id", user.id)
                    .single();

                if (profileError || !profile) {

                    throw new Error(
                        "Unable to load your profile information."
                    );

                }

                if (!active) return;

                originalNameRef.current = {
                    firstName: profile.first_name || "",
                    lastName: profile.last_name || ""
                };

                setFullname(
                    formatFullName(
                        profile.first_name,
                        profile.last_name
                    )
                );

                // Supabase Auth is the authoritative login email.
                setEmail(
                    user.email ||
                    profile.email ||
                    ""
                );

                setPhoneNumber(
                    profile.phone_number || ""
                );

                setAddress(
                    profile.address || ""
                );

                setProfilePhoto(
                    profile.profile_photo_url || ""
                );

                setProfileLoaded(true);

            } catch (err) {

                if (active) {

                    setError(
                        err.message ||
                        "Unable to load your account information."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        }

        loadProfile();

        return () => {
            active = false;
        };

    }, [
        supabase,
        router,
        profileRetry
    ]);

    /* =====================================================
       LOAD TWO-FACTOR AUTHENTICATION STATUS
       ===================================================== */

    useEffect(() => {

        if (!userId) return;

        let active = true;

        setMfaEnabled(null);

        async function loadMfaStatus() {

            try {

                const {
                    data,
                    error
                } = await supabase.auth.mfa.listFactors();

                if (error) throw error;

                const enabled =
                    (data?.totp || []).some(
                        factor =>
                            factor.status === "verified"
                    );

                if (active) {
                    setMfaEnabled(enabled);
                }

            } catch {

                if (active) {
                    setMfaEnabled(null);
                }

            }

        }

        loadMfaStatus();

        return () => {
            active = false;
        };

    }, [
        supabase,
        userId,
        showTwoFactor
    ]);

    /* =====================================================
       PREPARE PROFILE NAME
       ===================================================== */

    function prepareName() {

        const enteredName = normalizeName(fullname);

        if (!enteredName) {

            throw new Error(
                "Please enter your full name."
            );

        }

        const originalName = normalizeName(
            formatFullName(
                originalNameRef.current.firstName,
                originalNameRef.current.lastName
            )
        );

        // Do not split or alter an unchanged existing name.
        if (enteredName === originalName) {

            return {
                firstName:
                    originalNameRef.current.firstName,

                lastName:
                    originalNameRef.current.lastName
            };

        }

        /*
         * Retain the original full-name input interface.
         * Preserve the existing surname when possible.
         */

        const existingLastName =
            normalizeName(
                originalNameRef.current.lastName
            );

        if (
            existingLastName &&
            enteredName.endsWith(
                ` ${existingLastName}`
            )
        ) {

            const firstName = enteredName
                .slice(
                    0,
                    -existingLastName.length
                )
                .trim();

            return {
                firstName,
                lastName: existingLastName
            };

        }

        // Fallback to the existing name-splitting convention.
        const nameParts = enteredName.split(" ");

        return {
            firstName: nameParts.shift() || "",
            lastName: nameParts.join(" ")
        };

    }

    /* =====================================================
       SAVE PROFILE INFORMATION
       ===================================================== */

    async function handleSaveChanges(event) {

        event.preventDefault();

        if (
            controlsDisabled ||
            operationLock.current
        ) {
            return;
        }

        setError("");
        setMessage("");

        if (!isValidName(fullname)) {
            setError("Please enter a valid full name without numbers or unsupported special characters.");
            return;
        }

        let preparedName;

        try {

            preparedName = prepareName();

        } catch (err) {

            setError(err.message);

            return;

        }

        const {
            firstName,
            lastName
        } = preparedName;

        if (
            firstName.length > 100 ||
            lastName.length > 100
        ) {

            setError(
                "First and last names must not exceed 100 characters each."
            );

            return;
        }

        const requestedEmail =
            email.trim();

        if (
            !requestedEmail ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                requestedEmail
            )
        ) {

            setError(
                "Please enter a valid email address."
            );

            return;

        }

        if (requestedEmail.length > 255) {

            setError(
                "The email address is too long."
            );

            return;

        }

        const normalizedPhone =
            normalizePhilippineMobile(phoneNumber);

        if (
            phoneNumber.trim() &&
            !normalizedPhone
        ) {

            setError(
                "Enter a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX)."
            );

            return;

        }

        operationLock.current = true;

        setSaving(true);

        let profileSaved = false;

        try {

            /* =============================================
               STEP 1 — VERIFY ACCOUNT
               ============================================= */

            const user =
                await getAuthenticatedUser();

            /* =============================================
               STEP 2 — UPDATE PROFILE
               ============================================= */

            const {
                data: updatedProfile,
                error: updateError
            } = await supabase
                .from("profiles")
                .update({
                    first_name: firstName,
                    last_name: lastName,
                    phone_number:
                        normalizedPhone || null,
                    address: address.trim()
                })
                .eq("id", user.id)
                .select(`
                    first_name,
                    last_name,
                    phone_number,
                    address
                `)
                .single();

            if (
                updateError ||
                !updatedProfile
            ) {

                throw new Error(
                    "Unable to save your profile information."
                );

            }

            profileSaved = true;

            originalNameRef.current = {
                firstName:
                    updatedProfile.first_name || "",

                lastName:
                    updatedProfile.last_name || ""
            };

            if (mountedRef.current) {

                setFullname(
                    formatFullName(
                        updatedProfile.first_name,
                        updatedProfile.last_name
                    )
                );

                setPhoneNumber(
                    updatedProfile.phone_number || ""
                );

                setAddress(
                    updatedProfile.address || ""
                );

            }

            /* =============================================
               STEP 3 — REQUEST EMAIL CHANGE IF NECESSARY
               ============================================= */

            const currentEmail =
                user.email || "";

            const emailChanged =
                requestedEmail.toLowerCase() !==
                currentEmail.toLowerCase();

            if (emailChanged) {

                const {
                    data: authData,
                    error: emailError
                } = await supabase.auth.updateUser({
                    email: requestedEmail
                });

                if (emailError) {

                    throw new Error(
                        "Your profile was saved, but the email change could not be requested."
                    );

                }

                if (!mountedRef.current) return;

                const confirmedEmail =
                    authData?.user?.email ||
                    currentEmail;

                /*
                 * Do not display an unconfirmed email as
                 * the account's active login email.
                 */

                setEmail(confirmedEmail);

                if (
                    confirmedEmail.toLowerCase() ===
                    requestedEmail.toLowerCase()
                ) {

                    setMessage(
                        "Profile information and email updated successfully."
                    );

                } else {

                    setMessage(
                        "Profile saved. An email change was requested. Follow the confirmation instructions sent to your email address."
                    );

                }

            } else if (mountedRef.current) {

                setEmail(currentEmail);

                setMessage(
                    "Profile information saved successfully."
                );

            }

        } catch (err) {

            if (mountedRef.current) {

                setError(
                    profileSaved
                        ? "Your profile information was saved, but the email change could not be completed or confirmed."
                        : err.message ||
                          "Unable to save your profile information."
                );

            }

        } finally {

            operationLock.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }

        }

    }

    /* =====================================================
       OPEN PROFILE PHOTO FILE PICKER
       ===================================================== */

    function openPhotoPicker() {

        if (
            controlsDisabled ||
            operationLock.current
        ) {
            return;
        }

        fileInputRef.current?.click();

    }

    /* =====================================================
       UPLOAD PROFILE PHOTO
       ===================================================== */

    async function handlePhotoUpload(event) {

        const input = event.target;

        const file = input.files?.[0];

        input.value = "";

        if (
            !file ||
            controlsDisabled ||
            operationLock.current
        ) {
            return;
        }

        setError("");
        setMessage("");

        const extension =
            imageExtensions[file.type];

        if (!extension) {

            setError(
                "Please select a JPG, PNG, or WebP image."
            );

            return;

        }

        if (file.size === 0) {

            setError(
                "The selected image is empty."
            );

            return;

        }

        if (file.size > MAX_PHOTO_SIZE) {

            setError(
                "The profile photo must not exceed 5 MB."
            );

            return;

        }

        operationLock.current = true;

        setUploading(true);

        let storageUploaded = false;

        try {

            /* =============================================
               STEP 1 — VERIFY ACCOUNT
               ============================================= */

            const user =
                await getAuthenticatedUser();

            if (!mountedRef.current) return;

            /* =============================================
               STEP 2 — CREATE TEMPORARY PREVIEW
               ============================================= */

            clearPhotoPreview();

            const previewUrl =
                URL.createObjectURL(file);

            previewUrlRef.current = previewUrl;

            setPhotoPreview(previewUrl);
            setPhotoLoadFailed(false);

            /* =============================================
               STEP 3 — UPLOAD PROFILE PHOTO
               ============================================= */

            const filePath =
                `${user.id}/profile.${extension}`;

            const {
                error: uploadError
            } = await supabase.storage
                .from("profile-photos")
                .upload(filePath, file, {
                    upsert: true,
                    contentType: file.type
                });

            if (uploadError) {

                throw new Error(
                    "Unable to upload your profile photo."
                );

            }

            storageUploaded = true;

            /* =============================================
               STEP 4 — GENERATE PHOTO URL
               ============================================= */

            const {
                data: publicUrlData
            } = supabase.storage
                .from("profile-photos")
                .getPublicUrl(filePath);

            if (!publicUrlData?.publicUrl) {

                throw new Error(
                    "Unable to retrieve the profile photo URL."
                );

            }

            const publicUrl = new URL(
                publicUrlData.publicUrl
            );

            // Avoid displaying an outdated cached image.
            publicUrl.searchParams.set(
                "t",
                String(Date.now())
            );

            const photoUrl =
                publicUrl.toString();

            /* =============================================
               STEP 5 — SAVE PHOTO URL
               ============================================= */

            const {
                data: updatedProfile,
                error: updateError
            } = await supabase
                .from("profiles")
                .update({
                    profile_photo_url: photoUrl
                })
                .eq("id", user.id)
                .select("profile_photo_url")
                .single();

            if (
                updateError ||
                !updatedProfile?.profile_photo_url
            ) {

                throw new Error(
                    "Unable to confirm the profile photo update."
                );

            }

            /* =============================================
               STEP 6 — DISPLAY SAVED PHOTO
               ============================================= */

            if (mountedRef.current) {

                setProfilePhoto(
                    updatedProfile.profile_photo_url
                );

                setPhotoLoadFailed(false);

                setMessage(
                    "Profile photo updated successfully."
                );

            }

        } catch (err) {

            if (mountedRef.current) {

                setError(
                    storageUploaded
                        ? "The image was uploaded, but the profile update could not be confirmed. Reload your profile before trying again."
                        : err.message ||
                          "Unable to upload your profile photo."
                );

            }

        } finally {

            // Remove the temporary image and display the saved URL.
            clearPhotoPreview();

            operationLock.current = false;

            if (mountedRef.current) {
                setUploading(false);
            }

        }

    }

    /* =====================================================
        LOGOUT CONFIRMATION
        ===================================================== */

        function openLogoutConfirmation() {
            if (
                busy ||
                operationLock.current ||
                showChangePassword ||
                showTwoFactor
            ) {
                return;
            }

            setLogoutError("");
            setShowLogoutConfirmation(true);
        }

        function closeLogoutConfirmation() {
            if (loggingOut) return;

            setLogoutError("");
            setShowLogoutConfirmation(false);
        }

        /* =====================================================
        LOGOUT
        ===================================================== */

        async function handleLogout() {
            if (
                busy ||
                operationLock.current ||
                showChangePassword ||
                showTwoFactor
            ) {
                return;
            }

            operationLock.current = true;

            setLoggingOut(true);
            setLogoutError("");
            setError("");
            setMessage("");

            try {
                const { error: signOutError } =
                    await supabase.auth.signOut();

                if (signOutError) {
                    throw new Error(
                        "Unable to log out. Please try again."
                    );
                }

                setShowLogoutConfirmation(false);

                router.replace("/login");
                router.refresh();

            } catch (err) {
                if (mountedRef.current) {
                    setLogoutError(
                        err.message ||
                        "Unable to log out. Please try again."
                    );
                }

            } finally {
                operationLock.current = false;

                if (mountedRef.current) {
                    setLoggingOut(false);
                }
            }
        }

    /* =====================================================
       LOADING STATE
       ===================================================== */

    if (loading) {

        return (
            <main>

                <p role="status">
                    Loading account information...
                </p>

            </main>
        );

    }

    /* =====================================================
       PROFILE LOADING ERROR
       ===================================================== */

    if (!profileLoaded) {

        return (
            <main>

                <div className="Resident-UserSettings-container">

                    <h1>User Settings</h1>

                    <p role="alert">
                        {error ||
                            "Unable to load your account information."}
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            setProfileRetry(
                                value => value + 1
                            )
                        }
                        disabled={loggingOut}
                    >
                        Retry
                    </button>

                    <button
                        type="button"
                        className="logout-button"
                        onClick={openLogoutConfirmation}
                        disabled={loggingOut}
                    >
                        {loggingOut
                            ? "Logging out..."
                            : "Logout"}
                    </button>

                </div>

                <LogoutConfirmation
                    isOpen={showLogoutConfirmation}
                    onClose={closeLogoutConfirmation}
                    onConfirm={handleLogout}
                    loading={loggingOut}
                    error={logoutError}
                    role="resident"
                />
                
            </main>
        );

    }

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <main>

            <div className="Resident-UserSettings-container">

                <h1>User Settings</h1>

                {/* Feedback Messages */}

                {error && (
                    <p role="alert">
                        {error}
                    </p>
                )}

                {message && (
                    <p role="status">
                        {message}
                    </p>
                )}

                {/* =========================================
                   ACCOUNT PROFILE FORM
                   ========================================= */}

                <form
                    onSubmit={handleSaveChanges}
                    aria-busy={saving || uploading}
                >

                    {/* Account Profile */}

                    <div className="Resident-Account-Profile">

                        <div>

                            <FontAwesomeIcon
                                icon={faIdCard}
                                aria-hidden="true"
                            />

                            <h2>Account Information</h2>

                        </div>

                        {/* Profile Photo Section */}

                        <div className="Resident-Profile-Header">

                            <div
                                className="Resident-Profile-Photo-Container"
                                role="button"
                                tabIndex={
                                    controlsDisabled
                                        ? -1
                                        : 0
                                }
                                aria-label="Change profile photo"
                                aria-disabled={controlsDisabled}
                                onClick={openPhotoPicker}
                                onKeyDown={event => {

                                    if (
                                        event.key === "Enter" ||
                                        event.key === " "
                                    ) {

                                        event.preventDefault();

                                        openPhotoPicker();

                                    }

                                }}
                            >

                                {displayedPhoto &&
                                    !photoLoadFailed ? (

                                        <Image
                                            src={displayedPhoto}
                                            alt="Resident profile photo"
                                            width={100}
                                            height={100}
                                            className="Resident-Profile-Photo"
                                            unoptimized
                                            onError={() =>
                                                setPhotoLoadFailed(true)
                                            }
                                        />

                                    ) : (

                                        <FontAwesomeIcon
                                            icon={faUser}
                                            className="Resident-Profile-Photo-Placeholder"
                                            aria-hidden="true"
                                        />

                                    )}

                                <div className="Resident-Profile-Photo-Overlay">

                                    <FontAwesomeIcon
                                        icon={faCamera}
                                        aria-hidden="true"
                                    />

                                </div>

                            </div>

                            {/* Hidden File Input */}

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                aria-label="Select profile photo"
                                hidden
                                disabled={controlsDisabled}
                                onChange={handlePhotoUpload}
                            />

                            {/* Profile Description */}

                            <div className="Resident-Profile-Description">

                                <h3>Profile Photo</h3>

                                <p>
                                    Upload a photo to personalize your account.
                                </p>

                                <p>
                                    JPEG, PNG, or WebP
                                    <br />
                                    Maximum 5 MB
                                    <br />
                                    Recommended: 400 × 400 px or higher
                                    <br />
                                    Square image recommended
                                </p>

                            </div>

                            {/* Edit Photo Button */}

                            <button
                                type="button"
                                className="Resident-Edit-Profile-Photo-Bttn"
                                onClick={openPhotoPicker}
                                disabled={controlsDisabled}
                            >

                                <FontAwesomeIcon
                                    icon={faPencil}
                                    aria-hidden="true"
                                />

                                {uploading
                                    ? "Uploading..."
                                    : "Edit Profile Photo"}

                            </button>

                        </div>

                    </div>

                    {/* =====================================
                       ACCOUNT INFORMATION FIELDS
                       ===================================== */}

                    <div className="Resident-Top-Account-Information-Container">

                        {/* Full Name */}

                        <div>

                            <FontAwesomeIcon
                                icon={faUser}
                                aria-hidden="true"
                            />

                            <h2>Full Name</h2>

                            <label htmlFor="fullname">
                                Full Name
                            </label>

                            <input
                                id="fullname"
                                type="text"
                                autoComplete="name"
                                placeholder="Enter your full name"
                                className="register-input"
                                value={fullname}
                                onChange={event =>
                                    setFullname(cleanName(event.target.value))
                                }
                                maxLength={201}
                                disabled={controlsDisabled}
                                required
                            />

                            <FontAwesomeIcon
                                icon={faPencil}
                                aria-hidden="true"
                            />

                        </div>

                        {/* Email */}

                        <div>

                            <FontAwesomeIcon
                                icon={faEnvelope}
                                aria-hidden="true"
                            />

                            <h2>Email</h2>

                            <label htmlFor="email">
                                Email
                            </label>

                            <input
                                id="email"
                                type="email"
                                autoComplete="email"
                                placeholder="Enter your email"
                                className="register-input"
                                value={email}
                                onChange={event =>
                                    setEmail(
                                        event.target.value
                                    )
                                }
                                maxLength={255}
                                disabled={controlsDisabled}
                                required
                            />

                            <FontAwesomeIcon
                                icon={faPencil}
                                aria-hidden="true"
                            />

                        </div>

                        {/* Phone Number */}

                        <div>

                            <FontAwesomeIcon
                                icon={faPhone}
                                aria-hidden="true"
                            />

                            <h2>Phone Number</h2>

                            <label htmlFor="phoneNumber">
                                Phone Number
                            </label>

                            <input
                                id="phoneNumber"
                                type="tel"
                                inputMode="tel"
                                autoComplete="tel"
                                maxLength={13}
                                aria-invalid={invalidPhoneNumber}
                                placeholder="09XXXXXXXXX or +639XXXXXXXXX"
                                title="Enter a valid Philippine mobile number."
                                className="register-input"
                                value={phoneNumber}
                                onChange={event =>
                                    setPhoneNumber(
                                        cleanPhilippineMobile(
                                            event.target.value
                                        )
                                    )
                                }
                                disabled={controlsDisabled}
                            />

                            <FontAwesomeIcon
                                icon={faPencil}
                                aria-hidden="true"
                            />

                        </div>

                        {/* Address */}

                        <div>

                            <FontAwesomeIcon
                                icon={faLocationDot}
                                aria-hidden="true"
                            />

                            <h2>Address</h2>

                            <label htmlFor="address">
                                Address
                            </label>

                            <input
                                id="address"
                                type="text"
                                autoComplete="street-address"
                                placeholder="Enter your address"
                                className="register-input"
                                value={address}
                                onChange={event =>
                                    setAddress(
                                        event.target.value
                                    )
                                }
                                disabled={controlsDisabled}
                            />

                            <FontAwesomeIcon
                                icon={faPencil}
                                aria-hidden="true"
                            />

                        </div>

                    </div>

                    {/* Save Profile Button */}

                    <button
                        type="submit"
                        disabled={
                            controlsDisabled ||
                            invalidPhoneNumber
                        }
                    >
                        {saving
                            ? "Saving..."
                            : "Save Changes"}
                    </button>

                </form>

                {/* =========================================
                   BARANGAY ID VERIFICATION
                   ========================================= */}

                {userId && (
                    <BarangayID
                        key={userId}
                        userId={userId}
                    />
                )}

                {/* =========================================
                   SECURITY AND PRIVACY
                   ========================================= */}

                <div className="Resident-SecurityAndPrivacy-Container">

                    <FontAwesomeIcon
                        icon={faKey}
                        aria-hidden="true"
                    />

                    <h2>Security and Privacy</h2>

                    {/* Change Password */}

                    <button
                        type="button"
                        className="resident-security-row"
                        disabled={controlsDisabled}
                        aria-haspopup="dialog"
                        aria-expanded={showChangePassword}
                        onClick={() => {

                            if (!operationLock.current) {
                                setShowChangePassword(true);
                            }

                        }}
                    >

                        <span>Change Password</span>

                        <FontAwesomeIcon
                            icon={faAngleRight}
                            aria-hidden="true"
                        />

                    </button>

                    {/* Two-Factor Authentication */}

                    <button
                        type="button"
                        className="resident-security-row"
                        disabled={controlsDisabled}
                        aria-haspopup="dialog"
                        aria-expanded={showTwoFactor}
                        onClick={() => {

                            if (!operationLock.current) {
                                setShowTwoFactor(true);
                            }

                        }}
                    >

                        <span>

                            Two-Factor Authentication

                            <small
                                className={
                                    mfaEnabled === true
                                        ? "resident-mfa-enabled"
                                        : "resident-mfa-status"
                                }
                            >

                                {mfaEnabled === null
                                    ? "Status unavailable"
                                    : mfaEnabled
                                        ? "Enabled"
                                        : "Not configured"}

                            </small>

                        </span>

                        <FontAwesomeIcon
                            icon={faAngleRight}
                            aria-hidden="true"
                        />

                    </button>

                </div>

                {/* =========================================
                   LOGOUT
                   ========================================= */}

                <button
                    type="button"
                    className="logout-button"
                    onClick={openLogoutConfirmation}
                    disabled={controlsDisabled}
                >
                    {loggingOut
                        ? "Logging out..."
                        : "Logout"}
                </button>

            </div>

            {/* =============================================
               CHANGE PASSWORD MODAL
               ============================================= */}

            <ChangePassword
                isOpen={showChangePassword}
                onClose={() =>
                    setShowChangePassword(false)
                }
                role="resident"
            />

            {/* =============================================
               TWO-FACTOR AUTHENTICATION MODAL
               ============================================= */}

            <TwoFactorAuth
                isOpen={showTwoFactor}
                onClose={() =>
                    setShowTwoFactor(false)
                }
                onStatusChange={setMfaEnabled}
                role="resident"
            />

            <LogoutConfirmation
                isOpen={showLogoutConfirmation}
                onClose={closeLogoutConfirmation}
                onConfirm={handleLogout}
                loading={loggingOut}
                error={logoutError}
                role="resident"
            />

            </main>
    );
}   