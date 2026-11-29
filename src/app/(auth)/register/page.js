"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { createClient } from "@/lib/supabase/client";
import AuthHeader from "@/components/auth/header";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export default function RegisterPage() {
  const supabase = useMemo(() => createClient(), []);
  const [fullName, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState("register");
  const [progress, setProgress] = useState("");
  const [idPhoto, setIdPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const fileInputRef = useRef(null);
  const busyRef = useRef(false);
  const accountRef = useRef(null);
  const uploadedPathRef = useRef(null);

  const isComplete = stage === "complete";
  const accountCreated = stage !== "register";
  const fieldsDisabled = loading || accountCreated;
  const isFormValid = Boolean(
    fullName.trim() && email.trim() && phoneNumber.trim() &&
    address.trim() && password && confirmPassword && idPhoto && termsAccepted
  );

  useEffect(() => {
    if (!idPhoto) {
      setPhotoPreview("");
      return;
    }
    const url = URL.createObjectURL(idPhoto);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [idPhoto]);

  function handlePhotoChange(event) {
    if (busyRef.current || isComplete || uploadedPathRef.current) return;
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError("");
    if (!Object.hasOwn(IMAGE_EXTENSIONS, file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      setError("The Barangay ID image must be non-empty and no larger than 5 MB.");
      return;
    }
    setIdPhoto(file);
  }

  async function getOwnVerification(userId) {
    const { data, error } = await supabase
      .from("resident_verifications")
      .select("status, barangay_id_path")
      .eq("resident_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function handleRegister(event) {
    event.preventDefault();
    if (busyRef.current || isComplete) return;
    setError("");
    setSuccess("");

    if (!accountRef.current) {
      if (!isFormValid) {
        setError("Please complete all fields, upload your Barangay ID and accept the Terms and Conditions.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    if (!idPhoto && !uploadedPathRef.current) {
      setError("Please select your Barangay ID photo.");
      return;
    }

    busyRef.current = true;
    setLoading(true);

    try {
      // Only create the authentication account once in this registration attempt.
      if (!accountRef.current) {
        setProgress("Creating Account...");
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone_number: phoneNumber.trim(),
              address: address.trim(),
            },
          },
        });
        if (authError) throw authError;
        if (!data.user || !data.session || data.session.user.id !== data.user.id) {
          throw new Error("No authenticated session was established. If your account was created, sign in instead of registering again.");
        }
        accountRef.current = data.user.id;
        setStage("upload");
        setPassword("");
        setConfirmPassword("");
      }

      // Never upload using another account's session.
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user || user.id !== accountRef.current) {
        throw new Error("Your registration session is unavailable. Sign in to your newly created account to finish verification.");
      }

      // Recover safely if a previous submission RPC succeeded but its response was lost.
      const existing = await getOwnVerification(user.id);
      if (existing?.status !== "pending" && existing?.status !== "verified") {
        if (!uploadedPathRef.current) {
          setProgress("Uploading Barangay ID...");
          const extension = IMAGE_EXTENSIONS[idPhoto.type];
          const filePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
          const { data: uploaded, error: uploadError } = await supabase.storage
            .from("Barangay-ID")
            .upload(filePath, idPhoto, {
              contentType: idPhoto.type,
              upsert: false,
            });
          if (uploadError) throw uploadError;
          uploadedPathRef.current = uploaded.path;
        }

        setProgress("Submitting ID for Verification...");
        const { error: submitError } = await supabase.rpc("submit_barangay_id", {
          p_file_path: uploadedPathRef.current,
        });
        if (submitError) {
          // Confirm the actual database state before treating an RPC error as failure.
          const current = await getOwnVerification(user.id);
          if (!current || !["pending", "verified"].includes(current.status)) {
            throw submitError;
          }
        }
      }

      const verification = await getOwnVerification(user.id);
      if (!verification || !["pending", "verified"].includes(verification.status)) {
        throw new Error("Your ID submission could not be confirmed. Please retry.");
      }
      setStage("complete");
      setSuccess(verification.status === "verified"
        ? "Your account and Barangay ID are verified. You may continue to your account."
        : "Registration successful! Your Barangay ID is awaiting verification by a barangay official. You may access your account while waiting.");
      setIdPhoto(null);
      uploadedPathRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      // Do not expose private file paths or authentication tokens in the UI or logs.
      const detail = err?.message || "Please try again.";
      setError(accountRef.current
        ? `Your account has been created, but verification could not be completed. ${detail} Use Retry ID Submission without creating another account.`
        : detail);
    } finally {
      busyRef.current = false;
      setLoading(false);
      setProgress("");
    }
  }

  return (
    <main>
      <form className="register-form" onSubmit={handleRegister} noValidate={accountCreated}>
        <AuthHeader />
        <label htmlFor="fullname">Full Name</label>
        <input id="fullname" type="text" placeholder="Enter your full name" className="register-input" value={fullName} onChange={e => setFullname(e.target.value)} disabled={fieldsDisabled} required />

        <label htmlFor="email">Email</label>
        <input id="email" type="email" placeholder="Enter your email address" className="register-input" value={email} onChange={e => setEmail(e.target.value)} disabled={fieldsDisabled} required />

        <label htmlFor="phoneNumber">Phone Number</label>
        <input id="phoneNumber" type="tel" placeholder="+63" className="register-input" value={phoneNumber} onChange={e => setPhoneNumber(e.target.value)} disabled={fieldsDisabled} required />

        <label htmlFor="address">Address</label>
        <input id="address" type="text" placeholder="Enter your address" className="register-input" value={address} onChange={e => setAddress(e.target.value)} disabled={fieldsDisabled} required />

        <div className="password-container">
          <label htmlFor="password">Password</label>
          <input id="password" type={showPassword ? "text" : "password"} placeholder="Password" className="register-input" value={password} onChange={e => setPassword(e.target.value)} disabled={fieldsDisabled} required autoComplete="new-password" />
          <button type="button" className="password-toggle" disabled={fieldsDisabled} onClick={() => setShowPassword(prev => !prev)} aria-label={showPassword ? "Hide password" : "Show password"}>
            <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
          </button>
          <label htmlFor="confirmPassword">Confirm Password</label>
          <input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder="Confirm your password" className="register-input" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} disabled={fieldsDisabled} required autoComplete="new-password" />
          <button type="button" className="password-toggle" disabled={fieldsDisabled} onClick={() => setShowConfirmPassword(prev => !prev)} aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}>
            <FontAwesomeIcon icon={showConfirmPassword ? faEyeSlash : faEye} />
          </button>
        </div>

        <div className="file-upload-container">
          <label htmlFor="brgyIdPhoto">Upload Barangay ID Photo <span aria-hidden="true">*</span></label>
          <input id="brgyIdPhoto" type="file" accept="image/jpeg,image/png,image/webp" ref={fileInputRef} hidden onChange={handlePhotoChange} disabled={loading || isComplete || Boolean(uploadedPathRef.current)} />
        </div>
        <div className="photo-panel">
          {photoPreview ? (
            <img src={photoPreview} alt="Selected Barangay ID preview" className="photo-preview" />
          ) : (
            <div className="photo-placeholder"><p>{isComplete ? "Barangay ID submitted" : "No photo selected"}</p></div>
          )}
          <small className="register-id-hint">JPG, PNG or WebP · Maximum 5 MB. Your ID is private and used for verification.</small>
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={loading || isComplete || Boolean(uploadedPathRef.current)}>{idPhoto ? "New Photo" : "Select Photo"}</button>
        </div>

        <input type="checkbox" id="terms" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} disabled={fieldsDisabled} required />
        <label htmlFor="terms">I agree to the <a href="/terms">Terms and Conditions</a></label>

        {error && <p className="error-message" role="alert">{error}</p>}
        {success && <p className="success-message" role="status">{success}</p>}

        {isComplete ? (
          <Link href="/resident" className="register-button register-continue-link">Continue to Account</Link>
        ) : (
          <button type="submit" className="register-button" disabled={loading || (accountCreated ? !idPhoto && !uploadedPathRef.current : !isFormValid)}>
            {loading ? progress || "Please wait..." : accountCreated ? "Retry ID Submission" : "Create Account"}
          </button>
        )}
      </form>
    </main>
  );
}
