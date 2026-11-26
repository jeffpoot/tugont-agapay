
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFloppyDisk } from "@fortawesome/free-solid-svg-icons";

export default function CaseUpload() {
    return (
        <div className="case-upload-overlay">
            <div className="case-upload-modal">

                {/* Header */}
                <div className="case-upload-header">
                    <FontAwesomeIcon
                        icon={faFloppyDisk}
                        className="case-upload-icon"
                    />

                    <h2>Case uploaded</h2>
                </div>

                {/* Description */}
                <div className="case-upload-content">
                    <p>
                        The case has been successfully uploaded.
                        The information has been saved and is ready
                        for processing.
                    </p>
                </div>

                {/* Buttons */}
                <div className="case-upload-actions">
                    <button
                        type="button"
                        className="case-upload-cancel"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="case-upload-okay"
                    >
                        Okay
                    </button>
                </div>

            </div>
        </div>
    );
}
