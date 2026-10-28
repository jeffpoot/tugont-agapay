// Use Client is used to use the function of the clients
"use client";
import { createClient } from "@/lib/supabase/client";
import { useEffect ,useState } from "react";
import Link from "next/link";

export default function CreateDisaster(){ // funtion name will change per page
    const [fullName, setFullName] = useState("");
    const supabase = createClient();

    useEffect(() => {
        async function getUserName() {
            const { data: { user } } = await supabase.auth.getUser();

            setFullName(user?.user_metadata?.full_name || "Resident");
        }

        getUserName();
    }, []);

    return(
        <main>
            
            {/* Left side panel para di malito */}
            <div className="LeftSidePanel-container">
                 <div className="Disaster-header">
                    <Link href="/resident">
                        <button 
                            type="button"
                            className="Disaster-back-bttn"
                        >Back</button>
                    </Link>
                    <h1>Disaster Details</h1>
                    <p>Tell us about the issue you'd like to report, {fullName}</p>
                </div>

                <form>
                    {/* Title Container */}
                    <div className="Disaster-title-container">
                        {/* Title */}
                        <label>
                            Title
                        </label>
                        <input
                        id="Disaster-title"
                        type="text"
                        placeholder="What is your report all about?" 
                        />
                    </div>
                    
                    {/* Category Container */}
                    <div className="Disaster-category-container">
                        {/* Category */}
                        <label>
                            Category
                        </label>
                        <button
                        className="Disaster-category-dropdown"
                        type="button"
                        >Select Disaster category</button>
                    </div>

                    {/* Location Container */}
                    <div className="Disaster-location-container">
                        {/* Title */}
                        <label>
                            Location
                        </label>
                        <input
                        id="Disaster-location"
                        type="text"
                        placeholder="Street, address, landmark, area" 
                        />
                    </div>

                    {/* Time & Date Container */}
                    <div className="Disaster-time&date-container">
                        {/* Time & Date */}
                        <label> 
                            Time & Date
                        </label>
                        <input
                        id="Disaster-time&date"
                        type="datetime-local"
                        placeholder="Select Time And Date" 
                        />  
                    </div>

                    {/* Priority Level Container */}
                    <div className="Disaster-Priority-level-container">
                        <label>Priority Level</label>
                        {/* Urgent button */}
                        <button 
                            className="Disaster-Urgent-bttn"
                            type="button"
                            >Urgent
                        </button>

                        {/* Attention Needed button */}
                        <button 
                            className="Disaster-Attention-Needed-bttn"
                            type="button"
                            >Attention Needed
                        </button>

                        {/* Non-Urgent button */}
                        <button 
                            className="Disaster-Non-Urgent-bttn"
                            type="button"
                            >Non-Urgent
                        </button>
                    </div>
                    
                    {/* Description Container */}
                    <div className="Disaster-Description-Container">
                        <label>Description</label>
                        <input
                        id="Disaster-Description"
                        type="text"
                        placeholder="Provide a detailed description/explanation of the issue. Include when and how you noticed it affects the community " 
                        />      
                        <p>Minimum of 10 characters. Please be specific to help us understand and resolve the issue/complaint faster.</p>                  
                        
                    </div>
                </form>
            </div>
           
        </main>
    );
    
}