

export default function Help(){
return(
    <main>
        {/*Resident Help Container Header*/}
        <div className="resident-header-help-container">
            <h1>Help</h1>
            <h2>Find answers and support</h2>
        </div>
        
        {/* 1st Help Container */}
        <div className="resident-first-help-container">
            <h2>How to Report an Issue</h2>
            <p> A simple step-by-step guide to reporting issues.</p>
        
            {/*1st instruction*/}
            <div>
                <p>Choose a report type</p>
            </div>

            {/*2nd Instruction*/}  
            <div>
                <p>Enter the required information</p>
            </div> 

            {/*3rd Instruction*/}
            <div>
                <p>Add a photo and location details</p>
            </div> 

            {/*4th Instruction*/}
            <div>
                <p>Review your report</p>
            </div> 

            {/*5th Instruction*/}
            <div>
                <p>Submit your report</p>
            </div> 

            {/*6th Instruction*/}
            <div>
                <p>Track your report</p>
            </div>
        </div>
        
        {/* 2nd Help Container */}
        <div className="resident-second-help-container">
            <h2>Report Status Guide</h2>
            <p>What each status label means</p>

            {/*Content Header*/}
            <table>
                <thead>
                    <tr>
                        <th>Status</th>
                        <th>Meaning</th>
                    </tr>
                </thead>


                <tbody>
                    <tr>
                        {/* Pending */}
                        <td>Pending</td> 
                        <td>The report is awaiting review.</td>
                    </tr>

                    <tr>
                        {/* In Progress */} 
                        <td>In Progress</td>
                        <td>Action is currently being taken.</td>
                    </tr>

                    <tr>
                        {/* Resolved */}
                        <td>Resolved</td>
                        <td>The reported issue has been resolved.</td>
                    </tr>

                    <tr>
                        {/* Rejected */}    
                        <td>Rejected</td>
                        <td>The report was not accepted.</td>
                    </tr>
                </tbody>
            </table>
        </div>

        {/*3rd Help Container*/}
        <div className="resident-third-help-container">
            <h2>Frequently Asked Questions</h2>
            <p>Find answers to common questions about our services.</p>

            {/*1st FAQ*/}
            <div>
                <p>How to file a report?</p>
            </div>

            {/*2nd FAQ*/}
            <div>
                <p>How to check report status?</p>
            </div>

            {/*3rd FAQ*/}
            <div>
                <p>How to edit my report?</p>
            </div>

            {/*4th FAQ*/}
            <div>
                <p>How to delete my report?</p>
            </div>

            {/*5th FAQ*/}
            <div>
                <p>How to change my password?</p>
            </div>

            {/*6th FAQ*/}
            <div>
                <p>How to update my profile information?</p>
            </div>

            {/*7th FAQ*/}
            <div>
                <p>What are the report status meanings?</p>
            </div>

            {/*8th FAQ*/}
            <div>
                <p>Who can access this system?</p>
            </div>
        </div>

        {/*4th Help Container*/}
        <div className="resident-fourth-help-container">

            <div>
                 <h2>Contact Support</h2>
                 <p> For problems with the system</p>             
            </div>

            <div>
                <h2>Email Support</h2>
                <p>contact@support.com</p>
            </div>

            <div>
                <h2>Phone Support</h2>
                <p>0000-000-0000</p>
            </div>

            <div>
                <h2>Support Hours</h2>
                <p>Monday - Friday: 9:00 AM - 5:00 PM</p>
            </div>

            <div>
                <h2>Visit Our Office</h2>
                <p>123 Main Street, City, State 12345</p>
            </div>

            {/*Breaker Text*/}
            <div>
                <h2>Philippine Emergency Hotlines</h2>
            </div>

            <div>
                <p>National Emergency Hotline</p>
                <p>911</p>
            </div>

            <div>
                <p>Philippine Red Cross</p>
                <p>143</p>
            </div>

            <div>
                <p>National Disaster Risk Reduction and Management Council</p>
                <p>(02)8911-1406</p>
            </div>

            <div>
                <p>Bureau of Fire Protection</p>
                <p>(02)8426-0219</p>
            </div>

            <div>
                <p>Philippine National Police</p>
                <p>117</p>
            </div>
        </div>
    </main>
);
}
