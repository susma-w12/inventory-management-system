import type { Metadata } from "next";
import { Inter, Lobster_Two } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
});

const brandFont = Lobster_Two({
  subsets: ["latin"],
  weight: ["700"],
  style: ["italic"],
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
    <html lang="en" className={`h-full antialiased ${brandFont.variable}`}>
      <body className={`${inter.className} min-h-full flex flex-col text-[#162B4C] bg-[#F0F1F9]`}>
        {children}
      </body>
    </html>
  );
}
