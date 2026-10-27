import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
export default function ResidentPage() {
  return (
    <main>

      {/* This Buttons doesnt do anything yet */}
      <div className="Create_bttn_container">
        {/* Community complaint button for creation */}
        <Link href="/resident/Complaint">
          <button
            type="button"
            className="community_complaint_create_bttn"
          >File Community Complaint
          </button>
        </Link>
        {/* disaster report button   for creation */}
        <Link href="/resident/Disaster">
          <button
            type="button"
            className="disaster_report_create_bttn"
          >File Disaster Report</button>
        </Link>
      </div>


      {/* Recent Complaints / Reports header */}
      <div className="Recent_complaint_report_header">
        <h1>Recent Complaints/Reports</h1>
        <div className="Search-container">
            {/* Search bar */}
            <input
              type="text"
              id="recent-search-bar"
              placeholder="Search reports..."
              
            />
            {/* Search Icon ito */}
            <FontAwesomeIcon icon={faSearch} /> 
        </div>
        
        {/* Filter */}
        <button
          type="button"
          className="recent-filter-bttn"
          >
            Filters
          </button>
      </div>


            {/* Recent Reports Container */}
      <div className="recent-reports-container">
          <div className="recent-reports-list">

              

          </div>

      </div>
    </main>
  );
}