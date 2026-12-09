"use client";

import {
    useState,
    useEffect,
    useMemo,
    useRef,
    useCallback
} from "react";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faBell,
    faCircleCheck,
    faCircleXmark,
    faUserCheck,
    faClipboardList,
    faFileCircleCheck,
    faFileLines,
    faCircleInfo,
    faSpinner,
    faCheckDouble,
    faXmark,
    faRotateLeft,
    faUserMinus
} from "@fortawesome/free-solid-svg-icons";

import styles from "@/app/style/Notification.module.css";

/* =========================================================
   NOTIFICATION TYPES
   ========================================================= */

const notificationTypes = {

    submitted: {
        icon: faFileLines,
        color: "#34509a"
    },

    resolved: {
        icon: faCircleCheck,
        color: "#6FA984"
    },

    rejected: {
        icon: faCircleXmark,
        color: "#b52c35"
    },

    official_assigned: {
        icon: faUserCheck,
        color: "#34509a"
    },

    case_assigned: {
        icon: faClipboardList,
        color: "#347573"
    },

    case_reassigned: {
        icon: faUserCheck,
        color: "#d99024"
    },

    case_unassigned: {
        icon: faUserMinus,
        color: "#b52c35"
    },

    resolution_approved: {
        icon: faCircleCheck,
        color: "#6FA984"
    },

    rejection_approved: {
        icon: faFileCircleCheck,
        color: "#347573"
    },

    submission_returned: {
        icon: faRotateLeft,
        color: "#d99024"
    },

    verification_requested: { icon: faUserCheck, color: "#347573" },
    verification_resubmitted: { icon: faUserCheck, color: "#d99024" },
    verification_approved: { icon: faCircleCheck, color: "#6FA984" },
    verification_rejected: { icon: faCircleXmark, color: "#b52c35" },
    general: {
        icon: faCircleInfo,
        color: "#64748b"
    }

};

const titleTypes = {
    "Report Submitted": "submitted",
    "Report Resolved": "resolved",
    "Report Rejected": "rejected",
    "Official Assigned": "official_assigned",
    "New Case Assigned": "case_assigned",
    "Case Reassigned": "case_reassigned",
    "Case Assignment Removed": "case_unassigned",
    "Resolution Approved": "resolution_approved",
    "Rejection Approved": "rejection_approved",
    "Report Submission Returned": "submission_returned"
};

/* =========================================================
   FORMAT NOTIFICATION DATE
   ========================================================= */

function formatNotificationDate(value) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const seconds = Math.max(
        0,
        Math.floor(
            (Date.now() - date.getTime()) / 1000
        )
    );

    if (seconds < 60) {
        return "Just now";
    }

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) {
        return `${minutes} min ago`;
    }

    const hours = Math.floor(minutes / 60);

    if (hours < 24) {
        return `${hours} hr ago`;
    }

    const days = Math.floor(hours / 24);

    if (days < 7) {
        return `${days} day${days === 1 ? "" : "s"} ago`;
    }

    return date.toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila"
    });

}

/* =========================================================
   MAIN NOTIFICATION COMPONENT
   ========================================================= */

