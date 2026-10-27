"use client";

import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const [fullName, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Check if all required fields are filled and terms are accepted
  const isFormValid = 
    fullName.trim() !== "" &&
    email.trim() !== "" &&
    phoneNumber.trim() !== "" &&
    password.trim() !== "" &&
    confirmPassword.trim() !== "" &&
    termsAccepted;

// Function to handle the registration form submission

  async function handleRegister(event) {
    event.preventDefault();
    const supabase = createClient(); 
    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    else {
       const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options:{ full_name: fullName,
                  phone_number: phoneNumber,}
    });
    if (error) {
        setError(error.message);
        alert("Error: " + error.message);
        return;
    }
    else {
       setSuccess("Registration successful. Please check your email to verify your account.");
       alert("Registration successful. Please check your email to verify your account.");
    }
    }
  }

  return (
    <main>
      <form className="register-form">
        {/* Full Name */}
        <label htmlFor="fullname">Full Name</label>
        <input 
          id="fullname"
          type="text"
          placeholder="Enter your full name"
          className="register-input"
          value={fullName}
          onChange={(e) => setFullname(e.target.value)}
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
        />

        {/* Password Container */}
        <div className="password-container">
          {/* Set Password*/}
          <label htmlFor="password">Password</label>
          <input 
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Password" 
            className="register-input"//register-input name for css its .register-input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* Show Set Password Toggle */}
          <button
            type="button"   
            className="password-toggle"//password-toggle name for css its .password-toggle
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
          <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
          </button>


          {/* Confirm Password */}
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

          {/* Show Confirm Password Toggle */}
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
          >
            <FontAwesomeIcon icon={showConfirmPassword ? faEyeSlash : faEye} />
          </button>
        </div>
        
        <input
        type="checkbox"
        id="terms"
        onChange={(e) => setTermsAccepted(e.target.checked)}
        required
        />
        <label htmlFor="terms">I agree to the <a href="/terms">Terms and Conditions</a></label>

        <button
        type="submit"
        onClick={handleRegister}
        className="register-button"
        disabled={!isFormValid}
        >
          Create Account
        </button>
      





      </form>
    </main>
  );
}