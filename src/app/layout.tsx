import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import { BrandTheme } from "@/components/brand-theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Messi Printing Press · EMS",
  description:
    "Premium task and employee management for Messi Printing Press — multi-branch operations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <BrandTheme />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
