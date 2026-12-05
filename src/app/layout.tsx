import type { Metadata } from "next";
import { I18nProvider } from "@/components/I18nProvider";
import { getCurrentLocale } from "@/i18n/server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Encuentros entre estudiantes — Demo Web Tesis EPIS-UNSCH",
  description:
    "Plataforma web para facilitar encuentros presenciales de 90 minutos entre estudiantes universitarios, compartir cómo lo hicieron y ganar estrellas al conectar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = getCurrentLocale();

  return (
    <html lang={locale}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Lora:wght@400;500;600&family=Montserrat:wght@600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-crema text-azul-noche antialiased">
        <I18nProvider initialLocale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
