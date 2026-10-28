"use client";

import { useRef,useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { faClock as faClockRegular } from "@fortawesome/free-regular-svg-icons";
import { createClient } from "@/lib/supabase/client";
import AuthHeader from "@/components/auth/header";


export default function RegisterPage() {
  const [fullName, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAdress] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const fileInputRef = useRef(null);
  const [brgy_id_photo, setBrgyIdPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const isFormValid =
    fullName.trim() !== "" &&
    email.trim() !== "" &&
    phoneNumber.trim() !== "" &&
    address.trim() !== "" &&
    password.trim() !== "" &&
    confirmPassword.trim() !== "" &&
    brgy_id_photo !== null &&
    termsAccepted;

  async function handleRegister(event) {
    
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!isFormValid) {
      setError("Please complete all fields and accept the Terms and Conditions.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createClient();
    setLoading(true);

    try {
      // Step 1: Create the authentication account
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone_number: phoneNumber.trim(),
          },
        },
      });

      if (authError) {
        throw authError;
      }

      if (!data.user) {
        throw new Error("The account could not be created.");
      }

      // Step 2: Save registration details to resident_profile
      const { error: profileError } = await supabase
        .from("resident_profiles")
        .insert({
          user_id: data.user.id,
          full_name: fullName.trim(),
          email: email.trim(),
          address: address.trim(),
          phone_number: phoneNumber.trim(),
        });

      
        if (profileError) {
          console.error("Resident profile insertion error:", {
            message: profileError.message,
            code: profileError.code,
            details: profileError.details,
            hint: profileError.hint,
          });

          setError(
            `Profile save failed: ${profileError.message} (Code: ${profileError.code})`
          );

          return;
        }

      // Step 3: Show success message
      setSuccess(
        "Registration successful! Please check your email to verify your account."
      );

      // Clear the form after successful registration
      setFullname("");
      setEmail("");
      setPhoneNumber("");
      setPassword("");
      setAddress("");
      setConfirmPassword("");
      setTermsAccepted(false);
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  async function uploadPhoto() {
    if (!brgy_id_photo) {
      alert("Please select a photo first.");
      return;
    }

    const supabase = createClient();

    // Get the currently logged-in user
    const { data: { user }, error: userError } =
      await supabase.auth.getUser();

    if (userError || !user) {
      alert("Please log in first.");
      return;
    }

    // Create a unique file path
    const filePath =
      `${user.id}/${crypto.randomUUID()}-${brgy_id_photo.name}`;

    // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from("Barangay-ID")
        .upload(filePath, brgy_id_photo, {
          contentType: brgy_id_photo.type,
          upsert: false,
      });

      if (error) {
        console.error("Photo upload error:", error);
        alert(error.message);
        return;
      }

      alert("Photo uploaded successfully!");
      console.log("Storage file path:", data.path);
    }
  return (
    <main>
      <form className="register-form" onSubmit={handleRegister}>
        <AuthHeader />
        {/* Full Name */}
        <label htmlFor="fullname">Full Name</label>
        <input
          id="fullname"
          type="text"
          placeholder="Enter your full name"
          className="register-input"
          value={fullName}
          onChange={(e) => setFullname(e.target.value)}
          required
        />

        {/* Email */}
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          placeholder="Enter your email address"
          className="register-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {/* Phone Number */}
        <label htmlFor="phoneNumber">Phone Number</label>
        <input
          id="phoneNumber"
          type="tel"
          placeholder="+63"
          className="register-input"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          required
        />

        {/* Address */}
        <label htmlFor="address">Address</label>
        <input
          id="address"
          type="text"
          placeholder="Enter your address"
          className="register-input"
          value={address}
          onChange={(e) => setAdress (e.target.value)}
          required
        /> 

        {/* Password Container */}
        <div className="password-container">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            className="register-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <FontAwesomeIcon icon={showPassword ? faEye : faEyeSlash} />
           
          </button>

          <label htmlFor="confirmPassword">Confirm Password</label>
          <input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Confirm your password"
            className="register-input"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword
                ? "Hide confirm password"
                : "Show confirm password"
            }
          >
            <FontAwesomeIcon
              icon={showConfirmPassword ? faEye : faEyeSlash}
            />
          </button>
        </div>

        <div className="file-upload-container">
          <label htmlFor="brgyIdPhoto">Upload Barangay ID Photo</label>
          <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              hidden
              onChange={(event) => {
                const selectedFile = event.target.files?.[0];

                if (selectedFile) {
                  setBrgyIdPhoto(selectedFile);
                  setPhotoPreview(URL.createObjectURL(selectedFile));
                }
              }}
            />
        </div>
        
        
        <div className="photo-panel">
          {photoPreview ? (
            <img
              src={photoPreview}
              alt="Selected profile photo preview"
              className="photo-preview"
            />
          ) : (
            <div className="photo-placeholder">
              <p>No photo selected</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            New Photo
          </button>
        </div>

        {/* Terms and Conditions */}
        <input
          type="checkbox"
          id="terms"
          checked={termsAccepted}
          onChange={(e) => setTermsAccepted(e.target.checked)}
          required
        />

        <label htmlFor="terms">
          I agree to the <a href="/terms">Terms and Conditions</a>
        </label>

        {/* Error and Success Messages */}
        {error && <p className="error-message">{error}</p>}
        {success && <p className="success-message">{success}</p>}

        <button
          type="submit"
          className="register-button"
          disabled={!isFormValid || loading}
          onClick={uploadPhoto}
        >
          {loading ? "Creating Account..." : "Create Account"}
        </button>
      </form>
    </main>
  );
}