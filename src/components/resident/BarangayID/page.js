"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faIdCard, faEye, faUpload, faArrowsRotate } from "@fortawesome/free-solid-svg-icons";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_SIZE = 5 * 1024 * 1024;
const LABELS = { missing: "Not Submitted", pending: "Pending Verification", verified: "Verified", rejected: "Rejected" };

export default function BarangayID({ userId }) {
    const supabase = useMemo(() => createClient(), []);
    const [record, setRecord] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadFailed, setLoadFailed] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState("");
    const [url, setUrl] = useState("");
    const [viewing, setViewing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [zoom, setZoom] = useState(false);
    const [dragging, setDragging] = useState(false);
    const input = useRef(null);
    const dialog = useRef(null);
    const lock = useRef(false);
    const revision = useRef(0);
    const uploaded = useRef(null);
    const dragDepth = useRef(0);
    const status = record?.status || "missing";
    const editable = !loading && !loadFailed && ["missing", "rejected"].includes(status);

    const readRecord = useCallback(async () => {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user || user.id !== userId) throw new Error("Your session is unavailable. Please sign in again.");
        const { data, error } = await supabase.from("resident_verifications")
            .select("resident_id, barangay_id_path, status, submitted_at, verified_at, rejection_reason")
            .eq("resident_id", user.id).maybeSingle();
        if (error) throw error;
        return data;
    }, [supabase, userId]);

    const refresh = useCallback(async (initial = false) => {
        if (!userId || lock.current) return;
        const request = ++revision.current;
        if (initial) setLoading(true);
        try {
            const next = await readRecord();
            if (request !== revision.current) return;
            setRecord(next);
            setLoadFailed(false);
            if (next && !["rejected"].includes(next.status)) {
                setFile(null);
                uploaded.current = null;
            }
        } catch {
            if (request === revision.current) {
                setLoadFailed(true);
                setError("Unable to retrieve verification status. Please refresh and try again.");
            }
        } finally {
            if (request === revision.current) setLoading(false);
        }
    }, [readRecord, userId]);

    useEffect(() => {
        if (!userId) return;
        refresh(true);
        const onFocus = () => refresh();
        window.addEventListener("focus", onFocus);
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") refresh();
        }, 30000);
        return () => {
            revision.current++;
            window.removeEventListener("focus", onFocus);
            window.clearInterval(timer);
        };
    }, [refresh, userId]);

    useEffect(() => {
        if (!file) { setPreview(""); return; }
        const local = URL.createObjectURL(file);
        setPreview(local);
        return () => URL.revokeObjectURL(local);
    }, [file]);

    useEffect(() => {
        setUrl("");
        setZoom(false);
        if (dialog.current?.open) dialog.current.close();
    }, [record?.barangay_id_path, userId]);

    useEffect(() => {
        if (window.location.hash === "#barangay-id-verification") {
            document.getElementById("barangay-id-verification")?.scrollIntoView({ block: "start" });
        }
    }, []);

    function selectFiles(files) {
        if (!editable || saving || lock.current || uploaded.current) return;
        if (!files.length) return;
        setError(""); setNotice("");
        if (files.length !== 1) { setError("Please upload only one Barangay ID image."); return; }
        const next = files[0];
        if (!Object.hasOwn(TYPES, next.type) || next.size === 0 || next.size > MAX_SIZE) {
            setError("Select a valid JPG, PNG or WebP image no larger than 5 MB."); return;
        }
        setFile(next);
    }

    async function viewId() {
        if (!record?.barangay_id_path || viewing || saving || loadFailed) return;
        setViewing(true); setError("");
        try {
            const current = await readRecord();
            if (!current?.barangay_id_path) throw new Error("No submitted ID.");
            if (current.barangay_id_path !== record.barangay_id_path) {
                setRecord(current); setError("Your ID has changed. Please open it again."); return;
            }
            const { data, error } = await supabase.storage.from("Barangay-ID")
                .createSignedUrl(current.barangay_id_path, 120);
            if (error || !data?.signedUrl) throw new Error("Unable to open ID.");
            setUrl(data.signedUrl); setZoom(false);
            if (dialog.current && !dialog.current.open) dialog.current.showModal();
        } catch { setError("Unable to open your Barangay ID. Please try again."); }
        finally { setViewing(false); }
    }

    async function submitId() {
        if (!editable || lock.current || (!file && !uploaded.current)) return;
        lock.current = true; revision.current++; setSaving(true); setError(""); setNotice("");
        try {
            const current = await readRecord();
            if (current && current.status !== "rejected") {
                setRecord(current); setFile(null); uploaded.current = null;
                throw new Error("Your current ID is already awaiting review or verified.");
            }
            if (!uploaded.current) {
                const path = `${userId}/${crypto.randomUUID()}.${TYPES[file.type]}`;
                const { error } = await supabase.storage.from("Barangay-ID")
                    .upload(path, file, { contentType: file.type, upsert: false });
                if (error) throw new Error("Unable to upload the image. Please try again.");
                uploaded.current = path;
            }
            const path = uploaded.current;
            const { error: submitError } = await supabase.rpc("submit_barangay_id", { p_file_path: path });
            const updated = await readRecord();
            setRecord(updated);
            if (updated?.barangay_id_path !== path || !["pending", "verified", "rejected"].includes(updated?.status)) {
                throw new Error(submitError ? "Unable to submit your ID. Please retry." : "Submission could not be confirmed. Please retry.");
            }
            uploaded.current = null; setFile(null); setUrl(""); setLoadFailed(false);
            setNotice(updated.status === "rejected" ? "Your submission has already been reviewed. Please check the rejection reason." : "Your Barangay ID has been submitted successfully.");
        } catch (err) { setError(err.message || "Unable to submit your ID."); }
        finally { lock.current = false; setSaving(false); }
    }

    function closeViewer() { dialog.current?.close(); setUrl(""); setZoom(false); }

    return (
        <section id="barangay-id-verification" 
        className="resident-own-id"
        >
            <div className="resident-own-id-heading">
                <FontAwesomeIcon icon={faIdCard} />
                <h2>Barangay ID Verification</h2>
            </div>

            <div className="resident-own-id-content">
                {loading ? <p>Loading verification status...</p> : <>
                    <div className="resident-own-id-status-row">
                        <span className="resident-own-id-badge" data-status={loadFailed ? "unknown" : status}>{loadFailed ? "Status unavailable" : LABELS[status] || "Unknown"}</span>
                        <button type="button" disabled={saving || viewing} onClick={() => { setError(""); refresh(true); }}><FontAwesomeIcon icon={faArrowsRotate} /> Refresh Status</button>
                    </div>
                    {!loadFailed && <>
                        <p>{({ missing: "Submit your Barangay ID to complete account verification.", pending: "Your ID is awaiting review. Report submission remains unavailable until verification is complete.", verified: "Your Barangay ID has been verified. You may submit reports.", rejected: "Your Barangay ID could not be verified. Review the feedback and submit a replacement." })[status]}</p>
                        {record?.submitted_at && <p className="resident-own-id-date">Submitted: {new Date(record.submitted_at).toLocaleString("en-PH")}</p>}
                        {status === "rejected" && <div className="resident-own-id-feedback"><strong>Rejection Reason</strong><p>{record.rejection_reason || "No explanation was provided. Contact the barangay office for assistance."}</p></div>}
                        {record?.barangay_id_path && <button type="button" disabled={viewing || saving} onClick={viewId}><FontAwesomeIcon icon={faEye} /> {viewing ? "Opening..." : "View Barangay ID"}</button>}
                        {editable && <div className="resident-own-id-edit">
                            <h3>{status === "rejected" ? "Upload Replacement ID" : "Upload Barangay ID"}</h3>
                            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={saving || !!uploaded.current} onChange={e => { selectFiles(Array.from(e.target.files || [])); e.target.value = ""; }} />
                            <div className={`resident-own-id-drop ${dragging ? "is-dragging" : ""}`} onDragEnter={e => { e.preventDefault(); if (!saving && !uploaded.current) { dragDepth.current++; setDragging(true); } }} onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = saving || uploaded.current ? "none" : "copy"; }} onDragLeave={e => { e.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); }} onDrop={e => { e.preventDefault(); dragDepth.current = 0; setDragging(false); selectFiles(Array.from(e.dataTransfer.files || [])); }}>
                                {preview ? <img src={preview} alt="Replacement Barangay ID preview" /> : <><FontAwesomeIcon icon={faUpload} /><p>Drag and drop your Barangay ID here</p></>}
                                <p>One image only · JPG, PNG or WebP · Maximum 5 MB</p>
                                <div className="resident-own-id-actions"><button type="button" disabled={saving || !!uploaded.current} onClick={() => input.current?.click()}>{file ? "Replace Photo" : "Select Photo"}</button>{file && <button type="button" disabled={saving || !!uploaded.current} onClick={() => { setFile(null); setError(""); }}>Remove Photo</button>}</div>
                            </div>
                            <button type="button" className="resident-own-id-primary" disabled={saving || (!file && !uploaded.current)} onClick={submitId}>{saving ? "Submitting..." : uploaded.current ? "Retry Submission" : status === "rejected" ? "Resubmit for Verification" : "Submit for Verification"}</button>
                        </div>}
                    </>}
                </>}
            </div>
            {error && <p className="resident-own-id-error" role="alert">{error}</p>}
            {notice && <p className="resident-own-id-success" role="status">{notice}</p>}
            <dialog ref={dialog} className="resident-own-id-dialog" aria-label="Barangay ID viewer" onCancel={e => { e.preventDefault(); closeViewer(); }} onClick={e => { if (e.target === e.currentTarget) closeViewer(); }}>
                <div className="resident-own-id-viewer"><div className="resident-own-id-toolbar"><h2>Barangay ID</h2><div className="resident-own-id-actions"><button type="button" aria-pressed={zoom} onClick={() => setZoom(v => !v)}>{zoom ? "Fit to Screen" : "Zoom In"}</button><button type="button" onClick={closeViewer} autoFocus>Close ×</button></div></div><div className={`resident-own-id-image ${zoom ? "is-zoomed" : ""}`}>{url && <img src={url} alt="Your submitted Barangay ID" draggable={false} onError={() => { closeViewer(); setError("Unable to load your ID. Please reopen the viewer."); }} />}</div></div>
            </dialog>
        </section>
    );
}
