import ConnectionLost from "@/components/modals/ConnectionLost/page";
import { Inter } from "next/font/google";
import "./globals.css";

/* =========================================================
   GLOBAL FONT CONFIGURATION
   ========================================================= */

const inter = Inter({
    subsets: ["latin"],
    display: "block",
    preload: true,
    adjustFontFallback: true,
    variable: "--font-inter",
});

/* =========================================================
   APPLICATION METADATA
   ========================================================= */

export const metadata = {
    title: "Tugon't Agapay",
    description: "Community Complaint and Disaster Report System",
};

/* =========================================================
   ROOT LAYOUT
   ========================================================= */

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={inter.variable}>
            <body className={inter.className}>

                {children}

                <ConnectionLost />

            </body>
        </html>
    );
}