export default function NotificationBell({
    role = "resident",
    onViewReport
}) {

    const router = useRouter();
    const supabase = useMemo(
        () => createClient(),
        []
    );

    const containerRef = useRef(null);
    const requestRef = useRef(0);

    const [userId, setUserId] = useState(null);

    const [notifications, setNotifications] = useState([]);

    const [unreadCount, setUnreadCount] = useState(0);

    const [isOpen, setIsOpen] = useState(false);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [filter, setFilter] = useState("all");

    const [marking, setMarking] = useState(false);

    const [hasMore, setHasMore] = useState(false);

    const [limit, setLimit] = useState(30);

    /* =====================================================
       FETCH NOTIFICATIONS
       ===================================================== */

    const fetchNotifications = useCallback(async (
        currentUserId,
        currentLimit = 30,
        currentFilter = "all"
    ) => {

        if (!currentUserId) return;

        const requestId = ++requestRef.current;

        try {

            let notificationQuery = supabase
                .from("notifications")
                .select("*")
                .eq("user_id", currentUserId);

            if (currentFilter === "unread") {

                notificationQuery = notificationQuery
                    .eq("is_read", false);

            }

            const [listResult, countResult] =
                await Promise.all([

                    notificationQuery
                        .order("created_at", {
                            ascending: false
                        })
                        .order("id", {
                            ascending: false
                        })
                        .limit(currentLimit + 1),

                    supabase
                        .from("notifications")
                        .select("id", {
                            count: "exact",
                            head: true
                        })
                        .eq("user_id", currentUserId)
                        .eq("is_read", false)

                ]);

            if (listResult.error) {
                throw listResult.error;
            }

            if (countResult.error) {
                throw countResult.error;
            }

            if (requestId !== requestRef.current) {
                return;
            }

            const data = listResult.data || [];

            setHasMore(data.length > currentLimit);

            setNotifications(
                data.slice(0, currentLimit)
            );

            setUnreadCount(
                countResult.count || 0
            );

            setError("");

        } catch (err) {

            if (requestId !== requestRef.current) {
                return;
            }

            console.error(
                "Notification fetch error:",
                err
            );

            setError(
                "Unable to load notifications."
            );

        } finally {

            if (requestId === requestRef.current) {
                setLoading(false);
            }

        }

    }, [supabase]);

    /* =====================================================
       GET AUTHENTICATED USER
       ===================================================== */

    useEffect(() => {

        let active = true;

        let authVersion = 0;

        async function getCurrentUser() {

            const version = authVersion;

            try {

                const {
                    data: { user },
                    error
                } = await supabase.auth.getUser();

                if (!active || version !== authVersion) {
                    return;
                }

                if (error) throw error;

                setUserId(user?.id || null);

                if (!user) {
                    setLoading(false);
                }

            } catch (err) {

                if (!active || version !== authVersion) {
                    return;
                }

                console.error(err);

                setError(
                    "Unable to retrieve your account."
                );

                setLoading(false);

            }

        }

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange(
            (_event, session) => {

                authVersion++;

                if (!active) return;

                setUserId(
                    session?.user?.id || null
                );

            }
        );

        getCurrentUser();

        return () => {

            active = false;

            subscription.unsubscribe();

        };

    }, [supabase]);

    /* =====================================================
       RESET ON ACCOUNT CHANGE
       ===================================================== */

    useEffect(() => {

        requestRef.current++;

        setNotifications([]);
        setUnreadCount(0);
        setHasMore(false);
        setLoading(Boolean(userId));
        setIsOpen(false);

    }, [userId]);

    /* =====================================================
       REALTIME NOTIFICATION SUBSCRIPTION
       ===================================================== */

    useEffect(() => {

        if (!userId) return;

        let active = true;

        function refreshNotifications() {

            if (!active) return;

            fetchNotifications(
                userId,
                limit,
                filter
            );

        }

        const channel = supabase
            .channel(
                `notifications-${role}-${userId}-${crypto.randomUUID()}`
            )
            .on(
                "postgres_changes",
                {
                    event: "INSERT",
                    schema: "public",
                    table: "notifications",
                    filter: `user_id=eq.${userId}`
                },
                refreshNotifications
            )
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "notifications",
                    filter: `user_id=eq.${userId}`
                },
                refreshNotifications
            )
            .subscribe((status) => {

                if (status === "SUBSCRIBED") {
                    refreshNotifications();
                }

            });

        refreshNotifications();

        // Refresh when returning to the browser tab.
        window.addEventListener(
            "focus",
            refreshNotifications
        );

        return () => {

            active = false;

            requestRef.current++;

            window.removeEventListener(
                "focus",
                refreshNotifications
            );

            void supabase.removeChannel(channel).catch(err => {
                console.error("Notification channel cleanup error:", err);
            });

        };

    }, [
        supabase,
        userId,
        role,
        limit,
        filter,
        fetchNotifications
    ]);

    /* =====================================================
       CLICK OUTSIDE / ESCAPE KEY
       ===================================================== */

    useEffect(() => {

        if (!isOpen) return;

        function handleOutsideClick(event) {

            if (
                containerRef.current &&
                !containerRef.current.contains(
                    event.target
                )
            ) {

                setIsOpen(false);

            }

        }

        function handleEscape(event) {

            if (event.key === "Escape") {

                setIsOpen(false);

            }

        }

        document.addEventListener(
            "mousedown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {

            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );

        };

    }, [isOpen]);

    /* =====================================================
       TOGGLE NOTIFICATION DROPDOWN
       ===================================================== */

    function toggleNotifications() {

        const nextOpen = !isOpen;

        setIsOpen(nextOpen);

        if (nextOpen && userId) {

            fetchNotifications(
                userId,
                limit,
                filter
            );

        }

    }

    /* =====================================================
       MARK INDIVIDUAL NOTIFICATION AS READ
       ===================================================== */

    async function markAsRead(notification) {

        if (!userId) return false;

        if (notification.is_read) return true;

        try {

            const { error } = await supabase
                .from("notifications")
                .update({
                    is_read: true
                })
                .eq("id", notification.id)
                .eq("user_id", userId);

            if (error) throw error;

            await fetchNotifications(
                userId,
                limit,
                filter
            );

            return true;

        } catch (err) {

            console.error(err);

            setError(
                "Unable to mark notification as read."
            );

            return false;

        }

    }

    /* =====================================================
       MARK ALL NOTIFICATIONS AS READ
       ===================================================== */

    async function markAllAsRead() {

        if (
            !userId ||
            marking ||
            unreadCount === 0
        ) {
            return;
        }

        setMarking(true);

        try {

            const { error } = await supabase
                .from("notifications")
                .update({
                    is_read: true
                })
                .eq("user_id", userId)
                .eq("is_read", false);

            if (error) throw error;

            await fetchNotifications(
                userId,
                limit,
                filter
            );

        } catch (err) {

            console.error(err);

            setError(
                "Unable to mark notifications as read."
            );

        } finally {

            setMarking(false);

        }

    }

    /* =====================================================
       HANDLE NOTIFICATION CLICK
       ===================================================== */

    async function handleNotificationClick(notification) {

        const success = await markAsRead(
            notification
        );

        if (!success) return;

        if (role === "admin" && notification.resident_id &&
            ["verification_requested", "verification_resubmitted"].includes(notification.type)) {
            setIsOpen(false);
            router.push(`/admin/UserAccounts?residentId=${encodeURIComponent(notification.resident_id)}&notificationId=${encodeURIComponent(notification.id)}`);
            return;
        }
        if (role === "resident" && ["verification_approved", "verification_rejected"].includes(notification.type)) {
            setIsOpen(false);
            router.push("/resident");
            return;
        }

        if (notification.report_id) {
            setIsOpen(false);
            if (typeof onViewReport === "function") {
                onViewReport(notification.report_id);
                return;
            }
            const params = new URLSearchParams({
                reportId: String(notification.report_id),
                notificationId: String(notification.id)
            });
            if (role === "resident") {
                router.push(`/resident/Report_History?${params}`);
            } else if (role === "admin") {
                router.push(`/admin/Records?${params}`);
            }
        }

    }

    /* =====================================================
       CHANGE NOTIFICATION FILTER
       ===================================================== */

    function handleFilterChange(value) {

        setFilter(value);

        setLimit(30);

    }

    const themeClass = role === "admin"
        ? styles.admin
        : styles.resident;

    /* =====================================================
       RENDER COMPONENT
       ===================================================== */

    return (

        <div
            className={`${styles.container} ${themeClass}`}
            ref={containerRef}
        >

            {/* Notification Bell */}

            <button
                type="button"
                className={styles.bellButton}
                onClick={toggleNotifications}
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={isOpen}
            >

                <FontAwesomeIcon icon={faBell} />

                {unreadCount > 0 && (

                    <span className={styles.badge}>

                        {unreadCount > 99
                            ? "99+"
                            : unreadCount}

                    </span>

                )}

            </button>

            {/* Notification Dropdown */}

            {isOpen && (

                <section
                    className={styles.popup}
                    aria-label="Notifications"
                >

                    {/* Popup Header */}

                    <div className={styles.header}>

                        <div>

                            <h2>Notifications</h2>

                            <p>

                                {role === "admin"
                                    ? "Stay updated with assigned cases and residency verification requests"
                                    : "Stay updated with your reports and residency verification"}

                            </p>

                        </div>

                        <button
                            type="button"
                            className={styles.closeButton}
                            onClick={() => setIsOpen(false)}
                            aria-label="Close notifications"
                        >

                            <FontAwesomeIcon icon={faXmark} />

                        </button>

                    </div>

                    {/* Notification Controls */}

                    <div className={styles.controls}>

                        <div className={styles.tabs}>

                            <button
                                type="button"
                                className={
                                    filter === "all"
                                        ? styles.activeTab
                                        : styles.tab
                                }
                                onClick={() =>
                                    handleFilterChange("all")
                                }
                            >

                                All

                            </button>

                            <button
                                type="button"
                                className={
                                    filter === "unread"
                                        ? styles.activeTab
                                        : styles.tab
                                }
                                onClick={() =>
                                    handleFilterChange("unread")
                                }
                            >

                                Unread ({unreadCount})

                            </button>

                        </div>

                        <button
                            type="button"
                            className={styles.markAll}
                            onClick={markAllAsRead}
                            disabled={
                                marking ||
                                unreadCount === 0
                            }
                        >

                            <FontAwesomeIcon
                                icon={faCheckDouble}
                            />

                            {marking
                                ? "Updating..."
                                : "Mark all as read"}

                        </button>

                    </div>

                    {/* Notification List */}

                    <div className={styles.list}>

                        {error && (

                            <div className={styles.error}>

                                {error}

                                {userId && (

                                    <button
                                        type="button"
                                        onClick={() =>
                                            fetchNotifications(
                                                userId,
                                                limit,
                                                filter
                                            )
                                        }
                                    >
                                        Retry
                                    </button>

                                )}

                            </div>

                        )}

                        {loading ? (

                            <div className={styles.empty}>

                                <FontAwesomeIcon
                                    icon={faSpinner}
                                    spin
                                />

                                <p>
                                    Loading notifications...
                                </p>

                            </div>

                        ) : notifications.length === 0 && !error ? (

                            <div className={styles.empty}>

                                <FontAwesomeIcon
                                    icon={faBell}
                                />

                                <h3>

                                    {filter === "unread"
                                        ? "You're all caught up!"
                                        : "No notifications yet"}

                                </h3>

                                <p>

                                    {filter === "unread"
                                        ? "You have no unread notifications."
                                        : "Your updates will appear here."}

                                </p>

                            </div>

                        ) : (

                            notifications.map(notification => {

                                const type =
                                    notification.type &&
                                    notification.type !== "general"
                                        ? notification.type
                                        : titleTypes[notification.title]
                                            || "general";

                                const configuration =
                                    notificationTypes[type]
                                    || notificationTypes.general;

                                return (

                                    <button
                                        type="button"
                                        key={notification.id}
                                        className={`
                                            ${styles.item}
                                            ${!notification.is_read
                                                ? styles.unread
                                                : ""}
                                        `}
                                        onClick={() =>
                                            handleNotificationClick(
                                                notification
                                            )
                                        }
                                    >

                                        <span
                                            className={styles.icon}
                                            style={{
                                                color: configuration.color,
                                                backgroundColor:
                                                    `${configuration.color}15`
                                            }}
                                        >

                                            <FontAwesomeIcon
                                                icon={
                                                    configuration.icon
                                                }
                                            />

                                        </span>

                                        <span className={styles.content}>

                                            <span className={styles.itemTitle}>
                                                {notification.title}
                                            </span>

                                            <span className={styles.message}>
                                                {notification.message}
                                                {role === "admin" && notification.resident_id && ["verification_requested", "verification_resubmitted"].includes(notification.type) && (
                                                    <span style={{ display: "block", fontWeight: 600, marginTop: 5 }}>Review Proof of Residency ›</span>
                                                )}
                                            </span>

                                            <span className={styles.time}>

                                                {formatNotificationDate(
                                                    notification.created_at
                                                )}

                                            </span>

                                        </span>

                                        {!notification.is_read && (

                                            <span
                                                className={styles.unreadDot}
                                            />

                                        )}

                                    </button>

                                );

                            })

                        )}

                        {hasMore && !loading && (

                            <button
                                type="button"
                                className={styles.loadMore}
                                onClick={() =>
                                    setLimit(previous => previous + 30)
                                }
                            >

                                Load more notifications

                            </button>

                        )}

                    </div>

                    {/* Popup Footer */}

                    <div className={styles.footer}>

                        {unreadCount === 0
                            ? "No unread notifications"
                            : `${unreadCount} unread notification${
                                unreadCount === 1 ? "" : "s"
                            }`}

                    </div>

                </section>

            )}

        </div>

    );

}