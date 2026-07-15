import type { Metadata } from "next";
import localFont from "next/font/local";
import { SmoothScroll } from "@/components/smooth-scroll";
import { TransitionProvider } from "@/components/transition-provider";
import { CustomCursor } from "@/components/custom-cursor";
import { ThemeScript } from "@/components/theme-script";
import "./globals.css";

const satoshi = localFont({
  src: [
    {
      path: "../public/fonts/Satoshi-Variable.woff2",
      weight: "300 900",
      style: "normal",
    },
    {
      path: "../public/fonts/Satoshi-VariableItalic.woff2",
      weight: "300 900",
      style: "italic",
    },
  ],
  variable: "--font-satoshi",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Omar Yassin",
  description:
    "Software engineer and builder. I take products from first commit to shipped.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: ThemeScript stamps data-theme on <html>
    // before hydration, which React would otherwise flag as a mismatch.
    <html
      lang="en"
      className={`${satoshi.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="bg-background text-foreground">
        <SmoothScroll>
          <TransitionProvider>{children}</TransitionProvider>
        </SmoothScroll>
        <CustomCursor />
      </body>
    </html>
  );
}
