"use client";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState } from "react";
import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";
import { useRouter } from "next/navigation";
import DiscardCreationModal from "@/components/modals/Resident/discardCreation/page";
import ReportSubmittedModal from "@/components/modals/Resident/submitCreation/page";


export default function CreateComplaint() {

    const supabase = createClient();
    const [locatingCurrentLocation, setLocatingCurrentLocation] = useState(false);
    const [fullName, setFullName] = useState("");
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [location, setLocation] = useState("");
    const [incidentDateTime, setIncidentDateTime] = useState("");
    const [description, setDescription] = useState("");
    const [consentGiven, setConsentGiven] = useState(false);
    const [showMapModal, setShowMapModal] = useState(false);
    const [selectedCoordinates, setSelectedCoordinates] = useState({
        latitude: null,
        longitude: null
    });
    const [locationLoading, setLocationLoading] = useState(false);
    const router = useRouter();

    const [showDiscardConfirmation, setShowDiscardConfirmation] = useState(false);
    const [showSubmittedModal, setShowSubmittedModal] = useState(false);


    // Selected images
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const handleUseCurrentLocation = () => {
            if (!navigator.geolocation) {
                setError("Your browser does not support location services.");
                return;
            }

            setLocatingCurrentLocation(true);
            setError("");

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const coordinates = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                    };

                    setSelectedCoordinates(coordinates);
                    setShowMapModal(true);
                    setLocatingCurrentLocation(false);
                },
                (error) => {
                    let message = "Unable to retrieve your current location.";

                    if (error.code === error.PERMISSION_DENIED) {
                        message = "Location permission was denied. Please allow location access in your browser.";
                    } else if (error.code === error.POSITION_UNAVAILABLE) {
                        message = "Your current location is unavailable.";
                    } else if (error.code === error.TIMEOUT) {
                        message = "Location request timed out. Please try again.";
                    }

                    setError(message);
                    setLocatingCurrentLocation(false);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 15000,
                    maximumAge: 0,
                }
            );
        };


    

    // Image upload limits
    const MAX_IMAGES = 5;
    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    const allowedImageTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    // Complaint Categories
    const complaintCategories = [
        "Infrastructure & Roads",
        "Environment & Sanitation",
        "Animals & Community Complaints",
        "Utilities & Public Service",
        "Accidents"
    ];

    // Get authenticated resident name
    useEffect(() => {
        async function getUserName() {
            const {
                data: { user },
                error
            } = await supabase.auth.getUser();

            if (error || !user) {
                setFullName("Resident");
                return;
            }

            setFullName(
                user.user_metadata?.full_name || "Resident"
            );
        }

        getUserName();
    }, []);

    // Handle image selection
    function handleImageChange(event) {
        const selectedFiles = Array.from(event.target.files || []);

        setError("");

        if (images.length + selectedFiles.length > MAX_IMAGES) {
            setError(`You can only upload a maximum of ${MAX_IMAGES} images.`);
            event.target.value = "";
            return;
        }

        const validImages = [];

        for (const file of selectedFiles) {
            if (!allowedImageTypes.includes(file.type)) {
                setError("Only JPG, PNG, and WebP images are allowed.");
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                setError(`${file.name} exceeds the 5 MB file size limit.`);
                continue;
            }

            validImages.push({
                file: file,
                previewUrl: URL.createObjectURL(file)
            });
        }

        setImages((previous) => [...previous, ...validImages]);

        event.target.value = "";
    }

    // Remove selected image
    function removeImage(index) {
        setImages((previous) => {
            const imageToRemove = previous[index];

            if (imageToRemove?.previewUrl) {
                URL.revokeObjectURL(imageToRemove.previewUrl);
            }

            return previous.filter((_, i) => i !== index);
        });
    }

    // Submit Complaint
    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) return;

        setError("");
        setSuccess("");

        // Validate required fields
        if (
            !title.trim() ||
            !category ||
            !location.trim() ||
            !incidentDateTime ||
            !description.trim()
            
        ) {
            setError("Please complete all required fields.");
            return;
        }

        // Map location validation
        if (
            selectedCoordinates.latitude === null ||
            selectedCoordinates.longitude === null
        ) {
            setError("Please select the incident location on the map.");
            return;
        }

        // Description length validation
        if (description.trim().length < 10) {
            setError("Description must contain at least 10 characters.");
            return;
        }

        // Consent validation
        if (!consentGiven) {
            setError("Please agree to the consent statement before submitting.");
            return;
        }

        const incidentDate = new Date(incidentDateTime);

        if (Number.isNaN(incidentDate.getTime())) {
            setError("Please enter a valid incident date and time.");
            return;
        }

        setLoading(true);

        let reportCreated = false;
        let uploadedPaths = [];

        try {
            // Step 1: Get authenticated user
            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) {
                throw new Error(authError.message);
            }

            if (!user) {
                throw new Error("Please log in before submitting a complaint.");
            }

            // Step 2: Insert complaint into reports table
            const {
                data: report,
                error: insertError
            } = await supabase
                .from("reports")
                .insert({
                    resident_id: user.id,
                    report_type: "community_complaint",
                    title: title.trim(),
                    category,
                    description: description.trim(),
                    location: location.trim(),
                    latitude: selectedCoordinates.latitude,
                    longitude: selectedCoordinates.longitude,
                    incident_datetime: incidentDate.toISOString(),
                    consent_given: true
                })
                .select("id")
                .single();

            if (insertError) {
                throw new Error(insertError.message);
            }

            reportCreated = true;// Step 3: Upload selected images
            if (images.length > 0) {
                const attachmentRecords = [];

                for (const image of images) {

                    // Get the actual File object
                    const file = image.file;

                    const safeFileName = file.name.replace(
                        /[^a-zA-Z0-9._-]/g,
                        "_"
                    );

                    const filePath = `${user.id}/${report.id}/${crypto.randomUUID()}-${safeFileName}`;

                    const { data: uploadData, error: uploadError } =
                        await supabase.storage
                            .from("report-attachments")
                            .upload(filePath, file, {
                                contentType: file.type,
                                upsert: false
                            });

                    if (uploadError) {
                        throw new Error(
                            `Failed to upload ${file.name}: ${uploadError.message}`
                        );
                    }

                    uploadedPaths.push(uploadData.path);

                    // Prepare attachment database record
                    attachmentRecords.push({
                        report_id: report.id,
                        file_url: uploadData.path,
                        file_name: file.name,
                        file_type: file.type,
                        uploaded_by: user.id
                    });
                }

                // Step 4: Save attachment information
                const { error: attachmentError } = await supabase
                    .from("report_attachments")
                    .insert(attachmentRecords);

                if (attachmentError) {
                    throw new Error(attachmentError.message);
                }
            }

            // Step 5: Display success message
            setSuccess("");
            setShowSubmittedModal(true);

            // Step 6: Clear form
            setTitle("");
            setCategory("");
            setLocation("");
            setSelectedCoordinates({
                latitude: null,
                longitude: null
            });
            setIncidentDateTime("");
            setDescription("");
            setConsentGiven(false);
            setImages([]);


        } catch (err) {
            console.error("Complaint submission error:", err);

            // Remove uploaded files if attachment saving failed
            if (uploadedPaths.length > 0) {
                const { error: cleanupError } = await supabase.storage
                    .from("report-attachments")
                    .remove(uploadedPaths);

                if (cleanupError) {
                    console.error("Attachment cleanup error:", cleanupError);
                }
            }

            if (reportCreated) {
                setSuccess("Your complaint was submitted, but its images could not be saved.");
                setError(
                    `Please do not submit the complaint again. Attachment error: ${err.message}`
                );

                // Clear the form because the report itself was already created
                setTitle("");
                setCategory("");
                setLocation("");
                setIncidentDateTime("");
                setDescription("");
                setConsentGiven(false);
                setImages([]);
            } else {
                setError(
                    err?.message ||
                    "Failed to submit your complaint. Please try again."
                );
            }

        } finally {
            setLoading(false);
        }
    }

    //Location reverse geocoding
    async function handleMapSave(coordinates) {
        setSelectedCoordinates({
            latitude: coordinates.latitude,
            longitude: coordinates.longitude
        });

        setLocationLoading(true);
        setError("");

        try {
            const response = await fetch(
                `/api/reverse-geocode?lat=${coordinates.latitude}&lon=${coordinates.longitude}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Unable to identify location.");
            }

            setLocation(data.location);

        } catch (err) {
            console.error("Location lookup error:", err);
            setError("The map pin was saved, but its address could not be identified. Please enter the location manually.");

        } finally {
            setLocationLoading(false);
        }
    }
    return (
        <main>
            <div className="LeftSidePanel-container">

                <div className="Complaint-header">

                    <button
                        type="button"
                        className="complaint-back-bttn"
                        onClick={() => setShowDiscardConfirmation(true)}
                        disabled={loading}
                    >
                        Back
                    </button>

                    <h1>Complaint Details</h1>

                    <p>
                        Tell us about the issue you'd like to complain, {fullName}
                    </p>

                </div>

                <form onSubmit={handleSubmit}>

                    {/* Title Container */}
                    <div className="Complaint-title-container">

                        <label htmlFor="Complaint-title">
                            Title
                        </label>

                        <input
                            id="Complaint-title"
                            type="text"
                            placeholder="What is your complaint all about?"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={200}
                            required
                        />

                    </div>

                    {/* Category Container */}
                    <div className="Complaint-category-container">

                        <label htmlFor="Complaint-category">
                            Category
                        </label>

                        <select
                            id="Complaint-category"
                            className="Complaint-category-dropdown"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            required
                        >
                            <option value="" disabled>
                                Select complaint category
                            </option>

                            {complaintCategories.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}

                        </select>

                    </div>

                    {/* Location Container */}
                    <div className="Complaint-location-container">
                        <p>**Note:** You can manually edit the location field to provide a more specific address or nearby landmark.</p>
                        <label htmlFor="Complaint-location">
                            Location
                        </label>
                              
                        <input
                            id="Complaint-location"
                            type="text"
                            placeholder={
                                locationLoading
                                    ? "Identifying location..."
                                    : "Street, address, landmark, area"
                            }
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            required
                        />
                    
                        {locationLoading && (
                            <p>Identifying selected location...</p>
                        )}

                    </div>
                    
            

                    {/* Time & Date Container */}
                    <div className="Complaint-time&date-container">

                        <label htmlFor="Complaint-time&date">
                            Time & Date
                        </label>

                        <input
                            id="Complaint-time&date"
                            type="datetime-local"
                            value={incidentDateTime}
                            onChange={(e) => setIncidentDateTime(e.target.value)}
                            required
                        />

                    </div>

                    {/* Description Container */}
                    <div className="Compaint-Description-Container">

                        <label htmlFor="Complaint-Description">
                            Description
                        </label>

                        <textarea
                            id="Complaint-Description"
                            placeholder="Provide a detailed description/explanation of the issue. Include when and how you noticed it affects the community."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            minLength={10}
                            required
                        />

                        <p>
                            Minimum of 10 characters. Please be specific to help
                            us understand and resolve the issue/complaint faster.
                        </p>

                    </div>

                    {/* Image Upload Container */}
                    <div className="Complaint-image-container">

                        <label htmlFor="Complaint-images">
                            Attach Images (Optional)
                        </label>

                        <input
                            id="Complaint-images"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleImageChange}
                            disabled={images.length >= MAX_IMAGES || loading}
                        />

                        <p>
                            JPG, PNG, or WebP. Maximum of 5 images, 5 MB each.
                        </p>

                        {/* Selected Images */}
                        {images.length > 0 && (
                            <div className="Complaint-selected-images">

                                <div className="Complaint-selected-images-header">
                                    <h3>Selected Photos</h3>
                                    <span>{images.length}/5 images</span>
                                </div>

                                <div className="Complaint-image-carousel">

                                    {images.map((image, index) => (
                                        <div
                                            className="Complaint-image-preview"
                                            key={`${image.file.name}-${index}`}
                                        >
                                            <img
                                                src={image.previewUrl}
                                                alt={image.file.name}
                                            />

                                            <button
                                                type="button"
                                                className="Complaint-remove-image"
                                                onClick={() => removeImage(index)}
                                                disabled={loading}
                                                aria-label={`Remove ${image.file.name}`}
                                            >
                                                ×
                                            </button>

                                            <p title={image.file.name}>
                                                {image.file.name}
                                            </p>
                                        </div>
                                    ))}

                                </div>
                            </div>
                        )}

                    </div>

                    {/* Map Container */}
                    <div className="Complaint-map-container">
                       <button
                            type="button"
                            className="Complaint-map-preview"
                            onClick={() => setShowMapModal(true)}
                            disabled={loading}
                        >
                            <MapPreviewWrapper
                                latitude={selectedCoordinates.latitude}
                                longitude={selectedCoordinates.longitude}
                            />

                            <div className="Complaint-map-overlay">
                                <span>
                                    {selectedCoordinates.latitude !== null
                                        ? "Change Pinned Location"
                                        : "Select Location on Map"}
                                </span>
                            </div>
                        </button>

                        {selectedCoordinates.latitude !== null && (
                            <p className="Complaint-map-selected">
                                <span>Location pinned</span>
                                <span>
                                    {selectedCoordinates.latitude.toFixed(6)},
                                    {selectedCoordinates.longitude.toFixed(6)}
                                </span>
                            </p>
                        )}
                    </div>
                    
                    <div className="Complaint-current-location-container">
                        <button
                        type="button"
                        onClick={handleUseCurrentLocation}
                        disabled={loading || locatingCurrentLocation}
                    >
                        {locatingCurrentLocation
                            ? "Locating..."
                            : "Use My Current Location"}
                    </button>
                    </div>
                    {/* Consent Container */}
                    <div className="Complaint-consent-container">
                        <h3>Consent Declaration</h3>
                        <p>I agree that the information I provide may be collected and processed 
                            for the purpose of evaluating and resolving my complaint, 
                            in accordance with applicable data privacy laws.</p>
                        <label htmlFor="Complaint-consent">
                            <input
                                id="Complaint-consent"
                                type="checkbox"
                                checked={consentGiven}
                                onChange={(e) => setConsentGiven(e.target.checked)}
                                required
                            />

                            I agree and consent to the processing of my information.
                        </label>

                    </div>

                    {/* Error Message */}
                    {error && (
                        <p className="error-message" role="alert">
                            {error}
                        </p>
                    )}

                    {/* Success Message */}
                    {success && (
                        <p className="success-message" role="status">
                            {success}
                        </p>
                    )}

                    {/* Submit Button */}
                    <button
                        type="submit"
                        className="Complaint-submit-bttn"
                        disabled={loading}
                    >
                        {loading ? "Submitting..." : "Submit Complaint"}
                    </button>

                </form>

            </div>
            <ReportSubmittedModal
                isOpen={showSubmittedModal}
                onClose={() => router.push("/resident")}
            />

            <DiscardCreationModal
                isOpen={showDiscardConfirmation}
                onCancel={() => setShowDiscardConfirmation(false)}
                onConfirm={() => router.push("/resident")}
            />

            {/* Map Modal */}
            <MapModal
                isOpen={showMapModal}
                onClose={() => setShowMapModal(false)}
                latitude={selectedCoordinates.latitude}
                longitude={selectedCoordinates.longitude}
                onSave={handleMapSave}
            />
        </main>
    );
}
