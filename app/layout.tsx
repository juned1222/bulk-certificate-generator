import type { Metadata } from "next";
import {
  Space_Grotesk,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  Fraunces,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["600", "700"],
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
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFDF9] text-[#1E162B] font-sans">
        {children}
      </body>
    </html>
  );
}
