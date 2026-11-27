
"use client";

import { createClient } from "@/lib/supabase/client";
import { useState, useEffect } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faEye,
    faEyeSlash
} from "@fortawesome/free-solid-svg-icons";

import {
    faGoogle,
    faFacebook
} from "@fortawesome/free-brands-svg-icons";

import { useRouter } from "next/navigation";
import AuthHeader from "@/components/auth/header";


/* =====================================================
   ROLE-BASED LOGIN DESTINATIONS
   ===================================================== */

const ROLE_DESTINATIONS = {
    resident: "/resident",
    barangay_official: "/admin/Overview",
    super_admin: "/superadmin/reports"
};


export default function LoginPage() {

    /* =================================================
       LOGIN STATES
       ================================================= */

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [googleLoading, setGoogleLoading] = useState(false);
    const [facebookLoading, setFacebookLoading] = useState(false);
    const [loginLoading, setLoginLoading] = useState(false);

    const [googleError, setGoogleError] = useState("");
    const [facebookError, setFacebookError] = useState("");
    const [error, setError] = useState("");

    const router = useRouter();


    /* =================================================
       GOOGLE LOGIN
       ================================================= */

    async function handleGoogleLogin() {

        if (googleLoading || facebookLoading || loginLoading) {
            return;
        }

        setGoogleLoading(true);
        setGoogleError("");
        setFacebookError("");
        setError("");

        try {

            const supabase = createClient();

            const { error } = await supabase.auth.signInWithOAuth({
                provider: "google",

                options: {
                    redirectTo:
                        `${window.location.origin}/auth/callback?next=/resident`
                }
            });

            if (error) {

                setGoogleError(error.message);
                setGoogleLoading(false);

            }

        } catch (err) {

            console.error("Google login error:", err);

            setGoogleError(
                "Unable to connect to Google. Please try again."
            );

            setGoogleLoading(false);

        }

    }


    /* =================================================
       FACEBOOK LOGIN
       ================================================= */

    async function handleFacebookLogin() {

        if (googleLoading || facebookLoading || loginLoading) {
            return;
        }

        setFacebookLoading(true);
        setGoogleError("");
        setFacebookError("");
        setError("");

        try {

            const supabase = createClient();

            const { error } = await supabase.auth.signInWithOAuth({
                provider: "facebook",

                options: {
                    redirectTo:
                        `${window.location.origin}/auth/callback?next=/resident`
                }
            });

            if (error) {

                setFacebookError(error.message);
                setFacebookLoading(false);

            }

        } catch (err) {

            console.error("Facebook login error:", err);

            setFacebookError(
                "Unable to connect to Facebook. Please try again."
            );

            setFacebookLoading(false);

        }

    }


    /* =================================================
       EMAIL AND PASSWORD LOGIN
       ================================================= */

    async function handleSubmit(event) {

        event.preventDefault();

        if (loginLoading || googleLoading || facebookLoading) {
            return;
        }

        setError("");
        setGoogleError("");
        setFacebookError("");


        /* Validate login credentials */

        if (!email.trim() || !password) {

            setError(
                "Please enter your email and password."
            );

            return;

        }

        setLoginLoading(true);

        const supabase = createClient();

        let authenticated = false;

        try {

            /* -----------------------------------------
               Authenticate User
               ----------------------------------------- */

            const {
                error: loginError
            } = await supabase.auth.signInWithPassword({

                email: email.trim(),

                password

            });

            if (loginError) {

                console.error(
                    "Normal login error:",
                    loginError
                );

                setError(loginError.message);

                return;

            }

            authenticated = true;


            /* -----------------------------------------
               Get Authenticated User
               ----------------------------------------- */

            const {
                data: { user },
                error: userError
            } = await supabase.auth.getUser();

            if (userError || !user) {

                throw new Error(
                    "Unable to verify your account."
                );

            }


            /* -----------------------------------------
               Verify Account Profile
               ----------------------------------------- */

            const {
                data: profile,
                error: profileError
            } = await supabase
                .from("profiles")
                .select("id, role")
                .eq("id", user.id)
                .maybeSingle();

            if (profileError || !profile) {

                console.error(
                    "Profile retrieval error:",
                    profileError
                );

                throw new Error(
                    "Unable to retrieve your account profile."
                );

            }


            /* -----------------------------------------
               Retrieve Actual Account Role

               IMPORTANT:
               profiles.role is retained for compatibility.

               user_roles.role determines whether the user
               is a resident, barangay official, or super admin.
               ----------------------------------------- */

            const {
                data: userRole,
                error: roleError
            } = await supabase
                .from("user_roles")
                .select("role")
                .eq("user_id", user.id)
                .maybeSingle();


            if (roleError) {

                console.error(
                    "Account role retrieval error:",
                    roleError
                );

                throw new Error(
                    "Unable to verify your account role."
                );

            }


            /* -----------------------------------------
               Validate Assigned Role
               ----------------------------------------- */

            const actualRole = userRole?.role;


            if (
                !actualRole ||
                !Object.hasOwn(
                    ROLE_DESTINATIONS,
                    actualRole
                )
            ) {

                throw new Error(
                    "Your account does not have a valid assigned role. Please contact the administrator."
                );

            }


            /* -----------------------------------------
               Verify Legacy Profile Role Compatibility
               ----------------------------------------- */

            const expectedProfileRole =
                actualRole === "resident"
                    ? "resident"
                    : "admin";


            if (profile.role !== expectedProfileRole) {

                throw new Error(
                    "Your account role configuration is inconsistent. Please contact the administrator."
                );

            }


            /* -----------------------------------------
               Determine Login Destination
               ----------------------------------------- */

            const destination =
                ROLE_DESTINATIONS[actualRole];


            console.log("LOGIN ROLE VERIFIED:", {
                role: actualRole,
                destination
            });


            /* -----------------------------------------
               Redirect To Correct Dashboard
               ----------------------------------------- */

            router.replace(destination);

            router.refresh();


        } catch (err) {

            console.error(
                "Unexpected login error:",
                err
            );

            // Clear the authenticated session if role
            // verification fails after a successful login.

            if (authenticated) {

                const {
                    error: signOutError
                } = await supabase.auth.signOut();

                if (signOutError) {

                    console.error(
                        "Session cleanup error:",
                        signOutError
                    );

                }

            }

            setError(
                err?.message ||
                "Something went wrong. Please try again."
            );

        } finally {

            setLoginLoading(false);

        }

    }


    /* =================================================
       OAUTH ERROR DETECTION
       ================================================= */

    useEffect(() => {

        const params = new URLSearchParams(
            window.location.search
        );

        const authError =
            params.get("auth_error");


        const fragment = new URLSearchParams(
            window.location.hash.substring(1)
        );

        const fragmentError =
            fragment.get("error");

        const errorDescription =
            fragment.get("error_description");


        if (

            authError === "google_registration_required" ||

            errorDescription?.includes(
                "Please register an account before using Google login."
            )

        ) {

            setGoogleError(
                "This Google account is not registered yet. Please create an account first."
            );

        } else if (
            fragmentError === "access_denied"
        ) {

            setGoogleError(
                "Google sign-in was unsuccessful. Please try again or register first."
            );

        } else if (
            authError === "auth_callback_failed"
        ) {

            setGoogleError(
                "Google sign-in was unsuccessful. Please try again."
            );

        } else if (
            authError === "invalid_role"
        ) {

            setError(
                "Your account does not have a valid assigned role. Please contact the administrator."
            );

        }


        if (
            window.location.search ||
            window.location.hash
        ) {

            window.history.replaceState(
                {},
                "",
                window.location.pathname
            );

        }

    }, []);


    /* =================================================
       MAIN JSX
       ================================================= */

    return (

        <main>

            {/* Google Registration Error Notification */}

            {googleError && (

                <>

                    <div
                        className="auth-notification-backdrop"
                        onClick={() => setGoogleError("")}
                        aria-hidden="true"
                    />

                    <div
                        className="auth-error-notification"
                        role="alert"
                        aria-live="polite"
                    >

                        <strong>
                            Registration Required
                        </strong>

                        <p>{googleError}</p>

                        <button
                            type="button"
                            onClick={() => {

                                setGoogleError("");

                                router.push("/register");

                            }}
                        >

                            Go to Registration

                        </button>

                        <button
                            type="button"
                            onClick={() => setGoogleError("")}
                        >

                            Dismiss

                        </button>

                    </div>

                </>

            )}


            {/* Login Form */}

            <form
                className="login-form"
                onSubmit={handleSubmit}
            >

                <AuthHeader />


                {/* Email */}

                <label htmlFor="email">

                    Email

                </label>

                <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="Enter your email address"
                    className="login-input"
                    value={email}
                    onChange={e =>
                        setEmail(e.target.value)
                    }
                    autoComplete="email"
                    required
                />


                {/* Password */}

                <label htmlFor="password">

                    Password

                </label>

                <input
                    id="password"
                    name="password"
                    type={
                        showPassword
                            ? "text"
                            : "password"
                    }
                    placeholder="Password"
                    className="login-input"
                    value={password}
                    onChange={e =>
                        setPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    required
                />


                {/* Show Password */}

                <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                        setShowPassword(prev => !prev)
                    }
                    aria-label={
                        showPassword
                            ? "Hide password"
                            : "Show password"
                    }
                >

                    <FontAwesomeIcon
                        icon={
                            showPassword
                                ? faEye
                                : faEyeSlash
                        }
                    />

                </button>


                {/* Remember Me and Forgot Password */}

                <div className="checkbox&ForgotPass-container">

                    <input
                        type="checkbox"
                        id="remember-me"
                        name="rememberMe"
                    />

                    <label htmlFor="remember-me">

                        Remember Me

                    </label>

                    <p className="forgot-password-link">

                        <a href="/forgot_password">

                            Forgot password?

                        </a>

                    </p>

                </div>


                {/* Normal Login Error */}

                {error && (

                    <p
                        className="auth-error-message"
                        role="alert"
                    >

                        {error}

                    </p>

                )}


                {/* Facebook Error */}

                {facebookError && (

                    <p
                        className="auth-error-message"
                        role="alert"
                    >

                        {facebookError}

                    </p>

                )}


                {/* Login Button */}

                <button
                    type="submit"
                    className="login-button"
                    disabled={
                        loginLoading ||
                        googleLoading ||
                        facebookLoading
                    }
                >

                    {loginLoading
                        ? "Logging in..."
                        : "Login"}

                </button>


                {/* Google Login */}

                <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={
                        googleLoading ||
                        facebookLoading ||
                        loginLoading
                    }
                >

                    <FontAwesomeIcon icon={faGoogle} />

                    {googleLoading
                        ? " Connecting..."
                        : ""}

                </button>


                {/* Facebook Login */}

                <button
                    type="button"
                    onClick={handleFacebookLogin}
                    disabled={
                        facebookLoading ||
                        googleLoading ||
                        loginLoading
                    }
                >

                    <FontAwesomeIcon icon={faFacebook} />

                    {facebookLoading
                        ? " Connecting..."
                        : ""}

                </button>

            </form>

        </main>

    );

}
