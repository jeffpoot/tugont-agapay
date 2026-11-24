import "../../style/admin.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faClock,
    faSpinner,
    faCircleCheck,
    faFileCircleXmark,
    faMagnifyingGlass
} from "@fortawesome/free-solid-svg-icons";
export default function Overview() {
    return (
        <main className="admin-overview-page">

            {/* Welcome Header */}
            <section className="overview-welcome-container">
                <h1>Kamusta, Brgy. Off. Name</h1>
                <p>
                    Manage your community reports and monitor their progress.
                </p>

                {/* Report Statistics */}
                <div className="overview-statistics">
                        <div className="overview-statistics-pending">
                            <FontAwesomeIcon icon={faClock} />
                            <div>
                                <p>PENDING</p>
                                <h2>12</h2>
                            </div>
                        </div>

                        <div className="overview-statistics-in-progress">
                            <FontAwesomeIcon icon={faSpinner} />
                            <div>
                                <p>IN PROGRESS</p>
                                <h2>12</h2>
                            </div>
                        </div>
                        
                        <div className="overview-statistics-resolved">
                            <FontAwesomeIcon icon={faCircleCheck} />
                            <div>
                                <p>RESOLVED</p>
                                <h2>12</h2>
                            </div>
                        </div>

                        <div className="overview-statistics-rejected">
                            <FontAwesomeIcon icon={faFileCircleXmark} />
                            <div>
                                <p>REJECTED</p>
                                <h2>12</h2>
                            </div>
                        </div>                        
                </div>
            </section>


            {/* Cases and Current Cases */}
            <section className="overview-cases-layout">

                {/* Cases Section */}
                <div className="overview-cases-container">

                    <div className="overview-section-header">
                        <h2>Cases</h2>

                        <div className="overview-search">
                            <input
                                type="text"
                                placeholder="Search..."
                            />
                            <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </div>
                    </div>

                    {/* Case Categories */}
                    <div className="overview-case-categories">

                        {/* Community Complaints */}
                        <div className="overview-case-category">

                            <h3>Community Complaints</h3>

                            <div className="overview-case-list">
                                //content here
                            </div>

                        </div>


                        {/* Disaster Reports */}
                        <div className="overview-case-category">

                            <h3>Disaster Reports</h3>

                            <div className="overview-case-list">
                                //content here
                            </div>

                        </div>

                    </div>

                </div>


                {/* Current Cases Section */}
                <div className="overview-current-cases-container">

                    <div className="overview-section-header">
                        <h2>Current Cases</h2>

                        <div className="overview-search">
                            <input
                                type="text"
                                placeholder="Search..."
                            />
                            <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </div>
                    </div>

                    <div className="overview-current-cases-count">
                        <h2>Total Cases:</h2>
                    </div>

                    <div className="overview-current-cases-list">
                        //content here
                    </div>
                </div>
            </section>


            {/* Recent Filed Complaints / Reports */}
            <section className="overview-recent-reports-container">

                <div className="overview-section-header">
                    <h2>Recent Filed Complaints / Reports</h2>
                </div>

                <div className="overview-recent-reports-list">
                    //content here
                </div>
            </section>
        </main>
    );
}
