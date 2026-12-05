"use client";
import { COOKIE_IDIOMA, IDIOMAS, type Idioma } from "@inquilinus/contracts/idiomas";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { COOKIE_TEMA, TEMAS, type Tema } from "../../../lib/preferencias";
import { guardarPreferencia } from "../../../lib/preferencias";
import propias from "./ajustes.module.css";

/** Idioma y tema de la app, guardados en cookies técnicas. Una tarjeta, una fila por ajuste. */
export function Preferencias({ idioma, tema }: { idioma: Idioma; tema: Tema }) {
  const t = useTranslations("Ajustes");
  const router = useRouter();

  const cambiar = (cookie: string, valor: string) => {
    guardarPreferencia(cookie, valor);
    router.refresh();
  };

  return (
    <div className={propias.tarjeta}>
      <div className={propias.filaAjuste}>
        <span id="ajuste-idioma" className={propias.nombreAjuste}>
          {t("idioma")}
        </span>
        <div role="radiogroup" aria-labelledby="ajuste-idioma" className={propias.segmentos}>
          {IDIOMAS.map((i) => (
            <label key={i} className={propias.segmento}>
              <input type="radio" name="idioma" value={i} checked={idioma === i} onChange={() => cambiar(COOKIE_IDIOMA, i)} />
              {t(`idiomas.${i}`)}
            </label>
          ))}
        </div>
      </div>
      <div className={propias.filaAjuste}>
        <span id="ajuste-tema" className={propias.nombreAjuste}>
          {t("tema")}
        </span>
        <div role="radiogroup" aria-labelledby="ajuste-tema" className={propias.segmentos}>
          {TEMAS.map((opcion) => (
            <label key={opcion} className={propias.segmento}>
              <input
                type="radio"
                name="tema"
                value={opcion}
                checked={tema === opcion}
                onChange={() => cambiar(COOKIE_TEMA, opcion)}
              />
              {t(`temas.${opcion}`)}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
