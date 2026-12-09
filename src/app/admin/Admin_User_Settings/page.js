"use client";

import "@/app/style/admin.css";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import ChangePassword from "@/components/modals/ChangePassword/page";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import TwoFactorAuth from "@/components/modals/TwoFactorAuth/page";
import { cleanName, isValidName } from "@/lib/name-validation";
import LogoutConfirmation from "@/components/modals/LogoutConfirmation/page";

import {
    faIdCard,
    faUser,
    faEnvelope,
    faPhone,
    faLocationDot,
    faPencil,
    faAngleRight,
    faKey,
    faCamera,
} from "@fortawesome/free-solid-svg-icons";

export default function UserSettings() {
    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();
    const fileInputRef = useRef(null);

    const [userId, setUserId] = useState(null);

    const [fullname, setFullname] = useState("");
    const [email, setEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [address, setAddress] = useState("");
    const [profilePhoto, setProfilePhoto] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [showLogoutConfirmation, setShowLogoutConfirmation] =
        useState(false);

    const [logoutError, setLogoutError] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [profileReady, setProfileReady] = useState(false);
    const busy =
    saving ||
    uploading ||
    loggingOut;
    const [showChangePassword, setShowChangePassword] =
    useState(false);

    const [showTwoFactor, setShowTwoFactor] =
    useState(false);

    const [mfaEnabled, setMfaEnabled] =
        useState(null);

    useEffect(() => {
        if (!profileReady) return;
        let active = true;
        async function loadMfaStatus() {
            const { data, error } =
                await supabase.auth.mfa.listFactors();
            if (!active) return;
            if (error) {
                setMfaEnabled(null);
                return;
            }
            const enabled = data.totp.some(
                factor => factor.status === "verified"
            );
            setMfaEnabled(enabled);
        }
        loadMfaStatus();
        return () => {
            active = false;

        };

    }, [profileReady, supabase]);



    // Load authenticated user's profile
    useEffect(() => {
        const loadProfile = async () => {
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                router.replace("/login");
                return;
            }

            setUserId(user.id);

            const { data, error: profileError } = await supabase
                .from("profiles")
                .select(
                    "first_name, last_name, email, phone_number, address, profile_photo_url"
                )
                .eq("id", user.id)
                .single();

            if (profileError) {
                setError(profileError.message);
                setLoading(false);
                return;
            }

            setFullname(
                [data.first_name, data.last_name]
                    .filter(Boolean)
                    .join(" ")
            );

            setEmail(user.email || data.email || "");
            setPhoneNumber(data.phone_number || "");
            setAddress(data.address || "");
            setProfilePhoto(data.profile_photo_url || "");
            setProfileReady(true);

            setLoading(false);
        };

        loadProfile();
    }, [router, supabase]);

    // Save profile information
    const handleSaveChanges = async (e) => {
        e.preventDefault();

        if (!userId || !profileReady || busy) return;

        setSaving(true);
        setError("");
        setMessage("");

        const nameParts = fullname.trim().split(/\s+/);
        const firstName = nameParts.shift() || "";
        const lastName = nameParts.join(" ");

        if (!isValidName(fullname)) {
            setError("Please enter a valid full name without numbers or unsupported special characters.");
            setSaving(false);
            return;
        }

        const { error: updateError } = await supabase
            .from("profiles")
            .update({
                first_name: firstName,
                last_name: lastName,
                phone_number: phoneNumber.trim(),
                address: address.trim(),
            })
            .eq("id", userId);

        if (updateError) {
            setError(updateError.message);
            setSaving(false);
            return;
        }

        // Update email through Supabase Auth if changed
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (email.trim() !== user?.email) {
            const { error: emailError } =
                await supabase.auth.updateUser({
                    email: email.trim(),
                });

            if (emailError) {
                setError(
                    "Your other profile information was saved, but the email could not be updated: " +
                    emailError.message
                );
                setSaving(false);
                return;
            }

            setMessage(
                "Profile saved. Please check your email to confirm your new email address."
            );
        } else {
            setMessage("Profile information saved successfully.");
        }

        setSaving(false);
    };

    // Upload profile photo
    const handlePhotoUpload = async (e) => {
        const file = e.target.files?.[0];

        if (!file || !userId || !profileReady || busy) return;

        setError("");
        setMessage("");

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Please select a JPG, PNG, or WEBP image.");
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("The profile photo must not exceed 5 MB.");
            e.target.value = "";
            return;
        }

        // Display preview immediately
        const previousPhoto = profilePhoto;
        const previewUrl = URL.createObjectURL(file);
        setProfilePhoto(previewUrl);

        setUploading(true);

        try {
            const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type];
            const filePath = `${userId}/profile.${extension}`;

            // Upload to Supabase Storage
            const { error: uploadError } = await supabase.storage
                .from("profile-photos")
                .upload(filePath, file, {
                    upsert: true,
                    contentType: file.type,
                });

            if (uploadError) throw uploadError;

            // Generate public URL
            const { data: publicUrlData } = supabase.storage
                .from("profile-photos")
                .getPublicUrl(filePath);

            const photoUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;

            // Update profiles table
            const { data: updatedProfile, error: updateError } = await supabase
                .from("profiles")
                .update({
                    profile_photo_url: photoUrl,
                })
                .eq("id", userId)
                .select("profile_photo_url")
                .single();

            if (updateError) throw updateError;

            if (!updatedProfile) {
                throw new Error("Profile photo URL was not saved.");
            }

            // Display the actual Supabase URL
            setProfilePhoto(photoUrl);

            setMessage("Profile photo updated successfully.");
        } catch (error) {
            setProfilePhoto(previousPhoto);
            console.error("Profile photo upload error:", error);
            console.log("Error message:", error?.message);
            console.log("Error code:", error?.code);
            console.log("Error details:", error?.details);
            console.log("Error hint:", error?.hint);
            console.log("Full error:", JSON.stringify(error));

            setError(
                error?.message ||
                error?.details ||
                "Failed to upload profile photo. Check the browser console."
            );
        } finally {
            URL.revokeObjectURL(previewUrl);
            setUploading(false);
            e.target.value = "";
        }
    };

    
    // Logout confirmation
    function openLogoutConfirmation() {
        if (loggingOut) return;

        setLogoutError("");
        setShowLogoutConfirmation(true);
    }

    function closeLogoutConfirmation() {
        if (loggingOut) return;

        setLogoutError("");
        setShowLogoutConfirmation(false);
    }

    // Sign out
    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);
        setLogoutError("");
        setError("");

        try {
            const { error: signOutError } =
                await supabase.auth.signOut();

            if (signOutError) {
                throw signOutError;
            }

            setShowLogoutConfirmation(false);
            router.replace("/login");

        } catch (error) {
            setLogoutError(
                error?.message ||
                "Unable to log out. Please try again."
            );

            setLoggingOut(false);
        }
    };

    if (loading) {
        return <p>Loading account information...</p>;
    }

    return (
        <main className="admin-user-settings-page">
            <div className="Admin-UserSettings-container">
                <h1>User Settings</h1>

                {error && <p role="alert">{error}</p>}
                {message && <p role="status">{message}</p>}

                <form onSubmit={handleSaveChanges}>

                    {/* Account Profile */}
                    <div className="Admin-Account-Profile">

                        <div>
                            <FontAwesomeIcon icon={faIdCard} />
                            <h2>Account Information</h2>
                        </div>

                        {/* Profile Photo Section */}
                        <div className="Admin-Profile-Header">

                            <div
                                className="Admin-Profile-Photo-Container"
                                onClick={() =>
                                    !busy && profileReady && fileInputRef.current?.click()
                                }
                                role="button"
                                aria-label="Change profile photo"
                                aria-disabled={busy || !profileReady}
                                tabIndex={busy || !profileReady ? -1 : 0}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === "Enter" ||
                                        e.key === " "
                                    ) {
                                        e.preventDefault();
                                        !busy && profileReady && fileInputRef.current?.click();
                                    }
                                }}
                            >
                                {profilePhoto ? (
                                    <Image
                                        src={profilePhoto || "/default-profile.png"}
                                        alt="Barangay official profile photo"
                                        width={100}
                                        height={100}
                                        className="Admin-Profile-Photo"
                                        unoptimized
                                    />
                                ) : (
                                    <FontAwesomeIcon
                                        icon={faUser}
                                        className="Admin-Profile-Photo-Placeholder"
                                    />
                                )}

                                <div className="Admin-Profile-Photo-Overlay">
                                    <FontAwesomeIcon icon={faCamera} />
                                </div>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                hidden
                                onChange={handlePhotoUpload}
                            />

                            {/* Profile Description */}
                            <div className="Admin-Profile-Description">
                                <h3>Profile Photo</h3>
                                <p>
                                    Upload a photo to personalize your account.
                                </p>
                                <p>
                                    JPEG, PNG, or WEBP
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
                                className="Admin-Edit-Profile-Photo-Bttn"
                                onClick={() =>
                                    !busy && profileReady && fileInputRef.current?.click()
                                }
                                disabled={busy || !profileReady}
                            >
                                <FontAwesomeIcon icon={faPencil} />
                                {uploading
                                    ? "Uploading..."
                                    : "Edit Profile Photo"}
                            </button>

                        </div>
                    </div>

                    {/* Account Information Fields */}
                    <div className="Admin-Top-Account-Information-Container">

                        {/* Full Name */}
                        <div>
                            <FontAwesomeIcon icon={faUser} />
                            <h2>Full Name</h2>
                            <label htmlFor="fullname">
                                Full Name
                            </label>
                            <input
                                id="fullname"
                                type="text"
                                placeholder="Enter your full name"
                                className="admin-settings-input"
                                value={fullname}
                                onChange={e =>
                                    setFullname(cleanName(e.target.value))
                                }
                                autoComplete="name"
                                required
                            />
                            <FontAwesomeIcon icon={faPencil} />
                        </div>

                        {/* Email */}
                        <div>
                            <FontAwesomeIcon icon={faEnvelope} />
                            <h2>Email</h2>
                            <label htmlFor="email">Email</label>
                            <input
                                id="email"
                                type="email"
                                placeholder="Enter your email"
                                className="admin-settings-input"
                                value={email}
                                onChange={(e) =>
                                    setEmail(e.target.value)
                                }
                                required
                            />
                            <FontAwesomeIcon icon={faPencil} />
                        </div>

                        {/* Phone Number */}
                        <div>
                            <FontAwesomeIcon icon={faPhone} />
                            <h2>Phone Number</h2>
                            <label htmlFor="phoneNumber">
                                Phone Number
                            </label>
                            <input
                                id="phoneNumber"
                                type="tel"
                                placeholder="Enter your phone number"
                                className="admin-settings-input"
                                value={phoneNumber}
                                onChange={(e) =>
                                    setPhoneNumber(e.target.value)
                                }
                            />
                            <FontAwesomeIcon icon={faPencil} />
                        </div>

                        {/* Address */}
                        <div>
                            <FontAwesomeIcon icon={faLocationDot} />
                            <h2>Address</h2>
                            <label htmlFor="address">
                                Address
                            </label>
                            <input
                                id="address"
                                type="text"
                                placeholder="Enter your address"
                                className="admin-settings-input"
                                value={address}
                                onChange={(e) =>
                                    setAddress(e.target.value)
                                }
                            />
                            <FontAwesomeIcon icon={faPencil} />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={busy || !profileReady}
                    >
                        {saving ? "Saving..." : "Save Changes"}
                    </button>

                </form>

               {/* Security and Privacy */}

            <div className="Admin-SecurityAndPrivacy-Container">

                <FontAwesomeIcon icon={faKey} />

                <h2>Security and Privacy</h2>


                {/* Change Password */}

                <button
                    type="button"
                    className="admin-settings-security-row"
                    disabled={busy || !profileReady}
                    aria-expanded={showChangePassword}
                    aria-haspopup="dialog"
                    onClick={() => setShowChangePassword(true)}
                >

                    <span>Change Password</span>

                    <FontAwesomeIcon icon={faAngleRight} />

                </button>


                {/* Two-Factor Authentication */}

                <button
                    type="button"
                    className="admin-settings-security-row"
                    disabled={busy || !profileReady}
                    aria-expanded={showTwoFactor}
                    aria-haspopup="dialog"
                    onClick={() => setShowTwoFactor(true)}
                >

                    <span>

                        Two-Factor Authentication

                        <small
                            className={
                                mfaEnabled
                                    ? "settings-mfa-enabled"
                                    : "settings-mfa-disabled"
                            }
                        >

                            {mfaEnabled === null

                                ? "Status unavailable"

                                : mfaEnabled

                                    ? "Enabled"

                                    : "Not configured"

                            }

                        </small>

                    </span>

                    <FontAwesomeIcon icon={faAngleRight} />

                </button>

            </div>

                {/* Logout */}
                <button
                    type="button"
                    className="logout-button"
                    onClick={openLogoutConfirmation}
                    disabled={busy}
                >
                    {loggingOut ? "Logging out..." : "Logout"}
                </button>

            </div>

            {/* Universal Change Password Modal */}

            <ChangePassword
                isOpen={showChangePassword}
                onClose={() =>
                    setShowChangePassword(false)
                }
                role="admin"
            />

            {/* Two-Factor Authentication Modal */}

            <TwoFactorAuth
                isOpen={showTwoFactor}
                onClose={() =>
                    setShowTwoFactor(false)
                }
                onStatusChange={setMfaEnabled}
                role="admin"
            />

            {/* Logout Confirmation Modal */}

            <LogoutConfirmation
                isOpen={showLogoutConfirmation}
                onClose={closeLogoutConfirmation}
                onConfirm={handleLogout}
                loading={loggingOut}
                error={logoutError}
                role="admin"
            />
        </main>
    );
}
