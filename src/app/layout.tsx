import { ThemeProvider } from "@/components/theme-provider";
import { VisitBeacon } from "@/components/visit-beacon";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DATA, ALL_PROJECTS_DETAILS } from "@/data/resume";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(DATA.url),
  title: {
    default: `${DATA.name} | Applied Scientist & 3D Spatial AI Researcher`,
    template: `%s | ${DATA.name}`,
  },
  description: DATA.description,
  openGraph: {
    title: `${DATA.name} | Portfolio & 3D Spatial AI Research`,
    description: DATA.description,
    url: DATA.url,
    siteName: `${DATA.name}`,
    locale: "en_US",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  twitter: {
    title: `${DATA.name}`,
    card: "summary_large_image",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: DATA.name,
    url: DATA.url,
    jobTitle: "Research Engineer 2 & AI Researcher",
    description: DATA.description,
    knowsAbout: [
      "3D Spatial AI",
      "Point Clouds",
      "Brain MRI Tractography",
      "Transformers",
      "Reinforcement Learning",
      "Vector AI & Blueprint Layout OCR",
    ],
    worksFor: {
      "@type": "Organization",
      name: "Attentive.AI",
      url: "https://attentive.ai/",
    },
    alumniOf: [
      {
        "@type": "EducationalOrganization",
        name: "Indian Institute of Technology Mandi",
        url: "https://www.iitmandi.ac.in/",
      },
      {
        "@type": "EducationalOrganization",
        name: "Shiv Nadar University",
        url: "https://snu.edu.in/",
      },
    ],
    sameAs: [
      DATA.contact.social.GitHub.url,
      DATA.contact.social.LinkedIn.url,
      DATA.contact.social.Scholar.url,
      DATA.contact.social.X.url,
    ],
    publication: ALL_PROJECTS_DETAILS.filter((p) => p.category === "Paper").map((paper) => ({
      "@type": "ScholarlyArticle",
      headline: paper.title,
      name: paper.subtitle,
      url: `${DATA.url}/projects/${paper.slug}`,
      sameAs: paper.arxivUrl || paper.paperUrl || paper.githubUrl,
    })),
  };

  return (
    <html lang="en" suppressHydrationWarning className={cn(display.variable, body.variable)}>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased relative overflow-x-hidden"
        )}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <VisitBeacon />
        <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light" enableSystem={false}>
          <TooltipProvider delayDuration={0}>
            {children}
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
