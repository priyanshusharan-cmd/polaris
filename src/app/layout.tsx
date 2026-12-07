import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PolarisProvider } from "@/lib/store";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { SmoothScroll } from "@/components/smooth-scroll";
import { CursorGlow, IntroProvider, ScrollProgress } from "@/components/fx";

const display = Instrument_Serif({ variable: "--font-display-face", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const sans = Geist({ variable: "--font-sans-face", subsets: ["latin"] });
const mono = Geist_Mono({ variable: "--font-mono-face", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://polaris-sih.vercel.app"),
  title: { default: "Polaris: India's polar science, brought to the surface", template: "%s · Polaris" },
  description:
    "Outreach portal and knowledge repository for India's polar science: expedition reports, datasets, publications, photographs and films, with tools to share them.",
  openGraph: {
    title: "Polaris: India's polar science, brought to the surface",
    description: "Expedition reports, datasets, publications and media from Antarctica, the Arctic and the Himalaya.",
    images: ["/img/photo-f18527385.jpg"],
  },
};

export const viewport: Viewport = { themeColor: "#050d16" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <PolarisProvider>
          <IntroProvider>
            <SmoothScroll />
            <ScrollProgress />
            <CursorGlow />
            <Nav />
            <main id="main">{children}</main>
            <Footer />
          </IntroProvider>
        </PolarisProvider>
      </body>
    </html>
  );
}
