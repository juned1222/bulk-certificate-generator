import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = "https://bulk-certificate-generator-six.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Bulk Certificate Generator — Free Online Certificate Maker & ZIP Exporter",
  description:
    "Generate hundreds of personalized certificates in seconds. Upload your certificate template, import names from Excel or CSV, drag to position text, and download all certificates as a single ZIP file.",
  keywords: [
    "bulk certificate generator",
    "certificate maker",
    "excel to certificate",
    "csv certificate generator",
    "online certificate generator",
    "event certificate maker",
  ],
  authors: [{ name: "Juned Shaikh" }],
  creator: "Juned Shaikh",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Bulk Certificate Generator — Free Online Certificate Maker",
    description:
      "Upload a certificate template, import participant names from Excel or CSV, customize typography, and export all certificates in a ZIP.",
    url: siteUrl,
    siteName: "Bulk Certificate Generator",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bulk Certificate Generator",
    description:
      "Generate personalized certificates in bulk from Excel or CSV and download as a ZIP.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
