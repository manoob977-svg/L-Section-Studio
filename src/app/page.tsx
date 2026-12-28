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
    question: "1. What is canal L-section design software?",
    answer:
      "Canal L-section design software helps engineers prepare longitudinal section drawings of irrigation canals using survey levels, reduced distances, bed levels, and other engineering data.",
  },
  {
    question: "2. How can I create a canal L-section online?",
    answer:
      "Open the Canal L-Section module, enter or import your engineering data, configure the drawing settings, and prepare your longitudinal section using the available design tools.",
  },
  {
    question:
      "3. What is the difference between a canal L-section and a drain L-section?",
    answer:
      "A canal L-section represents the longitudinal profile of an irrigation canal, while a drain L-section represents the longitudinal profile of a drainage channel.",
  },
  {
    question: "4. What is RD interval calculation in civil engineering?",
    answer:
      "RD interval calculation is used to organize station distances along a canal, drain, road, or other engineering alignment.",
  },
  {
    question: "5. Can I extract engineering data from scanned PDF drawings?",
    answer:
      "The AI OCR feature helps extract supported engineering data from scanned documents and images. Extracted values should be checked before use.",
  },
  {
    question: "6. Who can use Auto L-Section Studio?",
    answer:
      "Irrigation engineers, civil engineers, surveyors, consultants, contractors, and engineering students can use the platform.",
  },
  {
    question: "7. Does Auto L-Section Studio support new and revised L-sections?",
    answer:
      "Yes. Separate modules are provided for new and revised canal and drain L-sections.",
  },
  {
    question: "8. How can I purchase an access plan?",
    answer:
      "Select your preferred plan, follow the displayed Raast ID or JazzCash payment instructions, and submit the required transaction information for verification.",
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
