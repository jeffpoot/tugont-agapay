"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { createClient } from "@/lib/supabase/client";
import useScrollLock from "@/hooks/useScrollLock";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faIdCard,
    faEye,
    faUpload,
    faArrowsRotate
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   CONSTANTS
   ========================================================= */

const TYPES = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
};

const MAX_SIZE = 5 * 1024 * 1024;

const LABELS = {
    missing: "Not Submitted",
    pending: "Pending Verification",
    verified: "Verified",
    rejected: "Rejected"
};

const STATUS_MESSAGES = {
    missing:
        "Submit your Proof of Residency to complete account verification.",

    pending:
        "Your proof of residency is awaiting review. Report submission remains unavailable until verification is complete.",

    verified:
        "Your Proof of Residency has been verified. You may submit reports.",

    rejected:
        "Your Proof of Residency could not be verified. Review the feedback and submit a replacement."
};

const CONFIRMED_STATUSES = [
    "pending",
    "verified",
    "rejected"
];

/* =========================================================
   UTILITY FUNCTIONS
   ========================================================= */

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleString("en-PH", {
        timeZone: "Asia/Manila"
    });
}

function validImage(file) {
    return Boolean(
        file &&
        Object.hasOwn(TYPES, file.type) &&
        file.size > 0 &&
        file.size <= MAX_SIZE
    );
}

/* =========================================================
   BARANGAY ID VERIFICATION COMPONENT
   ========================================================= */

