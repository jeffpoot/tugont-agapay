"use client";
import "../../style/admin.css";
import { useRef, useState } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faIdCard,
    faUser,
    faEnvelope,
    faPhone,
    faLocationDot,
    faPencil,
    faAngleRight,
    faKey
} from "@fortawesome/free-solid-svg-icons";

export default function UserSettings(){
    const [fullname, setFullname] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [address, setAddress] = useState('');

    return(
        <main>
            {/*Admin User Settings Container */}
            <div className="Admin-UserSettings-container">
                <h1>User Settings</h1>

                {/*Admin Account Profile*/}
                <div className="Admin-Account-Profile">
                    <FontAwesomeIcon icon={faIdCard} />
                    <h2>Account Information</h2>
                    <Image
                        src="/TugontLogo.svg"
                        alt="Tugon't Agapay Logo"
                        width={100}
                        height={100}
                        className="logo"
                    />
                    <p>
                        Profile Photo Requirements
                        <br/>
                        - JPEG or PNG 
                        <br/>- Maximum 5 MB
                        <br/>- Recommended: 400 × 400 px or higher
                        <br/>- Square image recommended
                        <br/>- Use a clear and appropriate photo
                    </p>

                    <button 
                        type="button" 
                        className="Resident-Edit-Profile-Photo-Bttn">
                        Edit Profile Photo
                    </button>
                    <FontAwesomeIcon icon={faPencil} />
                    
                </div>


                {/*Top Right Container*/}
                <div className="Admin-Top-Account-Information-Container">
                    
                    {/*Full Name*/}
                    <div>
                        <FontAwesomeIcon icon={faUser} />
                        <h2>Full Name</h2>
                        <label htmlFor="fullname">Full Name</label>
                        <input
                            id="fullname"
                            type="text"
                            placeholder="Enter your full name"
                            className="register-input"
                            value={fullname}
                            onChange={(e) => setFullname(e.target.value)}
                        />
                        <FontAwesomeIcon icon={faPencil} />
                    </div>

                    {/*Email*/}
                    <div>
                        <FontAwesomeIcon icon={faEnvelope} />
                        <h2>Email</h2>
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            placeholder="Enter your email"
                            className="register-input"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <FontAwesomeIcon icon={faPencil} />
                    </div>

                    {/*Phone Number*/}
                    <div>
                        <FontAwesomeIcon icon={faPhone} />
                        <h2>Phone Number</h2>
                        <label htmlFor="phoneNumber">Phone Number</label>
                        <input
                            id="phoneNumber"
                            type="text"
                            placeholder="Enter your phone number"
                            className="register-input"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                        />
                        <FontAwesomeIcon icon={faPencil} />
                    </div>
                      
                    {/*Address*/}
                    <div>
                        <FontAwesomeIcon icon={faLocationDot} />
                        <h2>Address</h2>
                        <label htmlFor="address">Address</label>
                        <input
                            id="address"
                            type="text"
                            placeholder="Enter your address"
                            className="register-input"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                        />
                        <FontAwesomeIcon icon={faPencil} />
                    </div>                          
                    
                </div>

                {/*Security Container*/}
                <div className="Admin-SecurityAndPrivacy-Container">
                   
                    <FontAwesomeIcon icon={faKey}/>
                    <h2>Security and Privacy</h2>

                    <div>
                        <p>Change Password</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>

                    <div>
                        <p>Two-Factor Authentication</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </div>

                {/* Logout Button */}
                <button 
                    type="submit" 
                    className="logout-button">
                        Logout
                </button>
            </div>
        </main>
    );
   
}