"use client";
import { createClient } from "@/lib/supabase/client";
import { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import { faGoogle } from "@fortawesome/free-brands-svg-icons";
import { faFacebook } from "@fortawesome/free-brands-svg-icons";
import { useRouter } from "next/navigation";
import AuthHeader from "@/components/auth/header";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const router = useRouter();
    const [googleLoading, setGoogleLoading] = useState(false);
    const [googleError, setGoogleError] = useState(""); 
    const [facebookLoading, setFacebookLoading] = useState(false);
    const [facebookError, setFacebookError] = useState("");
    const [error, setError] = useState("");
// Handle Google Login Button
async function handleGoogleLogin() {
    setGoogleLoading(true);
    setGoogleError("");

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/resident`,
        },
        });

    if (error) {
        setGoogleError(error.message);
        setGoogleLoading(false);
    }
}

// Handle Facebook Login Button
async function handleFacebookLogin() {
    setFacebookLoading(true);
    setFacebookError("");

    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
        provider: "facebook",
        options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/resident`,
        },
    });

    if (error) {
        setFacebookError(error.message);
        alert(error.message);
        setFacebookLoading(false);
    }
}

async function handleSubmit(event) {
    event.preventDefault();

    const supabase = createClient();

    if (!email.trim() || !password) {
        alert("Please enter your email and password.");
        return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });
    if (error) {
        setError(error.message);

        if (error.code === "email_not_confirmed") {
            alert("Please verify your email before logging in.");
        } else {
            alert("Login failed: " + error.message);
        }

        return;
    }
    router.push("/resident");
    
}
    


// Main statement for the LoginPage component
  return (
    <main>
                <form className="login-form">
                    <AuthHeader />
                    {/* Here is the Contents inside the login form */}
                    {/* Email */}
                    <label htmlFor="email">Email</label>
                    <input 
                        id="email"
                        type="email" 
                        placeholder="Enter your email address" 
                        className="login-input" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    
                    {/* Password*/}
                    <label htmlFor="password">Password</label>
                    <input 
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Password" 
                        className="login-input"//login-input name for css its .login-input
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />

                    {/* Show Password Toggle */}
                    <button
                        type="button"   
                        className="password-toggle"//password-toggle name for css its .password-toggle
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                        <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
                    </button>

                    {/* Checkbox for Forgot Password and Remember Me */}
                    <div className="checkbox&ForgotPass-container">
                        <input type="checkbox" id="remember-me" name="rememberMe" />
                        
                        <label htmlFor="remember-me">Remember Me</label>
                        <p className="forgot-password-link"><a href="/forgot_password">Forgot password?</a></p>
                    </div>
                    
                    {/* Login Button */}
                    <button 
                    type="submit" 
                    onClick={handleSubmit}
                    className="login-button">
                        Login
                    </button>

                    {/* Social Links */}
                    {/* Google */}
                    <button
                        type="button"
                        onClick={handleGoogleLogin}
                        disabled={googleLoading}
                        >
                        {/* Google Icon */}
                        <FontAwesomeIcon icon={faGoogle} /> 
                    </button>
                    {/* Facebook */}
                    <button
                        type="button"
                        onClick={handleFacebookLogin}
                        disabled={facebookLoading}
                        >
                        {/* Facebook Icon */}
                        <FontAwesomeIcon icon={faFacebook} />      
                    </button>
                
                   
                </form>
            
    </main>
  );
}

