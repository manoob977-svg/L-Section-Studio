import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { getSiteUrl, SITE_NAME } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_NAME} — Punjab Canal & Drain L-Section CAD & Interval Calculator`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Punjab Irrigation & Drainage L-Section CAD Drawing Studio, Station-by-Station RD Interval Calculator, AI Vision OCR Extractor, Title Block Stamps, and AutoCAD DXF / Excel / Plotter PDF Export.",
  applicationName: SITE_NAME,
  authors: [{ name: "Irfan Aslam", url: "https://www.linkedin.com/in/irfan-aslam-185068249" }],
  creator: "Irfan Aslam",
  publisher: SITE_NAME,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: siteUrl,
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
    : undefined,
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Canal & Drain Engineering Suite`,
    description:
      "Draft New & Revised Canal and Drain L-Sections, calculate RD intervals with AI OCR, and export AutoCAD DXF, 2-Sheet Excel, and Plotter PDFs.",
    url: siteUrl,
    images: [
      {
        url: `${siteUrl}/images/dashboard-banner.webp`,
        width: 1344,
        height: 756,
        alt: "Auto L-Section Studio Engineering Console",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Canal & Drain Engineering Suite`,
    description:
      "Punjab Irrigation Canal & Drain CAD L-Section Studio, RD Interval Calculator & AI OCR.",
    images: [`${siteUrl}/images/dashboard-banner.webp`],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{localStorage.removeItem('lsec-theme');document.documentElement.classList.remove('dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen font-sans antialiased"
      >
        {children}
        <WhatsAppFloat />
      </body>
    </html>
  );
}
