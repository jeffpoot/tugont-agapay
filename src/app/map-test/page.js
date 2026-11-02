
"use client";

import { useState } from "react";
import MapPickerWrapper from "@/components/map/MapPickerWrapper";
import { createClient } from "@/lib/supabase/client";

export default function MapTest() {
  const [location, setLocation] = useState({
    latitude: null,
    longitude: null,
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleSaveLocation = async () => {
    if (location.latitude === null || location.longitude === null) {
      setMessage("Please select a location on the map first.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setMessage("Please log in first.");
        return;
      }

      // This is a temporary test.
      // Coordinates will be saved together with the actual report later.
      setMessage("Location selected successfully!");

      console.log("Selected location:", {
        latitude: location.latitude,
        longitude: location.longitude,
      });
    } catch (error) {
      console.error(error);
      setMessage("Unable to save the selected location.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ padding: "30px" }}>
      <h1>Pick Your Location</h1>
      <p>Click anywhere on the map to select the incident location.</p>

      <MapPickerWrapper
        latitude={location.latitude}
        longitude={location.longitude}
        onLocationSelect={(coordinates) => {
          setLocation(coordinates);
          setMessage("");
        }}
      />

      <div style={{ marginTop: "15px" }}>
        <p>Latitude: {location.latitude ?? "Not selected"}</p>
        <p>Longitude: {location.longitude ?? "Not selected"}</p>

        <button
          type="button"
          onClick={handleSaveLocation}
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Location"}
        </button>

        {message && <p>{message}</p>}
      </div>
    </main>
  );
}
