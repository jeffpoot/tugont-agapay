"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faImage, faUserPlus, faSpinner } from "@fortawesome/free-solid-svg-icons";
import "@/app/style/super_admin.css";

export default function AddOfficial() {
    const [photo, setPhoto] = useState(null);
    const [preview, setPreview] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const lock = useRef(false);
    const formRef = useRef(null);
    useEffect(() => {
        if (!photo) { setPreview(""); return; }
        const url = URL.createObjectURL(photo);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [photo]);
    async function submit(event) {
        event.preventDefault();
        if (lock.current) return;
        lock.current = true; setBusy(true); setError(""); setSuccess("");
        const form = new FormData(event.currentTarget);
        try {
            const response = await fetch("/api/superadmin/create-official", { method: "POST", body: form });
            const contentType = response.headers.get("content-type") || "";

if (!contentType.includes("application/json")) {
    const responseText = await response.text();

    console.error("API response:", {
        status: response.status,
        redirected: response.redirected,
        url: response.url,
        body: responseText
    });

    throw new Error(
        `Server error (${response.status}): ${responseText}`
    );
}

const data = await response.json();
            if (!response.ok || !data.success) throw new Error(data.error || "Unable to create account.");
            setSuccess(data.message); formRef.current?.reset(); setPhoto(null);
        } catch (err) { setError(err.message || "Account creation failed."); }
        finally { lock.current = false; setBusy(false); }
    }
    return (
        <main className="superadmin-add-official">
            <header className="add-official-heading"><h1>Add Barangay Official</h1><p>Create an authorized account for a barangay official.</p></header>
            <form ref={formRef} onSubmit={submit} className="add-official-form">
                <section className="add-official-fields">
                    <h2>Personal Information</h2>
                    <div className="add-official-name-row">
                        <label>First Name<input name="first_name" autoComplete="given-name" required maxLength={100} disabled={busy} /></label>
                        <label>Last Name<input name="last_name" autoComplete="family-name" required maxLength={100} disabled={busy} /></label>
                    </div>
                    <label>Email Address<input type="email" name="email" autoComplete="email" required maxLength={255} disabled={busy} /></label>
                    <label>Contact Number<input type="tel" name="phone_number" placeholder="+639XXXXXXXXX" autoComplete="tel" required disabled={busy} /></label>
                    <label>Address<textarea name="address" autoComplete="street-address" required maxLength={500} rows={3} disabled={busy} /></label>
                    <div className="add-official-role"><h3>Account Role</h3><p>Barangay Official</p></div>
                    <div className="add-official-setup"><h3>Account Setup</h3><p>A password setup code will be requested by email. The official can set their password through Forgot Password on the login page.</p></div>
                </section>
                <section className="add-official-photo">
                    <h2>Profile Picture</h2><p>Optional account photo</p>
                    <div className="add-official-avatar">{preview ? <img src={preview} alt="Selected profile picture" /> : <FontAwesomeIcon icon={faUser} />}</div>
                    <label className="add-official-upload"><FontAwesomeIcon icon={faImage} /><strong>Upload Profile Picture</strong><span>JPG, PNG or WEBP · Up to 5 MB</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => { const file = event.target.files?.[0]; if (file && (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) { event.target.value = ""; setPhoto(null); setError("Choose a JPG, PNG or WEBP image up to 5 MB."); return; } setError(""); setPhoto(file || null); }} /></label>
                </section>
                <div className="add-official-footer">
                    {error && <p role="alert" className="add-official-error">{error}</p>}
                    {success && <p role="status" className="add-official-success">{success}</p>}
                    <div className="add-official-actions"><Link href="/superadmin/reports" className="add-official-cancel">Cancel</Link><button type="submit" disabled={busy}><FontAwesomeIcon icon={busy ? faSpinner : faUserPlus} spin={busy} /> {busy ? "Creating Account..." : "Create Account"}</button></div>
                </div>
            </form>
        </main>
    );
}
