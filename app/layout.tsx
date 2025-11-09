import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Advanced AI Trading Agent - Ethereum",
  description: "AI-powered Ethereum trading agent with multi-timeframe analysis and machine learning",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-gray-950 text-white">
        {children}
      </body>
    </html>
  );
}
