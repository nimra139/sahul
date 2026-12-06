import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sahulat | Everyday services",
  description: "Book trusted home, health, bills and education services across Karachi.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
