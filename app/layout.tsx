import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });

export const metadata: Metadata = {
  title: "Calorcio · Cotizador de calefacción",
  description: "Subí el plano, calculá materiales y generá la cotización en minutos.",
  appleWebApp: { capable: true, title: "Calorcio", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f2",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${inter.variable} ${bricolage.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
