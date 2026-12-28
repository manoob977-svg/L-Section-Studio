import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardConsoleView } from "@/components/DashboardConsoleView";
import { EngineeringShell } from "@/components/EngineeringShell";
import {
  buildPageMetadata,
  getAuthorPersonJsonLd,
  getBreadcrumbJsonLd,
  getFaqJsonLd,
  getOrganizationJsonLd,
  getSoftwareApplicationJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title:
    "Online Canal & Drain L-Section Design Software — Auto L-Section Studio",
  description:
    "Online engineering platform for canal and drain design. Create new or revised longitudinal sections, calculate RD intervals, extract scanned survey data with AI OCR, configure stamps, and export AutoCAD DXF, Excel & Plotter PDFs.",
  path: "/",
  keywords: [
    "Online Canal & Drain L-Section Design Software",
    "Canal and Drain L-Section software",
    "L-Section CAD software Pakistan",
    "Canal longitudinal section drawing",
    "Drain L-Section software",
    "RD interval calculator",
    "AI OCR engineering drawing",
  ],
});

const HOMEPAGE_FAQS = [
  {
    question:
      "What does Auto L-Section Studio calculate and export for Canals & Drains?",
    answer:
      "Auto L-Section Studio generates contract-grade New and Revised longitudinal sections for Main Canals, Branch Canals, Distributaries, and Surface Drains with Bed Level, Full Supply Level (FSL), Bank Level, Manning's Velocity, Lacey's 'f', NSL terrain profiles, multi-layer AutoCAD .DXF export, 2-sheet formatted Excel (.XLSX), and A3/Plotter PDF drawings.",
  },
  {
    question:
      "How does the RD Interval Calculator handle odd reach boundaries?",
    answer:
      "The Interval Calculator supports 100, 250, 500, and 1000 ft (or custom) RD intervals, preserves odd reach boundaries (such as RD 11+400 or 13+884) in red-bold milestones, snaps subsequent stations to clean interval multiples, and pushes calculated stations directly to the Canal or Drain CAD Drawing Studio.",
  },
  {
    question:
      "Can I extract L-Section tables from scanned PDFs or photos using AI OCR?",
    answer:
      "Yes. Upload a PDF, JPEG, PNG, or WEBP design table in the Interval Calculator to extract reaches automatically with confidence scoring, review any low-confidence cells highlighted in amber, and export immediately to Excel, PDF, or CAD.",
  },
  {
    question: "How can engineers activate paid access packages in PKR?",
    answer:
      "Sign in with Gmail or Email, select a 1 Day (Rs. 5,000), 3 Days (Rs. 12,000), or 5 Days (Rs. 20,000) package on the Pricing page, pay via Raast ID or JazzCash, and submit your Transaction ID (TID) for fast admin verification.",
  },
];

export default function HomePage() {
  const schemas = [
    getSoftwareApplicationJsonLd(),
    getOrganizationJsonLd(),
    getAuthorPersonJsonLd(),
    getFaqJsonLd(HOMEPAGE_FAQS),
    getBreadcrumbJsonLd([{ name: "Home", path: "/" }]),
  ];

  return (
    <>
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      <Suspense
        fallback={
          <div className="p-8 text-sm">Loading Auto L-Section Studio...</div>
        }
      >
        <EngineeringShell allowPublicView>
          <DashboardConsoleView showExtendedSections />
        </EngineeringShell>
      </Suspense>
    </>
  );
}
