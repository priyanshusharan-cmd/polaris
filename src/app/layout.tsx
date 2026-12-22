import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin } from "next/font/google";
import "./globals.css";
import { BASE } from "@/lib/base";
import { PolarisProvider } from "@/lib/store";
import { Footer } from "@/components/footer";
import { Nav } from "@/components/nav";
import { SmoothScroll } from "@/components/smooth-scroll";
import { TransitionProvider } from "@/components/transition";
import { World } from "@/components/world";

const latin = Anek_Latin({ variable: "--font-latin", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const deva = Anek_Devanagari({ variable: "--font-deva", subsets: ["devanagari"], axes: ["wdth"], display: "swap", preload: false });

const title = "Polaris: India's polar science, from the aurora to the sea floor";
const description =
  "One open archive for India's polar science. Reports, datasets, papers, photographs and films from Antarctica, the Arctic, the Himalaya and the Southern Ocean, each at the height it was collected.";

export const metadata: Metadata = {
  metadataBase: new URL("https://priyanshusharan-cmd.github.io"),
  title: { default: title, template: "%s · Polaris" },
  description,
  alternates: { types: { "application/rss+xml": `${BASE}/feed.xml`, "application/feed+json": `${BASE}/feed.json` } },
  authors: [{ name: "Priyanshu Sharan", url: "https://github.com/priyanshusharan-cmd" }],
  openGraph: { title, description, type: "website", images: [{ url: `${BASE}/social.jpg`, width: 1280, height: 640 }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#0d2f85" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-nav-ink="light" className={`${latin.variable} ${deva.variable}`} suppressHydrationWarning>
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <PolarisProvider>
          <TransitionProvider>
            <World />
            <SmoothScroll />
            <Nav />
            <main id="main">{children}</main>
            <Footer />
          </TransitionProvider>
        </PolarisProvider>
      </body>
    </html>
  );
}
