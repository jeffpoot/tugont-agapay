
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faEye,
    faEyeSlash,
    faLock,
    faCheckCircle,
    faCircle
} from "@fortawesome/free-solid-svg-icons";
import { cleanPhilippineMobile, normalizePhilippineMobile } from "@/lib/phone-number";
import { createClient } from "@/lib/supabase/client";
import AuthHeader from "@/components/auth/header";
import { cleanName, isValidName } from "@/lib/name-validation";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const PASSWORD_REQUIREMENTS = [
    {
        label: "At least 12 characters",
        validate: (value) => value.length >= 12
    },
    {
        label: "At least one uppercase letter",
        validate: (value) => /[A-Z]/.test(value)
    },
    {
        label: "At least one lowercase letter",
        validate: (value) => /[a-z]/.test(value)
    },
    {
        label: "At least one number",
        validate: (value) => /[0-9]/.test(value)
    },
    {
        label: "At least one special character",
        validate: (value) => /[^A-Za-z0-9\s]/.test(value)
    }
];


export default function RegisterPage() {
  const supabase = useMemo(() => createClient(), []);
  const [existingAccount, setExistingAccount] = useState(false);
  const [checkingAccount, setCheckingAccount] = useState(true);
  const [accountCheckFailed, setAccountCheckFailed] = useState(false);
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
  const [isDragging, setIsDragging] = useState(false);
  const dragDepthRef = useRef(0);
  const fileInputRef = useRef(null);
  const busyRef = useRef(false);
  const accountRef = useRef(null);
  const uploadedPathRef = useRef(null);

  const isComplete = stage === "complete";
  const accountCreated = stage !== "register";
  const fieldsDisabled = loading || accountCreated || checkingAccount || accountCheckFailed;
  const photoLocked = loading || isComplete || checkingAccount || accountCheckFailed || Boolean(uploadedPathRef.current);
  const passwordMeetsRequirements = PASSWORD_REQUIREMENTS.every(
      (requirement) => requirement.validate(password)
  );

const passwordsMatch =
    confirmPassword.length > 0 &&
    password === confirmPassword;

const isFormValid = Boolean(
    !checkingAccount &&
    !accountCheckFailed &&
    isValidName(fullName) &&
    email.trim() &&
    normalizePhilippineMobile(phoneNumber) &&
    address.trim() &&
    (existingAccount || (passwordMeetsRequirements && passwordsMatch)) &&
    (idPhoto || uploadedPathRef.current) &&
    termsAccepted
);
  
  /* Existing authenticated resident registration */
  useEffect(() => {
    let active = true;

    async function checkExistingAccount() {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (!active) return;
        if (userError && userError.name !== "AuthSessionMissingError") throw userError;
        if (!user) return;

        const { data: aal, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!active) return;
        if (aalError) throw aalError;
        if (!aal?.currentLevel || !aal?.nextLevel || (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2")) {
          window.location.replace("/auth/verify-mfa");
          return;
        }

        const [roleResult, verificationResult, profileResult] = await Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
          supabase.from("resident_verifications").select("resident_id, status").eq("resident_id", user.id).maybeSingle(),
          supabase.from("profiles").select("first_name, last_name, phone_number, address, role").eq("id", user.id).maybeSingle()
        ]);

        if (!active) return;
        if (roleResult.error || verificationResult.error || profileResult.error) {
          throw new Error("Unable to retrieve your account information.");
        }
        if (!roleResult.data || !profileResult.data) throw new Error("Your account profile could not be found.");
        if (roleResult.data.role !== "resident" || verificationResult.data) {
          window.location.replace("/auth/role-redirect");
          return;
        }
        if (profileResult.data.role !== "resident") throw new Error("Your account role could not be verified.");
        if (!user.email) throw new Error("Your authentication account must have an email address.");

        const metadata = user.user_metadata || {};
        const profile = profileResult.data;
        const profileName = [profile.first_name, profile.last_name].filter(Boolean).join(" ");
        const providerName = [metadata.given_name, metadata.family_name].filter(Boolean).join(" ");

        accountRef.current = user.id;
        setExistingAccount(true);
        setFullname(cleanName(metadata.full_name || metadata.name || providerName || profileName || ""));
        setEmail(user.email);
        setPhoneNumber(cleanPhilippineMobile(profile.phone_number || ""));
        setAddress(profile.address || "");
        setPassword("");
        setConfirmPassword("");
      } catch (err) {
        if (!active) return;
        setAccountCheckFailed(true);
        setError(err?.message || "Unable to retrieve your account information.");
      } finally {
        if (active) setCheckingAccount(false);
      }
    }

    checkExistingAccount();
    return () => { active = false; };
  }, [supabase]);

  useEffect(() => {
    if (!idPhoto) {
      setPhotoPreview("");
      return;
    }
    const url = URL.createObjectURL(idPhoto);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [idPhoto]);

  function selectIdPhoto(files) {
    if (busyRef.current || photoLocked || uploadedPathRef.current) return;
    if (!files?.length) return;
    setError("");
    if (files.length !== 1) {
      setError("Please upload only one Proof of Residency image.");
      return;
    }
    const file = files[0];
    if (!Object.hasOwn(IMAGE_EXTENSIONS, file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      setError("The Proof of Residency image must be non-empty and no larger than 5 MB.");
      return;
    }
    // A valid new image replaces the previous image; never append files.
    setIdPhoto(file);
  }

  function handlePhotoChange(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    selectIdPhoto(files);
  }

  function handleDragEnter(event) {
    event.preventDefault();
    if (photoLocked || busyRef.current) return;
    if (!Array.from(event.dataTransfer.types).includes("Files")) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = photoLocked || busyRef.current ? "none" : "copy";
  }

  function handleDragLeave(event) {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    selectIdPhoto(Array.from(event.dataTransfer.files || []));
  }

  function removePhoto() {
    if (photoLocked || busyRef.current || uploadedPathRef.current) return;
    setIdPhoto(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }
  function resetRegistrationForm() {
      setFullname("");
      setEmail("");
      setPhoneNumber("");
      setAddress("");
      setPassword("");
      setConfirmPassword("");
      setShowPassword(false);
      setShowConfirmPassword(false);
      setTermsAccepted(false);
      setIdPhoto(null);
      setPhotoPreview("");
      setIsDragging(false);
      setError("");

      dragDepthRef.current = 0;
      uploadedPathRef.current = null;

      if (fileInputRef.current) fileInputRef.current.value = "";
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
    if (busyRef.current || isComplete || checkingAccount || accountCheckFailed) return;
    setError("");
    setSuccess("");

    if (!accountCreated) {

      if (!isValidName(fullName)) {
          setError("Please enter a valid full name without numbers or unsupported special characters.");
          return;
      }

      if (!normalizePhilippineMobile(phoneNumber)) {
          setError("Enter a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX).");
          return;
      }

      if (!existingAccount && !passwordMeetsRequirements) {
          setError(
              "Please ensure your password meets all the required security criteria."
          );
          return;
      }

      if (!existingAccount && !passwordsMatch) {
          setError("Passwords do not match.");
          return;
      }

      if (!isFormValid) {
          setError(
              "Please complete all fields, upload your Proof of Residency and accept the Terms and Conditions."
          );
          return;
      }

    }

    if (!idPhoto && !uploadedPathRef.current) {
      setError("Please select your Proof of Residency photo.");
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
              phone_number: normalizePhilippineMobile(phoneNumber),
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
          setProgress("Uploading Proof of Residency...");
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
        const { error: submitError } = existingAccount
          ? await supabase.rpc("complete_resident_registration", {
              p_full_name: fullName.trim(),
              p_phone_number: normalizePhilippineMobile(phoneNumber),
              p_address: address.trim(),
              p_file_path: uploadedPathRef.current,
              p_terms_accepted: termsAccepted
            })
          : await supabase.rpc("submit_barangay_id", {
              p_file_path: uploadedPathRef.current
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
          ? "Your account and Proof of Residency are verified. You may continue to your account."
          : "Registration successful! Your Proof of Residency is awaiting verification by a barangay official. You may access your account while waiting.");

      resetRegistrationForm();
    } catch (err) {
      // Do not expose private file paths or authentication tokens in the UI or logs.
      const detail = err?.message || "Please try again.";
      setError(existingAccount
        ? `Registration could not be completed. ${detail} Please correct the information or try again.`
        : accountRef.current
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
        <input id="fullname" type="text" placeholder="Enter your full name" className="register-input" value={fullName} onChange={e => setFullname(cleanName(e.target.value))} disabled={fieldsDisabled} required />  

        <label htmlFor="email">Email</label>
        <input id="email" type="email" placeholder="Enter your email address" className="register-input" value={email} onChange={e => setEmail(e.target.value)} disabled={fieldsDisabled || existingAccount} required />

        <label htmlFor="phoneNumber">Phone Number</label>
        <input id="phoneNumber" type="tel" inputMode="tel" autoComplete="tel" maxLength={13} placeholder="09XXXXXXXXX or +639XXXXXXXXX" title="Enter an 11-digit Philippine mobile number starting with 09, or use +63 followed by 10 digits." aria-invalid={Boolean(phoneNumber && !normalizePhilippineMobile(phoneNumber))} className="register-input" value={phoneNumber} onChange={e => setPhoneNumber(cleanPhilippineMobile(e.target.value))} disabled={fieldsDisabled} required />

        <label htmlFor="address">Address</label>
        <input id="address" type="text" placeholder="Enter your address" className="register-input" value={address} onChange={e => setAddress(e.target.value)} disabled={fieldsDisabled} required />

        {!existingAccount && (
        <div className="password-container">

            {/* Password Field */}

            <div className="register-password-field">

                <label htmlFor="password">
                    Password
                </label>

                <div className="register-password-input-wrapper">

                    <FontAwesomeIcon
                        icon={faLock}
                        className="register-password-lock"
                        aria-hidden="true"
                    />
                    <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password"
                        className="register-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={fieldsDisabled}
                        autoComplete="new-password"
                        aria-describedby="register-password-requirements"
                        required
                    />
                    <button
                        type="button"
                        className="password-toggle"
                        disabled={fieldsDisabled}
                        onClick={() => setShowPassword(prev => !prev)}
                        aria-label={
                            showPassword
                                ? "Hide password"
                                : "Show password"
                        }
                    >
                        <FontAwesomeIcon
                            icon={showPassword ? faEyeSlash : faEye}
                        />
                    </button>

                </div>

            </div>
            {/* Confirm Password Field */}
            <div className="register-password-field">

                <label htmlFor="confirmPassword">
                    Confirm Password
                </label>

                <div className="register-password-input-wrapper">

                    <FontAwesomeIcon
                        icon={faLock}
                        className="register-password-lock"
                        aria-hidden="true"
                    />
                    <input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm password"
                        className="register-input"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={fieldsDisabled}
                        autoComplete="new-password"
                        aria-describedby="register-password-match"
                        aria-invalid={
                            confirmPassword.length > 0 && !passwordsMatch
                        }
                        required
                    />
                    <button
                        type="button"
                        className="password-toggle"
                        disabled={fieldsDisabled}
                        onClick={() =>
                            setShowConfirmPassword(prev => !prev)
                        }
                        aria-label={
                            showConfirmPassword
                                ? "Hide password"
                                : "Show password"
                        }
                    >
                        <FontAwesomeIcon
                            icon={showConfirmPassword ? faEyeSlash : faEye}
                        />
                    </button>
                </div>
            </div>
            {/* Password Requirements */}
            {!accountCreated && (
                <div
                    className="register-password-requirements"
                    id="register-password-requirements"
                >
                    <p className="register-password-requirements-title">
                        Password Requirements
                    </p>
                    <ul>
                        {PASSWORD_REQUIREMENTS.map((requirement) => {
                            const satisfied =
                                requirement.validate(password);
                            return (
                                <li
                                    key={requirement.label}
                                    className={
                                        satisfied ? "requirement-met" : ""
                                    }
                                >
                                    <FontAwesomeIcon
                                        icon={
                                            satisfied
                                                ? faCheckCircle
                                                : faCircle
                                        }
                                        aria-hidden="true"
                                    />
                                    <span className="requirement-status">
                                        {satisfied ? "Met: " : "Required: "}
                                    </span>
                                    <span>
                                        {requirement.label}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                    <p
                        id="register-password-match"
                        aria-live="polite"
                        className={`register-password-match ${
                            passwordsMatch
                                ? "password-matched"
                                : "password-unmatched"
                        }`}
                    >
                        {confirmPassword && (
                            <>
                                <FontAwesomeIcon
                                    icon={
                                        passwordsMatch
                                            ? faCheckCircle
                                            : faCircle
                                    }
                                />
                                {passwordsMatch
                                    ? "Passwords match."
                                    : "Passwords do not match."}
                            </>
                        )}
                    </p>
                </div>
            )}
        </div>

        )}

        <div className="file-upload-container">
          <label htmlFor="brgyIdPhoto">Upload Proof of Residency <span aria-hidden="true">*</span></label>
          <input id="brgyIdPhoto" type="file" accept="image/jpeg,image/png,image/webp" multiple={false} ref={fileInputRef} hidden onChange={handlePhotoChange} disabled={photoLocked} />
        </div>
        <div
          className={`photo-panel register-id-dropzone${isDragging && !photoLocked ? " is-dragging" : ""}${photoLocked ? " is-locked" : ""}`}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {photoPreview ? (
            <img src={photoPreview} alt="Selected Proof of Residency preview" className="photo-preview" />
          ) : (
            <div className="photo-placeholder">
              <div className="register-id-drop-copy">
                <p>{isComplete ? "Proof of Residency submitted" : isDragging ? "Drop your image here" : "Drag and drop your Proof of Residency here"}</p>
                {!isComplete && <small>or select a photo below</small>}
              </div>
            </div>
          )}
          <small className="register-id-hint">
              Upload a valid document showing your address in Barangay Sabutan.
              <br />
              JPG, PNG or WebP · Maximum 5 MB
              <br />
              Your document is private and used for residency verification.
          </small>          
          {!isComplete && (
            <div className="register-id-actions">
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={photoLocked}>{idPhoto ? "Replace Photo" : "Select Photo"}</button>
              {idPhoto && <button type="button" className="register-id-remove" onClick={removePhoto} disabled={photoLocked}>Remove Photo</button>}
            </div>
          )}
        </div>

        <input type="checkbox" id="terms" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} disabled={fieldsDisabled} required />
        <label htmlFor="terms">I agree to the <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">Terms and Conditions</a></label>
        {error && <p className="error-message" role="alert">{error}</p>}
        {success && <p className="success-message" role="status">{success}</p>}
        <div className="register-form-actions">

          {accountCheckFailed && (
              <button
                  type="button"
                  className="register-button register-retry-button"
                  onClick={() => window.location.reload()}
              >
                  Retry Account Check
              </button>
          )}

          {existingAccount && !isComplete && !accountCheckFailed && (
              <button
                  type="button"
                  className="register-button register-cancel-button"
                  disabled={loading}
                  onClick={async () => {
                      const { error: signOutError } =
                          await supabase.auth.signOut({
                              scope: "local"
                          });

                      if (signOutError) {
                          setError("Unable to sign out. Please try again.");
                          return;
                      }

                      window.location.replace("/login");
                  }}
              >
                  Cancel Registration
              </button>
          )}

          {isComplete ? (
              <Link
                  href="/resident"
                  className="register-button register-continue-link"
              >
                  Continue to Account
              </Link>
          ) : (
              !accountCheckFailed && (
                  <button
                      type="submit"
                      className="register-button register-submit-button"
                      disabled={
                          loading ||
                          checkingAccount ||
                          accountCheckFailed ||
                          (
                              accountCreated
                                  ? !idPhoto && !uploadedPathRef.current
                                  : !isFormValid
                          )
                      }
                  >
                      {checkingAccount
                          ? "Checking Account..."
                          : loading
                              ? progress || "Please wait..."
                              : accountCreated
                                  ? "Retry ID Submission"
                                  : existingAccount
                                      ? "Complete Registration"
                                      : "Create Account"}
                  </button>
              )
          )}

      </div>
      </form>
    </main>
  );
}