export default function BarangayID({ userId }) {

    const supabase = useMemo(
        () => createClient(),
        []
    );

    /* =====================================================
       REFERENCES
       ===================================================== */

    const input = useRef(null);
    const dialog = useRef(null);

    const mountedRef = useRef(false);

    const lock = useRef(false);
    const viewLock = useRef(false);

    const revision = useRef(0);
    const viewRevision = useRef(0);

    const uploaded = useRef(null);

    const dragDepth = useRef(0);

    /* =====================================================
       VERIFICATION STATES
       ===================================================== */

    const [record, setRecord] = useState(null);

    const [loading, setLoading] = useState(true);

    const [loadFailed, setLoadFailed] =
        useState(false);

    const [refreshError, setRefreshError] =
        useState("");

    /* =====================================================
       FILE STATES
       ===================================================== */

    const [file, setFile] = useState(null);

    const [preview, setPreview] = useState("");

    const [pendingUpload, setPendingUpload] =
        useState(false);

    const [dragging, setDragging] =
        useState(false);

    /* =====================================================
       VIEWER STATES
       ===================================================== */

    const [url, setUrl] = useState("");

    const [viewing, setViewing] =
        useState(false);

    const [viewerOpen, setViewerOpen] =
        useState(false);

    const [zoom, setZoom] = useState(false);

    /* =====================================================
       SUBMISSION AND FEEDBACK STATES
       ===================================================== */

    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");

    const [notice, setNotice] = useState("");

    /* =====================================================
       SHARED SCROLL LOCK
       ===================================================== */

    useScrollLock(viewerOpen);

    /* =====================================================
       DERIVED VALUES
       ===================================================== */

    const status = record?.status || "missing";

    const busy =
        loading ||
        saving ||
        viewing ||
        viewerOpen;

    const editable =
        Boolean(userId) &&
        !loading &&
        !loadFailed &&
        ["missing", "rejected"].includes(status);

    const fileSelectionDisabled =
        !editable ||
        busy ||
        pendingUpload;

    const submittedDate =
        formatDate(record?.submitted_at);

    /* =====================================================
       COMPONENT LIFECYCLE
       ===================================================== */

    useEffect(() => {

        mountedRef.current = true;

        const currentDialog = dialog.current;

        return () => {

            mountedRef.current = false;

            revision.current += 1;
            viewRevision.current += 1;

            if (currentDialog?.open) {
                currentDialog.close();
            }

        };

    }, []);

    /* =====================================================
       READ AUTHENTICATED VERIFICATION RECORD
       ===================================================== */

    const readRecord = useCallback(async () => {

        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser();

        if (
            authError ||
            !user ||
            user.id !== userId
        ) {

            throw new Error(
                "Your session is unavailable. Please sign in again."
            );

        }

        const {
            data,
            error
        } = await supabase
            .from("resident_verifications")
            .select(`
                resident_id,
                barangay_id_path,
                status,
                submitted_at,
                verified_at,
                rejection_reason
            `)
            .eq("resident_id", user.id)
            .maybeSingle();

        if (error) {

            throw new Error(
                "Unable to retrieve your verification record."
            );

        }

        return data;

    }, [supabase, userId]);

    /* =====================================================
       REFRESH VERIFICATION STATUS
       ===================================================== */

    const refresh = useCallback(async (
        initial = false
    ) => {

        if (
            !userId ||
            !mountedRef.current ||
            lock.current ||
            viewLock.current
        ) {
            return;
        }

        const request = ++revision.current;

        if (initial) {
            setLoading(true);
        }

        try {

            const next = await readRecord();

            if (
                !mountedRef.current ||
                request !== revision.current
            ) {
                return;
            }

            setRecord(next);

            setLoadFailed(false);
            setRefreshError("");

            /*
             * A previous submission may have succeeded even
             * though its original response was interrupted.
             */

            if (
                uploaded.current &&
                next?.barangay_id_path === uploaded.current &&
                CONFIRMED_STATUSES.includes(next.status)
            ) {

                uploaded.current = null;

                setPendingUpload(false);
                setFile(null);
                setError("");

                setNotice(
                    next.status === "rejected"
                        ? "Your ID has already been reviewed. Please check the rejection reason."
                        : "Your Proof of Residency submission has been confirmed."
                );

                return;
            }

            /*
             * Pending and verified records must not accept
             * replacement uploads through the Resident page.
             */

            if (
                next &&
                next.status !== "rejected"
            ) {

                setFile(null);

                uploaded.current = null;

                setPendingUpload(false);

            }

        } catch {

            if (
                mountedRef.current &&
                request === revision.current
            ) {

                setLoadFailed(true);

                setRefreshError(
                    "Unable to retrieve verification status. Please refresh and try again."
                );

            }

        } finally {

            if (
                mountedRef.current &&
                request === revision.current
            ) {

                setLoading(false);

            }

        }

    }, [readRecord, userId]);

    /* =====================================================
       AUTOMATIC VERIFICATION REFRESH
       ===================================================== */

    useEffect(() => {

        if (!userId) {

            setLoading(false);
            setLoadFailed(true);

            setRefreshError(
                "Your account could not be identified."
            );

            return;
        }

        refresh(true);

        function onFocus() {
            refresh();
        }

        window.addEventListener(
            "focus",
            onFocus
        );

        const timer = window.setInterval(() => {

            if (
                document.visibilityState === "visible"
            ) {

                refresh();

            }

        }, 30000);

        return () => {

            revision.current += 1;

            window.removeEventListener(
                "focus",
                onFocus
            );

            window.clearInterval(timer);

        };

    }, [refresh, userId]);

    /* =====================================================
       LOCAL IMAGE PREVIEW
       ===================================================== */

    useEffect(() => {

        if (!file) {

            setPreview("");

            return;

        }

        const localUrl =
            URL.createObjectURL(file);

        setPreview(localUrl);

        return () => {

            URL.revokeObjectURL(localUrl);

        };

    }, [file]);

    /* =====================================================
       RESET VIEWER WHEN RECORD CHANGES
       ===================================================== */

    useEffect(() => {

        viewRevision.current += 1;

        viewLock.current = false;

        if (dialog.current?.open) {

            dialog.current.close();

        }

        setUrl("");
        setZoom(false);
        setViewing(false);
        setViewerOpen(false);

    }, [
        record?.barangay_id_path,
        userId
    ]);

    /* =====================================================
       SCROLL TO VERIFICATION SECTION
       ===================================================== */

    useEffect(() => {

        if (
            window.location.hash ===
            "#barangay-id-verification"
        ) {

            document
                .getElementById(
                    "barangay-id-verification"
                )
                ?.scrollIntoView({
                    block: "start"
                });

        }

    }, []);

    /* =====================================================
       SELECT BARANGAY ID IMAGE
       ===================================================== */

    function selectFiles(files) {

        if (
            fileSelectionDisabled ||
            lock.current ||
            viewLock.current ||
            uploaded.current
        ) {
            return;
        }

        if (!files.length) return;

        setError("");
        setNotice("");

        if (files.length !== 1) {

            setError(
                "Please upload only one Proof of Residency image."
            );

            return;
        }

        const next = files[0];

        if (!Object.hasOwn(TYPES, next.type)) {

            setError(
                "Please select a JPG, PNG, or WebP image."
            );

            return;
        }

        if (next.size === 0) {

            setError(
                "The selected image is empty."
            );

            return;
        }

        if (next.size > MAX_SIZE) {

            setError(
                "Your Proof of Residency image must not exceed 5 MB."
            );

            return;
        }

        setFile(next);

    }

    /* =====================================================
       REMOVE SELECTED IMAGE
       ===================================================== */

    function removeSelectedPhoto() {

        if (
            fileSelectionDisabled ||
            lock.current ||
            uploaded.current
        ) {
            return;
        }

        setFile(null);
        setError("");
        setNotice("");

        if (input.current) {
            input.current.value = "";
        }

    }

    /* =====================================================
       HANDLE FILE INPUT
       ===================================================== */

    function handleFileChange(event) {

        const selectedFiles = Array.from(
            event.target.files || []
        );

        event.target.value = "";

        selectFiles(selectedFiles);

    }

    /* =====================================================
       DRAG AND DROP HANDLERS
       ===================================================== */

    function handleDragEnter(event) {

        event.preventDefault();

        if (fileSelectionDisabled) return;

        dragDepth.current += 1;

        setDragging(true);

    }

    function handleDragOver(event) {

        event.preventDefault();

        event.dataTransfer.dropEffect =
            fileSelectionDisabled
                ? "none"
                : "copy";

    }

    function handleDragLeave(event) {

        event.preventDefault();

        dragDepth.current = Math.max(
            0,
            dragDepth.current - 1
        );

        if (dragDepth.current === 0) {

            setDragging(false);

        }

    }

    function handleDrop(event) {

        event.preventDefault();

        dragDepth.current = 0;

        setDragging(false);

        if (fileSelectionDisabled) return;

        selectFiles(
            Array.from(
                event.dataTransfer.files || []
            )
        );

    }

    /* =====================================================
       RESET VIEWER STATE
       ===================================================== */

    function resetViewer() {

        viewRevision.current += 1;

        viewLock.current = false;

        setUrl("");
        setZoom(false);
        setViewing(false);
        setViewerOpen(false);

    }

    /* =====================================================
       CLOSE BARANGAY ID VIEWER
       ===================================================== */

    function closeViewer() {

        if (dialog.current?.open) {

            dialog.current.close();

        }

        resetViewer();

    }

    /* =====================================================
       OPEN BARANGAY ID VIEWER
       ===================================================== */

    async function viewId() {

        if (
            !record?.barangay_id_path ||
            loadFailed ||
            busy ||
            viewLock.current ||
            lock.current
        ) {
            return;
        }

        viewLock.current = true;

        const request =
            ++viewRevision.current;

        const expectedPath =
            record.barangay_id_path;

        /*
         * Prevent an older refresh request from changing
         * the record while the viewer is opening.
         */

        revision.current += 1;

        setViewing(true);
        setError("");

        function isCurrentRequest() {

            return (
                mountedRef.current &&
                request === viewRevision.current
            );

        }

        try {

            /* Verify account ownership and current record. */

            const current = await readRecord();

            if (!isCurrentRequest()) return;

            if (!current?.barangay_id_path) {

                throw new Error(
                    "No submitted Proof of Residency is available."
                );

            }

            if (
                current.barangay_id_path !== expectedPath
            ) {

                setRecord(current);

                setError(
                    "Your Proof of Residency has changed. Please open it again."
                );

                return;
            }

            /* Generate a temporary private image URL. */

            const {
                data,
                error: signedError
            } = await supabase.storage
                .from("Barangay-ID")
                .createSignedUrl(
                    current.barangay_id_path,
                    120
                );

            if (!isCurrentRequest()) return;

            if (
                signedError ||
                !data?.signedUrl
            ) {

                throw new Error(
                    "Unable to open your Proof of Residency."
                );

            }

            if (
                !dialog.current ||
                !dialog.current.isConnected
            ) {

                return;

            }

            setUrl(data.signedUrl);
            setZoom(false);

            if (!dialog.current.open) {

                dialog.current.showModal();

            }

            setViewerOpen(true);

        } catch {

            if (isCurrentRequest()) {

                setUrl("");
                setViewerOpen(false);

                setError(
                    "Unable to open your Proof of Residency. Please try again."
                );

            }

        } finally {

            if (isCurrentRequest()) {

                viewLock.current = false;

                setViewing(false);

            }

        }

    }

    /* =====================================================
       SUBMIT BARANGAY ID
       ===================================================== */

    async function submitId() {

        if (
            !editable ||
            busy ||
            lock.current ||
            viewLock.current ||
            (!file && !uploaded.current)
        ) {
            return;
        }

        if (
            !uploaded.current &&
            !validImage(file)
        ) {

            setError(
                "Please select a valid Proof of Residency image."
            );

            return;
        }

        lock.current = true;

        revision.current += 1;

        setSaving(true);
        setError("");
        setNotice("");

        const selectedFile = file;

        try {

            /* =============================================
               STEP 1 — CHECK CURRENT VERIFICATION RECORD
               ============================================= */

            const current = await readRecord();

            if (!mountedRef.current) return;

            /*
             * Check whether an earlier submission was
             * already committed before retrying.
             */

            if (
                uploaded.current &&
                current?.barangay_id_path ===
                    uploaded.current &&
                CONFIRMED_STATUSES.includes(
                    current.status
                )
            ) {

                setRecord(current);

                uploaded.current = null;

                setPendingUpload(false);
                setFile(null);
                setLoadFailed(false);
                setRefreshError("");

                setNotice(
                    current.status === "rejected"
                        ? "Your submission has already been reviewed. Please check the rejection reason."
                        : "Your Proof of Residency submission has been confirmed."
                );

                return;
            }

            /*
             * Only residents without an ID or with a rejected
             * ID are allowed to submit a replacement.
             */

            if (
                current &&
                current.status !== "rejected"
            ) {

                setRecord(current);

                setFile(null);

                uploaded.current = null;

                setPendingUpload(false);

                throw new Error(
                    "Your current ID is already awaiting review or verified."
                );

            }

            /* =============================================
               STEP 2 — UPLOAD THE PRIVATE IMAGE
               ============================================= */

            if (!uploaded.current) {

                const extension =
                    TYPES[selectedFile.type];

                const path =
                    `${userId}/${crypto.randomUUID()}.${extension}`;

                const {
                    error: uploadError
                } = await supabase.storage
                    .from("Barangay-ID")
                    .upload(path, selectedFile, {
                        contentType:
                            selectedFile.type,

                        upsert: false
                    });

                if (uploadError) {

                    throw new Error(
                        "Unable to upload the image. Please try again."
                    );

                }

                /*
                 * Retain the uploaded path so a failed RPC
                 * does not require another image upload.
                 */

                uploaded.current = path;

                if (mountedRef.current) {

                    setPendingUpload(true);

                }

            }

            if (!mountedRef.current) return;

            /* =============================================
               STEP 3 — SUBMIT VERIFICATION REQUEST
               ============================================= */

            const path = uploaded.current;

            const {
                error: submitError
            } = await supabase.rpc(
                "submit_barangay_id",
                {
                    p_file_path: path
                }
            );

            /* =============================================
               STEP 4 — CONFIRM DATABASE RECORD
               ============================================= */

            const updated = await readRecord();

            if (!mountedRef.current) return;

            setRecord(updated);

            const confirmed =
                updated?.barangay_id_path === path &&
                CONFIRMED_STATUSES.includes(
                    updated?.status
                );

            if (!confirmed) {

                throw new Error(
                    submitError
                        ? "Unable to complete your ID submission. Please retry."
                        : "Your submission could not be confirmed. Please retry."
                );

            }

            /* =============================================
               STEP 5 — COMPLETE SUBMISSION
               ============================================= */

            uploaded.current = null;

            setPendingUpload(false);
            setFile(null);

            setUrl("");
            setZoom(false);

            setLoadFailed(false);
            setRefreshError("");

            setNotice(
                updated.status === "rejected"
                    ? "Your submission has already been reviewed. Please check the rejection reason."
                    : "Your Proof of Residency has been submitted successfully."
            );

        } catch (err) {

            if (mountedRef.current) {

                setPendingUpload(
                    Boolean(uploaded.current)
                );

                setError(
                    err.message ||
                    "Unable to submit your Proof of Residency."
                );

            }

        } finally {

            lock.current = false;

            if (mountedRef.current) {

                setSaving(false);

            }

        }

    }

    /* =====================================================
       MANUAL STATUS REFRESH
       ===================================================== */

    function handleRefresh() {

        if (
            busy ||
            lock.current ||
            viewLock.current
        ) {
            return;
        }

        setError("");

        refresh(true);

    }

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <section
            id="barangay-id-verification"
            className="resident-own-id"
            aria-busy={loading || saving}
        >

            {/* =============================================
               SECTION HEADING
               ============================================= */}

            <div className="resident-own-id-heading">

                <FontAwesomeIcon
                    icon={faIdCard}
                    aria-hidden="true"
                />

                <h2>Residency Verification</h2>

            </div>

            {/* =============================================
               VERIFICATION CONTENT
               ============================================= */}

            <div className="resident-own-id-content">

                {loading ? (

                    <p role="status">
                        Loading verification status...
                    </p>

                ) : (

                    <>

                        {/* =============================
                           VERIFICATION STATUS
                           ============================= */}

                        <div className="resident-own-id-status-row">

                            <span
                                className="resident-own-id-badge"
                                data-status={
                                    loadFailed
                                        ? "unknown"
                                        : status
                                }
                                role="status"
                            >

                                {loadFailed
                                    ? "Status unavailable"
                                    : LABELS[status] || "Unknown"}

                            </span>

                            <button
                                type="button"
                                disabled={busy}
                                onClick={handleRefresh}
                            >

                                <FontAwesomeIcon
                                    icon={faArrowsRotate}
                                    aria-hidden="true"
                                />

                                {" "}Refresh Status

                            </button>

                        </div>

                        {!loadFailed && (

                            <>

                                {/* Status Description */}

                                <p>

                                    {STATUS_MESSAGES[status] ||
                                        "Your verification status could not be determined."}

                                </p>

                                {/* Submission Date */}

                                {submittedDate && (

                                    <p className="resident-own-id-date">

                                        Submitted: {submittedDate}

                                    </p>

                                )}

                                {/* Rejection Feedback */}

                                {status === "rejected" && (

                                    <div className="resident-own-id-feedback">

                                        <strong>
                                            Rejection Reason
                                        </strong>

                                        <p>

                                            {record?.rejection_reason ||
                                                "No explanation was provided. Contact the barangay office for assistance."}

                                        </p>

                                    </div>

                                )}

                                {/* View Submitted ID */}

                                {record?.barangay_id_path && (

                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={viewId}
                                        aria-haspopup="dialog"
                                    >

                                        <FontAwesomeIcon
                                            icon={faEye}
                                            aria-hidden="true"
                                        />

                                        {" "}

                                        {viewing
                                            ? "Opening..."
                                            : "View Proof of Residency"}

                                    </button>

                                )}

                                {/* =====================
                                   UPLOAD AND RESUBMISSION
                                   ===================== */}

                                {editable && (

                                    <div className="resident-own-id-edit">

                                        <h3>

                                            {status === "rejected"
                                                ? "Upload Replacement ID"
                                                : "Upload Proof of Residency"}

                                        </h3>

                                        {/* Hidden File Input */}

                                        <input
                                            ref={input}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            aria-label="Select Proof of Residency image"
                                            hidden
                                            disabled={
                                                fileSelectionDisabled
                                            }
                                            onChange={
                                                handleFileChange
                                            }
                                        />

                                        {/* Drop Zone */}

                                        <div
                                            className={`resident-own-id-drop ${
                                                dragging
                                                    ? "is-dragging"
                                                    : ""
                                            }`}
                                            onDragEnter={
                                                handleDragEnter
                                            }
                                            onDragOver={
                                                handleDragOver
                                            }
                                            onDragLeave={
                                                handleDragLeave
                                            }
                                            onDrop={handleDrop}
                                        >

                                            {preview ? (

                                                <img
                                                    src={preview}
                                                    alt="Selected Proof of Residency preview"
                                                    draggable={false}
                                                />

                                            ) : (

                                                <>

                                                    <FontAwesomeIcon
                                                        icon={faUpload}
                                                        aria-hidden="true"
                                                    />

                                                    <p>
                                                        Drag and drop
                                                        your Proof of Residency
                                                        here
                                                    </p>

                                                </>

                                            )}

                                            <p>

                                                One image only ·
                                                JPG, PNG or WebP ·
                                                Maximum 5 MB

                                            </p>

                                            <div className="resident-own-id-actions">

                                                <button
                                                    type="button"
                                                    disabled={
                                                        fileSelectionDisabled
                                                    }
                                                    onClick={() =>
                                                        input.current?.click()
                                                    }
                                                >

                                                    {file
                                                        ? "Replace Photo"
                                                        : "Select Photo"}

                                                </button>

                                                {file && (

                                                    <button
                                                        type="button"
                                                        disabled={
                                                            fileSelectionDisabled
                                                        }
                                                        onClick={
                                                            removeSelectedPhoto
                                                        }
                                                    >

                                                        Remove Photo

                                                    </button>

                                                )}

                                            </div>

                                        </div>

                                        {/* Pending Upload Notice */}

                                        {pendingUpload && (

                                            <p role="status">

                                                Your image has been uploaded,
                                                but its verification request
                                                has not been confirmed.
                                                Retry the submission without
                                                uploading another image.

                                            </p>

                                        )}

                                        {/* Submit Button */}

                                        <button
                                            type="button"
                                            className="resident-own-id-primary"
                                            disabled={
                                                busy ||
                                                (
                                                    !file &&
                                                    !pendingUpload
                                                )
                                            }
                                            onClick={submitId}
                                        >

                                            {saving
                                                ? "Submitting..."
                                                : pendingUpload
                                                    ? "Retry Submission"
                                                    : status === "rejected"
                                                        ? "Resubmit for Verification"
                                                        : "Submit for Verification"}

                                        </button>

                                    </div>

                                )}

                            </>

                        )}

                    </>

                )}

            </div>

            {/* =============================================
               ERROR AND SUCCESS FEEDBACK
               ============================================= */}

            {refreshError && (

                <p
                    className="resident-own-id-error"
                    role="alert"
                >

                    {refreshError}

                </p>

            )}

            {error && (

                <p
                    className="resident-own-id-error"
                    role="alert"
                >

                    {error}

                </p>

            )}

            {notice && (

                <p
                    className="resident-own-id-success"
                    role="status"
                >

                    {notice}

                </p>

            )}

            {/* =============================================
               PRIVATE BARANGAY ID VIEWER
               ============================================= */}

            <dialog
                ref={dialog}
                className="resident-own-id-dialog"
                aria-label="Proof of Residency viewer"
                onClose={resetViewer}
                onCancel={event => {

                    event.preventDefault();

                    closeViewer();

                }}
                onClick={event => {

                    if (
                        event.target ===
                        event.currentTarget
                    ) {

                        closeViewer();

                    }

                }}
            >

                <div className="resident-own-id-viewer">

                    {/* Viewer Toolbar */}

                    <div className="resident-own-id-toolbar">

                        <h2>Proof of Residency</h2>

                        <div className="resident-own-id-actions">

                            <button
                                type="button"
                                aria-pressed={zoom}
                                onClick={() =>
                                    setZoom(
                                        previous => !previous
                                    )
                                }
                            >

                                {zoom
                                    ? "Fit to Screen"
                                    : "Zoom In"}

                            </button>

                            <button
                                type="button"
                                onClick={closeViewer}
                                autoFocus
                            >

                                Close ×

                            </button>

                        </div>

                    </div>

                    {/* Private Image */}

                    <div
                        className={`resident-own-id-image ${
                            zoom
                                ? "is-zoomed"
                                : ""
                        }`}
                    >

                        {url && (

                            <img
                                src={url}
                                alt="Your submitted Proof of Residency"
                                draggable={false}
                                onError={() => {

                                    closeViewer();

                                    setError(
                                        "Unable to load your ID. Please reopen the viewer."
                                    );

                                }}
                            />

                        )}

                    </div>

                </div>

            </dialog>

        </section>
    );
}