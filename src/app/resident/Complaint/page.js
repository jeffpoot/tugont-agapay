"use client";
import { createClient } from "@/lib/supabase/client";
import { useEffect ,useState } from "react";
import Link from "next/link";

export default function CreateComplaint(){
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
                 <div className="Complaint-header">
                    <Link href="/resident">
                        <button 
                            type="button"
                            className="complaint-back-bttn"
                        >Back</button>
                    </Link>
                    <h1>Complaint Details</h1>
                    <p>Tell us about the issue you'd like to complain, {fullName}</p>
                </div>

                <form>
                    {/* Title Container */}
                    <div className="Complaint-title-container">
                        {/* Title */}
                        <label>
                            Title
                        </label>
                        <input
                        id="Complaint-title"
                        type="text"
                        placeholder="What is your complaint all about?" 
                        />
                    </div>
                    
                    {/* Category Container */}
                    <div className="Complaint-category-container">
                        {/* Category */}
                        <label>
                            Category
                        </label>
                        <button
                        className="Complaint-category-dropdown"
                        type="button"
                        >Select complaint category</button>
                    </div>

                    {/* Location Container */}
                    <div className="Complaint-location-container">
                        {/* Title */}
                        <label>
                            Location
                        </label>
                        <input
                        id="Complaint-location"
                        type="text"
                        placeholder="Street, address, landmark, area" 
                        />
                    </div>

                    {/* Time & Date Container */}
                    <div className="Complaint-time&date-container">
                        {/* Time & Date */}
                        <label>
                            Time & Date
                        </label>
                        <input
                        id="Complaint-time&date"
                        type="datetime-local"
                        placeholder="Select Time And Date" 
                        />  
                    </div>

                    {/* Priority Level Container */}
                    <div className="Complaint-Priority-level-container">
                        <label>Priority Level</label>
                        {/* Urgent button */}
                        <button 
                            className="Complaint-Urgent-bttn"
                            type="button"
                            >Urgent
                        </button>

                        {/* Attention Needed button */}
                        <button 
                            className="Complaint-Attention-Needed-bttn"
                            type="button"
                            >Attention Needed
                        </button>

                        {/* Non-Urgent button */}
                        <button 
                            className="Complaint-Non-Urgent-bttn"
                            type="button"
                            >Non-Urgent
                        </button>
                    </div>
                    
                    {/* Description Container */}
                    <div className="Compaint-Description-Container">
                        <label>Description</label>
                        <input
                        id="Complaint-Description"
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