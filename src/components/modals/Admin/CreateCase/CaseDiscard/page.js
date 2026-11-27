
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";

export default function CaseDiscard() {
    return (
        <div className="case-discard-overlay">
            <div className="case-discard-modal">

                {/* Header */}
                <div className="case-discard-header">
                    <FontAwesomeIcon
                        icon={faCircleInfo}
                        className="case-discard-icon"
                    />

                    <h2>Discard Case</h2>
                </div>

                {/* Description */}
                <div className="case-discard-content">
                    <p>
                        Are you sure you want to discard this case?
                        All unsaved changes will be permanently lost
                        and cannot be recovered.
                    </p>
                </div>

                {/* Buttons */}
                <div className="case-discard-actions">
                    <button
                        type="button"
                        className="case-discard-cancel"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="case-discard-confirm"
                    >
                        Discard
                    </button>
                </div>

            </div>
        </div>
    );
}
