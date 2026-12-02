"use client";

import {
    useEffect,
    useMemo,
    useState,
    useCallback,
    useRef,
    Suspense
} from "react";

import {
    useSearchParams,
    useRouter
} from "next/navigation";

import { createClient } from "@/lib/supabase/client";

import AdminFilter from "@/components/modals/UserAccounts_AdminFilter/page";

import ResidentProfileModal from "@/components/modals/Admin/ResidentProfileModal/page";

import DetailedReportModal from "@/components/modals/Admin/DetailedReportModal/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faMagnifyingGlass,
    faFilter,
    faEye,
    faUser,
    faSpinner,
    faCircleExclamation,
    faRotateRight,
    faChevronLeft,
    faChevronRight
} from "@fortawesome/free-solid-svg-icons";

/* ============================================================
   CONFIGURATION
   ============================================================ */

const PAGE_SIZE = 500;
const USERS_PER_PAGE = 10;

const verificationTabs = [
    ["all", "All Residents"],
    ["pending", "Pending Verification"],
    ["verified", "Verified"],
    ["rejected", "Rejected"]
];

/* ============================================================
   FETCH ALL DATABASE ROWS
   ============================================================ */

async function fetchAllRows(createQuery) {
    let rows = [];
    let offset = 0;

    while (true) {
        const { data, error } = await createQuery()
            .range(offset, offset + PAGE_SIZE - 1);

        if (error) throw error;

        const batch = data || [];

        rows = [...rows, ...batch];

        if (batch.length < PAGE_SIZE) {
            break;
        }

        offset += PAGE_SIZE;
    }

    return rows;
}

/* ============================================================
   ACCOUNT PROFILE PICTURE
   ============================================================ */

function AccountAvatar({ user }) {
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setImageFailed(false);
    }, [user.profile_photo_url]);

    return (
        <span className="user-account-avatar">

            {user.profile_photo_url && !imageFailed ? (

                <img
                    src={user.profile_photo_url}
                    alt={`${user.full_name}'s profile`}
                    onError={() => setImageFailed(true)}
                    loading="lazy"
                />

            ) : (

                <FontAwesomeIcon icon={faUser} />

            )}

        </span>
    );
}

/* ============================================================
   USER ACCOUNTS PAGE
   ============================================================ */

export default function UserAccounts() {
    return (
        <Suspense
            fallback={
                <main>Loading user accounts...</main>
            }
        >
            <UserAccountsContent />
        </Suspense>
    );
}

/* ============================================================
   USER ACCOUNTS CONTENT
   ============================================================ */

function UserAccountsContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    const requestedResident =
        searchParams.get("residentId");

    const requestKey =
        searchParams.get("notificationId");

    const openedRequest = useRef(null);

    const supabase = useMemo(
        () => createClient(),
        []
    );

    /* ========================================================
       STATES
       ======================================================== */

    const [users, setUsers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [navigationError, setNavigationError] =
        useState("");

    const [loadedNavigationKey, setLoadedNavigationKey] =
        useState(null);

    /* Search and Filters */

    const [searchTerm, setSearchTerm] = useState("");

    const [verificationFilter, setVerificationFilter] =
        useState("all");

    const filterButtonRef = useRef(null);

    const [showFilter, setShowFilter] =
        useState(false);

    const [appliedFilters, setAppliedFilters] =
        useState({
            sort: "Newest"
        });

    /* Pagination */

    const [currentPage, setCurrentPage] =
        useState(1);

    /* Resident Profile and Report Details */

    const [selectedUser, setSelectedUser] =
        useState(null);

    const [selectedReport, setSelectedReport] =
        useState(null);

    const [loadingReport, setLoadingReport] =
        useState(false);

    const [reportError, setReportError] =
        useState("");

    /* ========================================================
       FETCH REGISTERED RESIDENT ACCOUNTS
       ======================================================== */

    const fetchUsers = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            /* ================================================
               STEP 1 - VERIFY AUTHENTICATED ADMINISTRATOR
               ================================================ */

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) {
                throw authError;
            }

            if (!user) {
                throw new Error(
                    "Please log in to view user accounts."
                );
            }

            const {
                data: currentProfile,
                error: profileError
            } = await supabase
                .from("profiles")
                .select("id, role")
                .eq("id", user.id)
                .single();

            if (profileError) {
                throw profileError;
            }

            if (
                !["admin", "super_admin"].includes(
                    currentProfile.role
                )
            ) {
                throw new Error(
                    "You are not authorized to view user accounts."
                );
            }

            /* ================================================
               STEP 2 - FETCH RESIDENT PROFILES ONLY
               ================================================ */

            const profiles = await fetchAllRows(() =>
                supabase
                    .from("profiles")
                    .select(`
                        id,
                        first_name,
                        last_name,
                        email,
                        phone_number,
                        address,
                        profile_photo_url,
                        role,
                        created_at
                    `)
                    .eq("role", "resident")
                    .order("created_at", {
                        ascending: false
                    })
                    .order("id", {
                        ascending: true
                    })
            );

            /* ================================================
               STEP 3 - FETCH RESIDENT-SUBMITTED REPORTS

               Walk-in and archived reports are excluded.
               ================================================ */

            const reports = await fetchAllRows(() =>
                supabase
                    .from("reports")
                    .select(`
                        id,
                        resident_id,
                        report_type
                    `)
                    .eq("submission_source", "online")
                    .not("resident_id", "is", null)
                    .is("archived_at", null)
                    .order("id", {
                        ascending: true
                    })
            );

            /* ================================================
               STEP 4 - CALCULATE REPORT COUNTS
               ================================================ */

            const reportCounts = new Map();

            reports.forEach(report => {
                const residentId = report.resident_id;

                if (!residentId) return;

                if (!reportCounts.has(residentId)) {
                    reportCounts.set(residentId, {
                        total: 0,
                        complaints: 0,
                        disasters: 0
                    });
                }

                const counts =
                    reportCounts.get(residentId);

                counts.total += 1;

                if (
                    report.report_type ===
                    "community_complaint"
                ) {
                    counts.complaints += 1;
                }

                if (
                    report.report_type ===
                    "disaster_report"
                ) {
                    counts.disasters += 1;
                }
            });

            /* ================================================
               STEP 5 - FETCH VERIFICATION STATUS
               ================================================ */

            const verificationRows =
                await fetchAllRows(() =>
                    supabase
                        .from("resident_verifications")
                        .select(`
                            resident_id,
                            status,
                            submitted_at
                        `)
                        .order("resident_id", {
                            ascending: true
                        })
                );

            const verificationMap = new Map(
                verificationRows.map(row => [
                    row.resident_id,
                    row
                ])
            );

            /* ================================================
               STEP 6 - FORMAT RESIDENT ACCOUNT DATA
               ================================================ */

            const formattedUsers = profiles.map(profile => {
                const fullName = [
                    profile.first_name,
                    profile.last_name
                ]
                    .filter(Boolean)
                    .join(" ")
                    .trim();

                const counts =
                    reportCounts.get(profile.id) || {
                        total: 0,
                        complaints: 0,
                        disasters: 0
                    };

                return {
                    ...profile,

                    verification_status:
                        verificationMap.get(profile.id)
                            ?.status || "not_submitted",

                    full_name:
                        fullName || "Unnamed Resident",

                    account_type: "Resident",

                    total_reports:
                        counts.total,

                    total_complaints:
                        counts.complaints,

                    total_disasters:
                        counts.disasters
                };
            });

            setUsers(formattedUsers);

        } catch (error) {
            console.error(
                "User accounts loading error:",
                error
            );

            setUsers([]);

            setError(
                error.message ||
                "Unable to load resident accounts."
            );

        } finally {
            setLoading(false);
        }

    }, [supabase]);

    /* ========================================================
       INITIAL DATABASE FETCH
       ======================================================== */

    useEffect(() => {
        if (!requestedResident) {
            fetchUsers();
        }
    }, [
        fetchUsers,
        requestedResident
    ]);

    /* ========================================================
       NOTIFICATION-BASED RESIDENT NAVIGATION
       ======================================================== */

    useEffect(() => {
        if (!requestedResident) {
            setLoadedNavigationKey(null);
            return;
        }

        let active = true;

        fetchUsers().finally(() => {
            if (active) {
                setLoadedNavigationKey(
                    `${requestedResident}:${requestKey || ""}`
                );
            }
        });

        return () => {
            active = false;
        };

    }, [
        requestedResident,
        requestKey,
        fetchUsers
    ]);

    useEffect(() => {
        if (
            !requestedResident ||
            loading ||
            error ||
            loadedNavigationKey !==
                `${requestedResident}:${requestKey || ""}`
        ) {
            return;
        }

        const key =
            `${requestedResident}:${requestKey || ""}`;

        if (openedRequest.current === key) {
            return;
        }

        const target = users.find(
            user => user.id === requestedResident
        );

        openedRequest.current = key;

        if (target) {
            setNavigationError("");
            setSelectedReport(null);
            setReportError("");
            setSelectedUser(target);

        } else {
            setNavigationError(
                "This resident is no longer available. Refresh the account list to check again."
            );
        }

        router.replace(
            "/admin/UserAccounts",
            {
                scroll: false
            }
        );

    }, [
        requestedResident,
        requestKey,
        loading,
        error,
        users,
        router,
        loadedNavigationKey
    ]);

    useEffect(() => {
        if (!requestedResident) {
            openedRequest.current = null;
        }
    }, [requestedResident]);

    /* ========================================================
       SEARCH, FILTER AND SORT RESIDENT ACCOUNTS
       ======================================================== */

    const filteredUsers = useMemo(() => {
        const query = searchTerm
            .trim()
            .toLowerCase();

        /* Search Resident Information */

        const results = users.filter(user => {
            const searchableText = [
                user.full_name,
                user.first_name,
                user.last_name,
                user.email,
                user.phone_number,
                user.address
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch =
                searchableText.includes(query);

            const matchesVerification =
                verificationFilter === "all" ||
                user.verification_status ===
                    verificationFilter;

            return (
                matchesSearch &&
                matchesVerification
            );
        });

        /* Sort Resident Accounts */

        return results.sort((a, b) => {
            const dateA =
                Date.parse(a.created_at) || 0;

            const dateB =
                Date.parse(b.created_at) || 0;

            switch (appliedFilters.sort) {

                case "Oldest":
                    return (
                        dateA - dateB ||
                        a.full_name.localeCompare(
                            b.full_name
                        )
                    );

                case "A-Z":
                    return a.full_name.localeCompare(
                        b.full_name,
                        "en",
                        {
                            sensitivity: "base"
                        }
                    );

                case "Newest":
                default:
                    return (
                        dateB - dateA ||
                        a.full_name.localeCompare(
                            b.full_name
                        )
                    );
            }
        });

    }, [
        users,
        searchTerm,
        appliedFilters.sort,
        verificationFilter
    ]);

    /* ========================================================
       USER ACCOUNTS PAGINATION

       Pagination is applied AFTER searching, filtering
       and sorting the resident accounts.
       ======================================================== */

    const totalPages = Math.max(
        1,
        Math.ceil(
            filteredUsers.length / USERS_PER_PAGE
        )
    );

    const safeCurrentPage = Math.min(
        currentPage,
        totalPages
    );

    const startIndex =
        (safeCurrentPage - 1) * USERS_PER_PAGE;

    const endIndex = Math.min(
        startIndex + USERS_PER_PAGE,
        filteredUsers.length
    );

    const paginatedUsers = filteredUsers.slice(
        startIndex,
        endIndex
    );

    /* Adjust page when the number of results decreases */

    useEffect(() => {
        setCurrentPage(previous =>
            Math.min(previous, totalPages)
        );
    }, [totalPages]);

    /* ========================================================
       SEARCH AND FILTER HANDLERS
       ======================================================== */

    function handleSearchChange(event) {
        setSearchTerm(event.target.value);
        setCurrentPage(1);
    }

    function handleVerificationFilter(value) {
        setVerificationFilter(value);
        setCurrentPage(1);
    }

    function handleApplyFilters(filters) {
        setAppliedFilters(filters);
        setCurrentPage(1);
    }

    /* ========================================================
       PAGINATION HANDLERS
       ======================================================== */

    function handlePreviousPage() {
        setCurrentPage(
            Math.max(1, safeCurrentPage - 1)
        );
    }

    function handleNextPage() {
        setCurrentPage(
            Math.min(
                totalPages,
                safeCurrentPage + 1
            )
        );
    }

    /* ========================================================
       OPEN RESIDENT PROFILE
       ======================================================== */

    function handleViewProfile(user) {
        setSelectedReport(null);
        setReportError("");
        setSelectedUser(user);
    }

    /* ========================================================
       CLOSE RESIDENT PROFILE
       ======================================================== */

    function handleCloseProfile() {
        if (loadingReport) return;

        setSelectedUser(null);
        setSelectedReport(null);
        setReportError("");

        fetchUsers();
    }

    /* ========================================================
       VIEW SUBMITTED REPORT DETAILS
       ======================================================== */

    async function handleViewDetails(report) {
        if (
            !report?.id ||
            !selectedUser?.id ||
            loadingReport
        ) {
            return;
        }

        setLoadingReport(true);
        setReportError("");

        try {
            /* Retrieve Latest Report Information */

            const {
                data,
                error
            } = await supabase
                .from("reports")
                .select(`
                    *,
                    report_assignments (
                        id,
                        official_id,
                        assigned_at,
                        unassigned_at,
                        profiles!report_assignments_official_id_fkey (
                            first_name,
                            last_name
                        )
                    )
                `)
                .eq("id", report.id)
                .eq("resident_id", selectedUser.id)
                .eq("submission_source", "online")
                .is("archived_at", null)
                .single();

            if (error) {
                throw error;
            }

            /* Identify Currently Assigned Official */

            const activeAssignment = (
                data.report_assignments || []
            ).find(assignment =>
                !assignment.unassigned_at
            );

            const officialName = [
                activeAssignment?.profiles?.first_name,
                activeAssignment?.profiles?.last_name
            ]
                .filter(Boolean)
                .join(" ")
                .trim();

            /* Format Detailed Report Information */

            setSelectedReport({
                ...data,

                is_assigned:
                    Boolean(activeAssignment),

                assigned_official_id:
                    activeAssignment?.official_id || null,

                assigned_official:
                    officialName || null
            });

        } catch (error) {
            console.error(
                "Report details loading error:",
                error
            );

            setReportError(
                "Unable to load report details. Please try again."
            );

        } finally {
            setLoadingReport(false);
        }
    }

    /* ========================================================
       CLOSE REPORT DETAILS

       Return to the selected resident's profile.
       ======================================================== */

    function handleCloseReport() {
        setSelectedReport(null);
        setReportError("");
    }

    /* ========================================================
       PAGE INTERFACE
       ======================================================== */

    return (
        <main className="user-accounts-page">

            {/* ================================================
                PAGE HEADER
                ================================================ */}

            <div className="user-accounts-header">

                <h1>User Accounts</h1>

                <p>
                    View registered resident accounts and their
                    submitted reports.
                </p>

            </div>

            {/* ================================================
                NOTIFICATION NAVIGATION ERROR
                ================================================ */}

            {navigationError && (
                <p role="alert">
                    {navigationError}
                </p>
            )}

            {/* ================================================
                VERIFICATION STATUS TABS
                ================================================ */}

            <div
                className="verification-account-tabs"
                aria-label="Verification status filters"
            >

                {verificationTabs.map(([value, label]) => {

                    const count =
                        loading || error
                            ? "—"
                            : value === "all"
                                ? users.length
                                : users.filter(user =>
                                    user.verification_status ===
                                    value
                                ).length;

                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={
                                verificationFilter === value
                            }
                            className={
                                verificationFilter === value
                                    ? "active"
                                    : ""
                            }
                            onClick={() =>
                                handleVerificationFilter(value)
                            }
                        >

                            {label} ({count})

                        </button>
                    );
                })}

            </div>

            {/* ================================================
                SEARCH AND FILTER CONTROLS
                ================================================ */}

            <div className="user-accounts-controls">

                {/* Search Residents */}

                <div className="user-accounts-search">

                    <input
                        type="text"
                        placeholder="Search users..."
                        value={searchTerm}
                        onChange={handleSearchChange}
                        aria-label="Search resident accounts"
                    />

                    <FontAwesomeIcon
                        icon={faMagnifyingGlass}
                    />

                </div>

                {/* Resident Account Filter */}

                <div className="user-accounts-filter-wrapper">

                    <button
                        ref={filterButtonRef}
                        type="button"
                        className={`user-accounts-filter ${
                            showFilter ? "active" : ""
                        }`}
                        onClick={() =>
                            setShowFilter(previous => !previous)
                        }
                        aria-expanded={showFilter}
                        aria-haspopup="dialog"
                        aria-controls={
                            showFilter
                                ? "admin-user-accounts-filter"
                                : undefined
                        }
                    >

                        <span>Filters</span>

                        <FontAwesomeIcon icon={faFilter} />

                    </button>

                    <AdminFilter
                        isOpen={showFilter}
                        onClose={() =>
                            setShowFilter(false)
                        }
                        onApply={handleApplyFilters}
                        filters={appliedFilters}
                        anchorRef={filterButtonRef}
                    />

                </div>

            </div>

            {/* ================================================
                ACCOUNT SUMMARY
                ================================================ */}

            {!loading && !error && (

                <div className="user-accounts-summary">

                    <p>

                        Showing {filteredUsers.length} of
                        {" "}
                        {users.length} registered residents

                    </p>

                    <button
                        type="button"
                        className="user-accounts-refresh-bttn"
                        onClick={fetchUsers}
                        disabled={loading}
                    >

                        <FontAwesomeIcon
                            icon={faRotateRight}
                        />

                        Refresh

                    </button>

                </div>

            )}

            {/* ================================================
                USER ACCOUNTS TABLE
                ================================================ */}

            <div className="user-accounts-table-container">

                <table className="user-accounts-table">

                    {/* TABLE HEADER */}

                    <thead>

                        <tr>

                            <th scope="col">No.</th>

                            <th scope="col">User</th>

                            <th scope="col">
                                Phone Number
                            </th>

                            <th scope="col">Email</th>

                            <th scope="col">
                                Total Reports
                            </th>

                            <th scope="col">
                                Verification
                            </th>

                            <th scope="col">Action</th>

                        </tr>

                    </thead>

                    {/* TABLE BODY */}

                    <tbody>

                        {/* ====================================
                            LOADING STATE
                            ==================================== */}

                        {loading ? (

                            <tr>

                                <td colSpan={7}>

                                    <div
                                        className="user-accounts-loading"
                                        role="status"
                                    >

                                        <FontAwesomeIcon
                                            icon={faSpinner}
                                            spin
                                        />

                                        <p>
                                            Loading resident accounts...
                                        </p>

                                    </div>

                                </td>

                            </tr>

                        ) : error ? (

                            /* ================================
                               ERROR STATE
                               ================================ */

                            <tr>

                                <td colSpan={7}>

                                    <div
                                        className="user-accounts-error"
                                        role="alert"
                                    >

                                        <FontAwesomeIcon
                                            icon={faCircleExclamation}
                                        />

                                        <p>{error}</p>

                                        <button
                                            type="button"
                                            className="user-accounts-refresh-bttn"
                                            onClick={fetchUsers}
                                        >

                                            <FontAwesomeIcon
                                                icon={faRotateRight}
                                            />

                                            Try Again

                                        </button>

                                    </div>

                                </td>

                            </tr>

                        ) : filteredUsers.length === 0 ? (

                            /* ================================
                               EMPTY STATE
                               ================================ */

                            <tr>

                                <td colSpan={7}>

                                    <div className="user-accounts-empty">

                                        <FontAwesomeIcon
                                            icon={faUser}
                                        />

                                        <p>

                                            {searchTerm.trim() ||
                                            verificationFilter !== "all"

                                                ? "No matching resident accounts found."

                                                : "No registered resident accounts available."}

                                        </p>

                                    </div>

                                </td>

                            </tr>

                        ) : (

                            /* ================================
                               PAGINATED RESIDENT ACCOUNTS
                               ================================ */

                            paginatedUsers.map((user, index) => (

                                <tr key={user.id}>

                                    {/* Row Number */}

                                    <td>

                                        {startIndex + index + 1}

                                    </td>

                                    {/* Resident Name and Avatar */}

                                    <td>

                                        <div className="user-account-name">

                                            <AccountAvatar
                                                user={user}
                                            />

                                            <div className="user-account-name-information">

                                                <span>
                                                    {user.full_name}
                                                </span>

                                                <small className="user-account-role role-resident">

                                                    Registered Resident

                                                </small>

                                            </div>

                                        </div>

                                    </td>

                                    {/* Phone Number */}

                                    <td>

                                        {user.phone_number ||
                                            "Not provided"}

                                    </td>

                                    {/* Email Address */}

                                    <td>

                                        {user.email ? (

                                            <a
                                                href={`mailto:${user.email}`}
                                                className="user-account-email"
                                            >

                                                {user.email}

                                            </a>

                                        ) : (

                                            "Not provided"

                                        )}

                                    </td>

                                    {/* Total Submitted Reports */}

                                    <td>

                                        {user.total_reports}

                                        {" "}

                                        {user.total_reports === 1

                                            ? "Report"

                                            : "Reports"}

                                    </td>

                                    {/* Verification Status */}

                                    <td>

                                        <span
                                            className={`verification-account-badge ${user.verification_status}`}
                                        >

                                            {verificationTabs.find(
                                                ([value]) =>
                                                    value ===
                                                    user.verification_status
                                            )?.[1] || "Unknown"}

                                        </span>

                                    </td>

                                    {/* View Profile */}

                                    <td>

                                        <button
                                            type="button"
                                            className="view-profile-bttn"
                                            onClick={() =>
                                                handleViewProfile(user)
                                            }
                                        >

                                            <FontAwesomeIcon
                                                icon={faEye}
                                            />

                                            {user.verification_status ===
                                            "pending"

                                                ? "Review ID"

                                                : "View Profile"}

                                        </button>

                                    </td>

                                </tr>

                            ))

                        )}

                    </tbody>

                </table>

            </div>

            {/* ================================================
                TABLE PAGINATION

                Uses the same styling as Report Records.
                ================================================ */}

            {!loading &&
            !error &&
            filteredUsers.length > 0 && (

                <nav
                    className="report-records-pagination"
                    aria-label="Resident accounts pagination"
                >

                    {/* Pagination Summary */}

                    <p
                        className="report-records-pagination-info"
                        aria-live="polite"
                    >

                        Showing {startIndex + 1}–{endIndex} of
                        {" "}
                        {filteredUsers.length} residents

                    </p>

                    {/* Pagination Controls */}

                    <div className="report-records-pagination-buttons">

                        {/* Previous Page */}

                        <button
                            type="button"
                            className="report-records-page-button"
                            aria-label="Previous page"
                            disabled={
                                safeCurrentPage === 1
                            }
                            onClick={handlePreviousPage}
                        >

                            <FontAwesomeIcon
                                icon={faChevronLeft}
                            />

                        </button>

                        {/* Current Page */}

                        <span
                            className="report-records-page-number"
                            aria-live="polite"
                        >

                            Page {safeCurrentPage} of {totalPages}

                        </span>

                        {/* Next Page */}

                        <button
                            type="button"
                            className="report-records-page-button"
                            aria-label="Next page"
                            disabled={
                                safeCurrentPage === totalPages
                            }
                            onClick={handleNextPage}
                        >

                            <FontAwesomeIcon
                                icon={faChevronRight}
                            />

                        </button>

                    </div>

                </nav>

            )}

            {/* ================================================
                RESIDENT PROFILE MODAL
                ================================================ */}

            {selectedUser && !selectedReport && (

                <ResidentProfileModal
                    key={selectedUser.id}
                    resident={selectedUser}
                    onClose={handleCloseProfile}
                    onViewDetails={handleViewDetails}
                />

            )}

            {/* ================================================
                REPORT DETAILS LOADING AND ERROR FEEDBACK
                ================================================ */}

            {selectedUser &&
            !selectedReport &&
            (loadingReport || reportError) && (

                <div
                    className="user-accounts-report-feedback"
                    role={reportError ? "alert" : "status"}
                    style={{
                        position: "fixed",
                        right: "24px",
                        bottom: "24px",
                        zIndex: 99999,
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "14px 18px",
                        maxWidth:
                            "min(360px, calc(100vw - 48px))",
                        backgroundColor: "#ffffff",
                        border: "1px solid #d6d6d6",
                        borderRadius: "8px",
                        boxShadow:
                            "0 4px 16px rgba(0,0,0,0.15)",
                        color: reportError
                            ? "#d9444a"
                            : "#347573"
                    }}
                >

                    <FontAwesomeIcon
                        icon={
                            loadingReport
                                ? faSpinner
                                : faCircleExclamation
                        }
                        spin={loadingReport}
                    />

                    <span>

                        {loadingReport

                            ? "Loading report details..."

                            : reportError}

                    </span>

                    {reportError && (

                        <button
                            type="button"
                            onClick={() =>
                                setReportError("")
                            }
                            style={{
                                border: "none",
                                background: "transparent",
                                color: "inherit",
                                cursor: "pointer"
                            }}
                        >

                            Dismiss

                        </button>

                    )}

                </div>

            )}

            {/* ================================================
                DETAILED REPORT MODAL

                Read-only because case management is handled
                through the Overview page.
                ================================================ */}

            {selectedReport && (

                <DetailedReportModal
                    key={selectedReport.id}
                    report={selectedReport}
                    onClose={handleCloseReport}
                    readOnly={true}
                />

            )}

        </main>
    );
}