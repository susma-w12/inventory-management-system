import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Himalayan FMCG - Multi-Node Inventory & Stock Visibility System",
  description: "Multi-Node FMCG Inventory & Stock Visibility System (Nepal)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className={`${inter.className} min-h-full flex flex-col text-[#162B4C] bg-[#F0F1F9]`}>
        {children}
      </body>
    </html>
  );
}
