import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Turfzy | Discover & Book Sports Turfs",
  description: "Book football, cricket and multi-sport turfs instantly with Turfzy.",
  icons: {
    icon: "/turfzy-app-log.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#174E36",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`h-full ${plusJakarta.variable} ${inter.variable}`}>
      <body className="min-h-full font-sans bg-[#F7F8F6] text-[#1C1C1C] antialiased selection:bg-[#EAF7E3] selection:text-[#174E36]">
        {children}
      </body>
    </html>
  );
}

