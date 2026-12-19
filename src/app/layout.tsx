import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import Shell from "@/components/Shell";
import BottomNav from "@/components/BottomNav";
import NavProgress from "@/components/NavProgress";
import PwaRegister from "@/components/PwaRegister";
import { BRAND } from "@/config/brand";
import ThemeColorSync from "@/components/ThemeColorSync";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-poppins" });
export const metadata: Metadata = {
  title: BRAND.name, description: BRAND.tagline, applicationName: BRAND.name,
  appleWebApp: { capable: true, title: BRAND.name, statusBarStyle: "default" },
  icons: { icon: "/icons/icon-512.png", apple: "/icons/icon-512.png" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // themeColor: [
  //   { media: "(prefers-color-scheme: light)", color: "#f8f4ec" },
  //   { media: "(prefers-color-scheme: dark)", color: "#0d0d10" },
  // ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${poppins.variable} ${poppins.className} dark`}>
      <body>
        <div className="h-dvh w-full flex p-4 bg-bg [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] shadow-2xl justify-center items-center font-bold text-base text-center">
          The version 2 of volleyball app Is dropping Tonight at 10:30 PM, we will keep you updated
        </div>
        {/* <ThemeColorSync />
        <NavProgress />
        <Shell>{children}</Shell>
        <BottomNav />
        <PwaRegister /> */}
      </body>
    </html>
  );
}
