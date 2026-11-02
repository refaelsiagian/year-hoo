import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Year!hoo | Custom Planner & Jurnal Karakter Digital Siap Cetak",
  description: "Bikin planner tahunan, jurnal, kalender, dan stiker custom dengan karakter anime/chibi impianmu! File digital resolusi tinggi (300 DPI siap cetak), bebas dipakai di tablet atau dicetak sendiri.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {/* Background blobs for glassmorphism */}
        <div className="bg-blobs">
          <div className="blob blob-1"></div>
          <div className="blob blob-2"></div>
          <div className="blob blob-3"></div>
        </div>
        {children}
      </body>
    </html>
  );
}
