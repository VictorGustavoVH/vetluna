import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VetLuna · Resumen",
  description:
    "Organiza los expedientes, cuidados y tratamientos de tus mascotas.",
  icons: {
    icon: "/vetluna-assets/icon-192.png",
    apple: "/vetluna-assets/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
