import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { COOKIE_TEMA, esTema } from "../lib/preferencias";
import "./globals.css";

// next/font descarga la fuente al compilar y la sirve desde la propia app.
// Variable: pesos 400, 600 y 800 y tamaño óptico (docs/estilo.md, «Tipografía»).
const fuente = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--fuente",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Metadatos");
  return { title: t("titulo"), description: t("descripcion") };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const idioma = await getLocale();
  // Tema fijado en los ajustes; "sistema" (o nada) sigue al dispositivo.
  const tema = (await cookies()).get(COOKIE_TEMA)?.value;
  const dataTema = esTema(tema) && tema !== "sistema" ? tema : undefined;
  return (
    <html lang={idioma} className={fuente.variable} data-tema={dataTema}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
