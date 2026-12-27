import type { Metadata } from "next";

export const SITE_NAME = "Auto L-Section Studio";
export const SITE_TAGLINE =
  "Punjab Irrigation Canal & Drain CAD L-Section Studio, Interval Calculator & AI OCR";

export function getSiteUrl(): string {
  const envUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  return "https://auto-l-section-studio.vercel.app";
}

export interface BuildMetadataOptions {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  keywords = [],
  noIndex = false,
}: BuildMetadataOptions): Metadata {
  const siteUrl = getSiteUrl();
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${siteUrl}${normalizedPath === "/" ? "" : normalizedPath}`;

  return {
    title,
    description,
    keywords: [
      "L-Section software",
      "Canal L-Section CAD",
      "Drain L-Section drawing",
      "Punjab Irrigation L-Section",
      "RD interval calculator",
      "AutoCAD DXF L-Section export",
      "Manning velocity calculator",
      "AI OCR L-Section",
      ...keywords,
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: { index: false, follow: false },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
      images: [
        {
          url: `${siteUrl}/images/dashboard-banner.webp`,
          width: 1344,
          height: 756,
          alt: `${SITE_NAME} — ${title}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${siteUrl}/images/dashboard-banner.webp`],
    },
  };
}

export function getSoftwareApplicationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "EngineeringApplication",
    operatingSystem: "Web",
    url: siteUrl,
    image: `${siteUrl}/images/dashboard-banner.webp`,
    description:
      "Civil & Irrigation engineering console for New and Revised Canal & Drain L-Section CAD drafting, station-by-station RD interval calculations, AI Vision OCR extraction, Title Block stamps, and AutoCAD DXF, Excel (.xlsx), and Plotter PDF exports.",
    offers: [
      {
        "@type": "Offer",
        name: "1 Day Express Pass",
        price: "5000",
        priceCurrency: "PKR",
      },
      {
        "@type": "Offer",
        name: "3 Days Project Pass",
        price: "12000",
        priceCurrency: "PKR",
      },
      {
        "@type": "Offer",
        name: "5 Days Studio Pass",
        price: "20000",
        priceCurrency: "PKR",
      },
    ],
    author: getAuthorPersonJsonLd(),
  };
}

export function getOrganizationJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: siteUrl,
    logo: `${siteUrl}/ia-logo.png`,
    sameAs: [
      "https://www.youtube.com/@irfansbe",
      "https://www.facebook.com/irfanch550/",
      "https://www.instagram.com/irfanch624/",
      "https://www.linkedin.com/in/irfan-aslam-185068249",
      "https://www.pinterest.com/iffy624/_created/",
    ],
  };
}

export function getAuthorPersonJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Irfan Aslam",
    jobTitle: "Irrigation & Civil L-Section Engineering Specialist",
    description:
      "Creator of Auto L-Section Studio for Punjab Irrigation & Drainage longitudinal section drafting, hydraulic design calculations, and CAD automation.",
    url: "https://www.linkedin.com/in/irfan-aslam-185068249",
    sameAs: [
      "https://www.youtube.com/@irfansbe",
      "https://www.facebook.com/irfanch550/",
      "https://www.instagram.com/irfanch624/",
      "https://www.linkedin.com/in/irfan-aslam-185068249",
    ],
  };
}

export function getBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path === "/" ? "" : item.path}`,
    })),
  };
}

export function getFaqJsonLd(
  faqs: Array<{ question: string; answer: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}
