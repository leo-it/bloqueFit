import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { LoadingOverlay } from "@/components/loading-overlay";
import { SessionProvider } from "@/components/session-provider";
import "./globals.css";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "BloqueFit",
  description: "Rutinas, feedback y progreso para coaches y alumnos.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${sans.variable} font-sans antialiased`}>
        <SessionProvider>
          {children}
          <LoadingOverlay />
        </SessionProvider>
      </body>
    </html>
  );
}
