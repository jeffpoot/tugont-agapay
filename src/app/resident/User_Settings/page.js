
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { cleanPhilippineMobile, normalizePhilippineMobile } from "@/lib/phone-number";
import { createClient } from "@/lib/supabase/client";
import BarangayID from "@/components/resident/BarangayID/page";
import ChangePassword from "@/components/modals/ChangePassword/page";
import TwoFactorAuth from "@/components/modals/TwoFactorAuth/page";
import "@/app/style/resident.css";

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
    faCamera,
} from "@fortawesome/free-solid-svg-icons";

export default function UserSettings() {
    const supabase = useMemo(() => createClient(), []);
    const router = useRouter();
    const fileInputRef = useRef(null);

    const [userId, setUserId] = useState(null);
    const [showChangePassword, setShowChangePassword] = useState(false);
    const [showTwoFactor, setShowTwoFactor] = useState(false);
    const [mfaEnabled, setMfaEnabled] = useState(null);

    useEffect(() => {
        if (!userId) return;
        let active = true;
        setMfaEnabled(null);
        async function loadMfaStatus() {
            try {
                const { data, error } = await supabase.auth.mfa.listFactors();
                if (error) throw error;
                if (active) setMfaEnabled(data.totp.some(f => f.status === "verified"));
            } catch {
                if (active) setMfaEnabled(null);
            }
        }
        loadMfaStatus();
        return () => { active = false; };
    }, [supabase, userId]);

    const [fullname, setFullname] = useState("");
    const [email, setEmail] = useState("");
    const [phoneNumber, setPhoneNumber] = useState("");
    const [address, setAddress] = useState("");
    const [profilePhoto, setProfilePhoto] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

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

            setEmail(data.email || user.email || "");
            setPhoneNumber(data.phone_number || "");
            setAddress(data.address || "");
            setProfilePhoto(data.profile_photo_url || "");

            setLoading(false);
        };

        loadProfile();
    }, [router, supabase]);

    // Save profile information
    const handleSaveChanges = async (e) => {
        e.preventDefault();

        if (!userId) return;

        setSaving(true);
        setError("");
        setMessage("");

        if (phoneNumber.trim() && !normalizePhilippineMobile(phoneNumber)) {
            setError("Enter a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX).");
            setSaving(false);
            return;
        }

        const nameParts = fullname.trim().split(/\s+/);
        const firstName = nameParts.shift() || "";
        const lastName = nameParts.join(" ");

        if (!firstName) {
            setError("Please enter your full name.");
            setSaving(false);
            return;
        }

        const { error: updateError } = await supabase
            .from("profiles")
            .update({
                first_name: firstName,
                last_name: lastName,
                phone_number: normalizePhilippineMobile(phoneNumber) || null,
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

        if (!file || !userId) return;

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
        const previewUrl = URL.createObjectURL(file);
        setProfilePhoto(previewUrl);

        setUploading(true);

        try {
            const extension = file.name.split(".").pop().toLowerCase();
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
        }finally{
            setUploading(false);
            e.target.value = "";
        }
    };

    // Sign out
    const handleLogout = async () => {
        setLoggingOut(true);
        setError("");

        const { error: logoutError } =
            await supabase.auth.signOut();

        if (logoutError) {
            setError(logoutError.message);
            setLoggingOut(false);
            return;
        }

        router.replace("/login");
    };

    if (loading) {
        return <p>Loading account information...</p>;
    }

    return (
        <main>
            <div className="Resident-UserSettings-container">
                <h1>User Settings</h1>

                {error && <p role="alert">{error}</p>}
                {message && <p role="status">{message}</p>}

                <form onSubmit={handleSaveChanges}>

                    {/* Account Profile */}
                    <div className="Resident-Account-Profile">

                        <div>
                            <FontAwesomeIcon icon={faIdCard} />
                            <h2>Account Information</h2>
                        </div>

                        {/* Profile Photo Section */}
                        <div className="Resident-Profile-Header">

                            <div
                                className="Resident-Profile-Photo-Container"
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === "Enter" ||
                                        e.key === " "
                                    ) {
                                        e.preventDefault();
                                        fileInputRef.current?.click();
                                    }
                                }}
                            >
                                {profilePhoto ? (
                                    <Image
                                        src={profilePhoto || "/default-profile.png"}
                                        alt="Resident profile photo"
                                        width={100}
                                        height={100}
                                        className="Resident-Profile-Photo"
                                        unoptimized
                                    />
                                ) : (
                                    <FontAwesomeIcon
                                        icon={faUser}
                                        className="Resident-Profile-Photo-Placeholder"
                                    />
                                )}

                                <div className="Resident-Profile-Photo-Overlay">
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
                            <div className="Resident-Profile-Description">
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
                                className="Resident-Edit-Profile-Photo-Bttn"
                                onClick={() =>
                                    fileInputRef.current?.click()
                                }
                                disabled={uploading}
                            >
                                <FontAwesomeIcon icon={faPencil} />
                                {uploading
                                    ? "Uploading..."
                                    : "Edit Profile Photo"}
                            </button>

                        </div>
                    </div>

                    {/* Account Information Fields */}
                    <div className="Resident-Top-Account-Information-Container">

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
                                className="register-input"
                                value={fullname}
                                onChange={(e) =>
                                    setFullname(e.target.value)
                                }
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
                                className="register-input"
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
                                inputMode="tel"
                                autoComplete="tel"
                                maxLength={13}
                                aria-invalid={Boolean(phoneNumber && !normalizePhilippineMobile(phoneNumber))}
                                placeholder="09XXXXXXXXX or +639XXXXXXXXX"
                                title="Enter an 11-digit Philippine mobile number starting with 09, or use +63 followed by 10 digits."
                                className="register-input"
                                value={phoneNumber}
                                onChange={(e) =>
                                    setPhoneNumber(cleanPhilippineMobile(e.target.value))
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
                                className="register-input"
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
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save Changes"}
                    </button>

                </form>

                <BarangayID key={userId} userId={userId} />

                {/* Security and Privacy */}
                <div className="Resident-SecurityAndPrivacy-Container">
                    <FontAwesomeIcon icon={faKey} />
                    <h2>Security and Privacy</h2>
                    <button type="button" className="resident-security-row"
                        disabled={!userId || loading || saving || uploading || loggingOut}
                        aria-haspopup="dialog" aria-expanded={showChangePassword}
                        onClick={() => setShowChangePassword(true)}>
                        <span>Change Password</span>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </button>
                    <button type="button" className="resident-security-row"
                        disabled={!userId || loading || saving || uploading || loggingOut}
                        aria-haspopup="dialog" aria-expanded={showTwoFactor}
                        onClick={() => setShowTwoFactor(true)}>
                        <span>Two-Factor Authentication
                            <small className={mfaEnabled === true ? "resident-mfa-enabled" : "resident-mfa-status"}>
                                {mfaEnabled === null ? "Status unavailable" : mfaEnabled ? "Enabled" : "Not configured"}
                            </small>
                        </span>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </button>
                </div>

                {/* Logout */}
                <button
                    type="button"
                    className="logout-button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                >
                    {loggingOut ? "Logging out..." : "Logout"}
                </button>

            </div>
            <ChangePassword isOpen={showChangePassword}
                onClose={() => setShowChangePassword(false)} role="resident" />
            <TwoFactorAuth isOpen={showTwoFactor}
                onClose={() => setShowTwoFactor(false)}
                onStatusChange={setMfaEnabled} role="resident" />
        </main>
    );
}
