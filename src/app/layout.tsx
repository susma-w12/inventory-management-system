import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-brand",
});

export const metadata: Metadata = {
  title: "INSTOCK - Multi-Node Inventory & Stock Visibility System",
  description: "Multi-Node FMCG Inventory & Stock Visibility System (Nepal)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${outfit.variable} h-full antialiased`}>
      <body className={`${inter.className} min-h-full flex flex-col text-[#162B4C] bg-[#F0F1F9]`}>
        {children}
      </body>
    </html>
  );
}
