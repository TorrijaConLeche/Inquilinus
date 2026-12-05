"use client";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Aviso } from "../../../componentes/Aviso";
import { Campo } from "../../../componentes/Campo";
import formulario from "../../../componentes/formulario.module.css";
import estilos from "../privado.module.css";
import propias from "./ajustes.module.css";

/** Exportar todos los datos y borrar la cuenta (spec 008, R14). */
export function TusDatos({ email }: { email: string }) {
  const t = useTranslations("Ajustes.datos");
  const te = useTranslations("Errores");
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [escrito, setEscrito] = useState("");
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<"emailNoCoincide" | "generico" | null>(null);

  const coincide = escrito.trim().toLowerCase() === email.trim().toLowerCase();

  const borrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!coincide) return;
    setBorrando(true);
    setError(null);
    const respuesta = await fetch("/api/cuenta/borrar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: escrito }),
    }).catch(() => null);
    setBorrando(false);
    if (respuesta?.status === 204) {
      router.replace("/?cuenta=borrada");
      router.refresh();
      return;
    }
    setError(respuesta?.status === 400 ? "emailNoCoincide" : "generico");
  };

  return (
    <>
      <div className={propias.tarjeta}>
        <div className={propias.bloque}>
          <h3 className={propias.tituloBloque}>{t("exportarTitulo")}</h3>
          <p className={estilos.suave}>{t("explicacionExportar")}</p>
          <div>
            <a href="/api/cuenta/exportacion" download className={formulario.botonSecundario}>
              {t("descargar")}
            </a>
          </div>
        </div>
      </div>

      {/* Spec 008, R10b: borrar la cuenta, aparte y marcado como peligroso. */}
      <div className={`${propias.tarjeta} ${propias.peligro}`}>
        <div className={propias.bloque}>
          <h3 className={propias.tituloBloque}>{t("borrarTitulo")}</h3>
          <p className={estilos.suave}>{t("explicacionBorrar")}</p>
          {!confirmando ? (
            <div>
              <button type="button" className={formulario.botonPeligro} onClick={() => setConfirmando(true)}>
                {t("borrar")}
              </button>
            </div>
          ) : (
            <form className={formulario.formulario} onSubmit={borrar} noValidate>
              <Aviso tipo="error">{t("aviso")}</Aviso>
              {error && <Aviso tipo="error">{te(error)}</Aviso>}
              <Campo
                etiqueta={t("confirmarEmail", { email })}
                type="email"
                autoComplete="off"
                autoFocus
                value={escrito}
                onChange={(e) => setEscrito(e.target.value)}
              />
              <div className={propias.acciones}>
                <button
                  type="button"
                  className={formulario.botonSecundario}
                  onClick={() => {
                    setConfirmando(false);
                    setEscrito("");
                    setError(null);
                  }}
                >
                  {t("cancelar")}
                </button>
                <button type="submit" className={formulario.botonPeligro} disabled={!coincide || borrando}>
                  {borrando ? t("borrando") : t("confirmar")}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
