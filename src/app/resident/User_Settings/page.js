
import Image from "next/image";

export default function UserSettings(){

    return(
        <main>
            {/*Resident User Settings Container */}
            <div className="Resident-UserSettings-container">
                <h1>User Settings</h1>

                {/*Resident Account Profile*/}
                <div className="Resident-Account-Profile">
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
                </div>

                {/*Top Right Container*/}
                <div className="Resident-Top-Account-Information-Container">
                    <div>
                        <h2>Full Name</h2>
                      
                                          
                    </div>
                </div>
            </div>
        </main>
    );
   
}