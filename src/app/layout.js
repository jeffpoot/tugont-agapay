import "./globals.css";

export const metadata = {
  title: "Tugont Agapay",
  description: "Community Complaints and Disaster Reporting System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}