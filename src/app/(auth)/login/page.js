"use client";

import { createClient, setRememberIntent, finalizeRememberSession } from "@/lib/supabase/client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faEye,
    faEyeSlash
} from "@fortawesome/free-solid-svg-icons";

import {
    faGoogle,
    faFacebook
} from "@fortawesome/free-brands-svg-icons";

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
    const [rememberMe, setRememberMe] = useState(false);
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    const [googleLoading, setGoogleLoading] = useState(false);
    const [facebookLoading, setFacebookLoading] = useState(false);
    const [loginLoading, setLoginLoading] = useState(false);

    const [googleError, setGoogleError] = useState("");
    const [facebookError, setFacebookError] = useState("");
    const [error, setError] = useState("");

    const [registrationRequired, setRegistrationRequired] =
        useState(false);

    const actionLock = useRef(false);

    const router = useRouter();

    const isLoading =
        loginLoading ||
        googleLoading ||
        facebookLoading;


    /* =================================================
       CLEAR LOGIN ERRORS
       ================================================= */

    function clearErrors() {

        setError("");
        setGoogleError("");
        setFacebookError("");
        setRegistrationRequired(false);

    }


    /* =================================================
       GOOGLE AND FACEBOOK OAUTH LOGIN
       ================================================= */

    async function handleOAuthLogin(provider) {

        if (actionLock.current || isLoading) {
            return;
        }

        actionLock.current = true;

        clearErrors();

        const isGoogle = provider === "google";

        const setProviderLoading = isGoogle
            ? setGoogleLoading
            : setFacebookLoading;

        const setProviderError = isGoogle
            ? setGoogleError
            : setFacebookError;

        const providerName = isGoogle
            ? "Google"
            : "Facebook";

        setProviderLoading(true);

        try {

            setRememberIntent(rememberMe);
            const supabase = createClient();

            const {
                error: oauthError
            } = await supabase.auth.signInWithOAuth({

                provider,

                options: {
                    redirectTo:
                        `${window.location.origin}/auth/callback?next=/auth/role-redirect`
                }

            });

            if (oauthError) {
                throw oauthError;
            }

            /*
                Keep the loading state active while
                redirecting to the OAuth provider.
            */

        } catch (err) {

            console.error(
                `${providerName} login error:`,
                err
            );

            setProviderError(
                err?.message ||
                `Unable to connect to ${providerName}. Please try again.`
            );

            setProviderLoading(false);

            actionLock.current = false;

        }

    }


    /* =================================================
       GOOGLE LOGIN HANDLER
       ================================================= */

    function handleGoogleLogin() {

        return handleOAuthLogin("google");

    }


    /* =================================================
       FACEBOOK LOGIN HANDLER
       ================================================= */

    function handleFacebookLogin() {

        return handleOAuthLogin("facebook");

    }


    /* =================================================
       EMAIL AND PASSWORD LOGIN
       ================================================= */

    async function handleSubmit(event) {

        event.preventDefault();

        if (actionLock.current || isLoading) {
            return;
        }

        clearErrors();


        /* Validate login credentials */

        if (!email.trim() || !password) {

            setError(
                "Please enter your email and password."
            );

            return;

        }

        actionLock.current = true;

        setLoginLoading(true);

        let supabase = null;

        let authenticated = false;

        let redirecting = false;


        try {

            setRememberIntent(rememberMe);
            supabase = createClient();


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
                throw loginError;
            }

            authenticated = true;
            setPassword("");

            const { data: aal, error: aalError } =
                await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
            if (aalError || !aal?.currentLevel || !aal?.nextLevel) {
                throw new Error("Unable to verify authentication security.");
            }
            if (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
                redirecting = true;
                window.location.replace("/auth/verify-mfa");
                return;
            }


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
               Retrieve Account Profile
               ----------------------------------------- */

            const {
                data: profile,
                error: profileError
            } = await supabase
                .from("profiles")
                .select("id, role")
                .eq("id", user.id)
                .maybeSingle();

            if (profileError) {

                console.error(
                    "Profile retrieval error:",
                    profileError
                );

                throw new Error(
                    "Unable to retrieve your account profile."
                );

            }

            if (!profile) {

                throw new Error(
                    "Your account profile could not be found. Please contact the administrator."
                );

            }


            /* -----------------------------------------
               Retrieve Actual Account Role

               profiles.role:
               - resident
               - admin

               user_roles.role:
               - resident
               - barangay_official
               - super_admin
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
               Validate Actual Role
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
               Validate Legacy Profile Role

               Both barangay officials and super admins
               must have profiles.role = "admin".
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


            /* -----------------------------------------
               Redirect to Correct Dashboard
               ----------------------------------------- */

            redirecting = true;
            await finalizeRememberSession(supabase, actualRole === "resident" && rememberMe);
            window.location.replace(destination);


        } catch (err) {

            console.error(
                "Login error:",
                err
            );


            /* -----------------------------------------
               Clear Session If Verification Fails
               ----------------------------------------- */

            if (authenticated && supabase) {

                try {

                    const {
                        error: signOutError
                    } = await supabase.auth.signOut();

                    if (signOutError) {

                        console.error(
                            "Session cleanup error:",
                            signOutError
                        );

                    }

                } catch (cleanupError) {

                    console.error(
                        "Unable to clear session:",
                        cleanupError
                    );

                }

            }

            redirecting = false;

            setError(
                err?.message ||
                "Something went wrong. Please try again."
            );

        } finally {

            if (!redirecting) {

                setLoginLoading(false);

                actionLock.current = false;

            }

        }

    }


    /* =================================================
       OAUTH ERROR DETECTION
       ================================================= */

    useEffect(() => {

        const params = new URLSearchParams(
            window.location.search
        );

        const fragment = new URLSearchParams(
            window.location.hash.substring(1)
        );

        const authError =
            params.get("auth_error");

        const oauthError =
            params.get("error") ||
            fragment.get("error");

        const errorDescription =
            params.get("error_description") ||
            fragment.get("error_description");

        const provider =
            params.get("provider") ||
            fragment.get("provider");


        /* ---------------------------------------------
           GOOGLE REGISTRATION REQUIRED
           --------------------------------------------- */

        if (

            authError === "google_registration_required" ||

            errorDescription?.includes(
                "Please register an account before using Google login."
            )

        ) {

            setRegistrationRequired(true);

            setGoogleError(
                "This Google account is not registered yet. Please create an account first."
            );

        }


        /* ---------------------------------------------
           FACEBOOK REGISTRATION REQUIRED
           --------------------------------------------- */

        else if (
            authError === "facebook_registration_required"
        ) {

            setFacebookError(
                "This Facebook account is not registered yet. Please create an account first."
            );

        }


        /* ---------------------------------------------
           OAUTH ACCESS DENIED
           --------------------------------------------- */

        else if (oauthError === "access_denied") {

            if (provider === "facebook") {

                setFacebookError(
                    "Facebook sign-in was unsuccessful. Please try again."
                );

            } else if (provider === "google") {

                setGoogleError(
                    "Google sign-in was unsuccessful. Please try again or register first."
                );

            } else {

                setError(
                    "Social sign-in was unsuccessful. Please try again."
                );

            }

        }


        /* ---------------------------------------------
           AUTH CALLBACK FAILED
           --------------------------------------------- */

        else if (
            authError === "auth_callback_failed"
        ) {

            if (provider === "facebook") {

                setFacebookError(
                    "Facebook sign-in was unsuccessful. Please try again."
                );

            } else if (provider === "google") {

                setGoogleError(
                    "Google sign-in was unsuccessful. Please try again."
                );

            } else {

                setError(
                    "Social sign-in was unsuccessful. Please try again."
                );

            }

        }


        /* ---------------------------------------------
           PROFILE NOT FOUND
           --------------------------------------------- */

        else if (
            authError === "profile_not_found"
        ) {

            setError(
                "Unable to retrieve your account profile."
            );

        }


        /* ---------------------------------------------
           INVALID ROLE
           --------------------------------------------- */

        else if (
            authError === "invalid_role"
        ) {

            setError(
                "Your account does not have a valid assigned role. Please contact the administrator."
            );

        }


        /* ---------------------------------------------
           ROLE VERIFICATION FAILED
           --------------------------------------------- */

        else if (
            authError === "role_check_failed"
        ) {

            setError(
                "Unable to verify your account role. Please try again."
            );

        }


        /* ---------------------------------------------
           INCONSISTENT ROLE CONFIGURATION
           --------------------------------------------- */

        else if (
            authError === "role_mismatch" ||
            authError === "role_inconsistent"
        ) {

            setError(
                "Your account role configuration is inconsistent. Please contact the administrator."
            );

        }


        /* ---------------------------------------------
           OTHER AUTHENTICATION ERRORS
           --------------------------------------------- */

        else if (authError || oauthError) {

            setError(
                "Authentication was unsuccessful. Please try again."
            );

        }


        /* ---------------------------------------------
           CLEAN AUTH ERROR PARAMETERS FROM URL
           --------------------------------------------- */

        if (authError || oauthError || errorDescription) {

            const url = new URL(
                window.location.href
            );

            url.searchParams.delete("auth_error");
            url.searchParams.delete("error");
            url.searchParams.delete("error_code");
            url.searchParams.delete("error_description");
            url.searchParams.delete("provider");

            if (
                fragment.has("error") ||
                fragment.has("error_description")
            ) {

                url.hash = "";

            }

            window.history.replaceState(
                window.history.state,
                "",
                `${url.pathname}${url.search}${url.hash}`
            );

        }

    }, []);


    /* =================================================
       RESET LOADING ON BROWSER BACK NAVIGATION
       ================================================= */

    useEffect(() => {

        function handlePageShow(event) {

            if (event.persisted) {

                actionLock.current = false;

                setGoogleLoading(false);
                setFacebookLoading(false);
                setLoginLoading(false);

            }

        }

        window.addEventListener(
            "pageshow",
            handlePageShow
        );

        return () => {

            window.removeEventListener(
                "pageshow",
                handlePageShow
            );

        };

    }, []);


    /* =================================================
       DISMISS GOOGLE ERROR
       ================================================= */

    function dismissGoogleError() {

        setGoogleError("");

        setRegistrationRequired(false);

    }


    /* =================================================
       MAIN JSX
       ================================================= */

    return (

        <main>

            {/* ========================================
                GOOGLE ERROR NOTIFICATION
                ======================================== */}

            {googleError && (

                <>

                    <div
                        className="auth-notification-backdrop"
                        onClick={dismissGoogleError}
                        aria-hidden="true"
                    />

                    <div
                        className="auth-error-notification"
                        role="alert"
                        aria-live="polite"
                    >

                        <strong>

                            {registrationRequired
                                ? "Registration Required"
                                : "Google Sign-in"}

                        </strong>

                        <p>{googleError}</p>


                        {registrationRequired && (

                            <button
                                type="button"
                                onClick={() => {

                                    dismissGoogleError();

                                    router.push("/register");

                                }}
                            >

                                Go to Registration

                            </button>

                        )}


                        <button
                            type="button"
                            onClick={dismissGoogleError}
                        >

                            Dismiss

                        </button>

                    </div>

                </>

            )}


            {/* ========================================
                LOGIN FORM
                ======================================== */}

            <form
                className="login-form"
                onSubmit={handleSubmit}
                aria-busy={isLoading}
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
                    onChange={event =>
                        setEmail(event.target.value)
                    }
                    autoComplete="email"
                    required
                    disabled={isLoading}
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
                    onChange={event =>
                        setPassword(event.target.value)
                    }
                    autoComplete="current-password"
                    required
                    disabled={isLoading}
                />


                {/* Show Password */}

                <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                        setShowPassword(previous => !previous)
                    }
                    aria-label={
                        showPassword
                            ? "Hide password"
                            : "Show password"
                    }
                    aria-pressed={showPassword}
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
                        checked={rememberMe}
                        onChange={event => setRememberMe(event.target.checked)}
                        disabled={isLoading}
                    />

                    <label htmlFor="remember-me">

                        Remember Me (Residents only)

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


                {/* Facebook Login Error */}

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
                    disabled={isLoading}
                >

                    {loginLoading
                        ? "Logging in..."
                        : "Login"}

                </button>


                {/* Google Login Button */}

                <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    aria-label="Sign in with Google"
                >

                    <FontAwesomeIcon icon={faGoogle} />

                    {googleLoading
                        ? " Connecting..."
                        : ""}

                </button>


                {/* Facebook Login Button */}

                <button
                    type="button"
                    onClick={handleFacebookLogin}
                    disabled={isLoading}
                    aria-label="Sign in with Facebook"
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