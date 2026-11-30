import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CareerCraft — AI Resume & Portfolio Builder",
  description: "Build a tailored resume and professional portfolio from one career profile.",
  icons: {
    icon: [
      { url: "/careercraft-icon.png", type: "image/png", sizes: "64x64" },
      { url: "/favicon.ico", type: "image/x-icon" },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <Script id="restore-careercraft-theme" strategy="beforeInteractive">
          {`try {
            if (localStorage.getItem("careerCraftTheme") === "dark") {
              document.documentElement.dataset.theme = "dark";
            }
          } catch {
            document.documentElement.dataset.theme = "light";
          }`}
        </Script>
        {children}
      </body>
    </html>
  );
}
