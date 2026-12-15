import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: "مدیریت هوشمند انبار | Smart Warehouse",
  description: "سامانه مدیریت و نظارت بر عملیات انبار",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          href="https://cdn.jsdelivr.net/npm/vazirmatn@33.003/Vazirmatn-font-face.css"
          rel="stylesheet"
        />
        <Script id="warehouse-theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: "(function(){try{var t=localStorage.getItem('warehouse-theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}}catch(e){}})();" }} />
      </head>
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
