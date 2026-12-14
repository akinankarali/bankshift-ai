import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BankShift AI | Meridian Bank",
  description:
    "European Banking Transformation & Governance Lab. Build the future. Control the risk. Prove the value.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
