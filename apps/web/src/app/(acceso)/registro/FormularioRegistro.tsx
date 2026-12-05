"use client";
import { LONGITUD_MINIMA_CONTRASENA, VERSION_TERMINOS } from "@inquilinus/contracts";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import acceso from "../../../componentes/acceso.module.css";
import { Aviso } from "../../../componentes/Aviso";
import { BotonGoogle } from "../../../componentes/BotonGoogle";
import { Campo } from "../../../componentes/Campo";
import estilos from "../../../componentes/formulario.module.css";
import { clienteAuth } from "../../../lib/cliente-auth";
import { claveDeError, type ClaveError } from "../../../lib/errores";

export function FormularioRegistro({
  google,
  errorInicial,
}: {
  google: boolean;
  errorInicial: ClaveError | null;
}) {
  const t = useTranslations("Registro");
  const te = useTranslations("Errores");
  const [email, setEmail] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [nombre, setNombre] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<ClaveError | null>(errorInicial);
  const [enviadoA, setEnviadoA] = useState<string | null>(null);
  const [reenviando, setReenviando] = useState(false);
  const [reenviado, setReenviado] = useState(false);

  const corta = contrasena.length > 0 && contrasena.length < LONGITUD_MINIMA_CONTRASENA;

  const registrar = async (e: FormEvent) => {
    e.preventDefault();
    if (!acepta || corta) return;
    setEnviando(true);
    setError(null);
    const { error } = await clienteAuth.signUp.email({
      email,
      password: contrasena,
      name: nombre.trim(),
      terminosVersion: VERSION_TERMINOS,
      // Tras pulsar el enlace del email se entra y /acceso lleva al panel.
      callbackURL: "/acceso",
    });
    setEnviando(false);
    if (error) return setError(claveDeError(error.code));
    setContrasena("");
    setEnviadoA(email);
  };

  // R2: otro email de confirmación, por si el primero no llega.
  const reenviar = async () => {
    if (!enviadoA) return;
    setReenviando(true);
    await clienteAuth.sendVerificationEmail({ email: enviadoA, callbackURL: "/acceso" });
    setReenviando(false);
    setReenviado(true);
  };

  if (enviadoA) {
    return (
      <div className={acceso.enviado} role="status">
        <h2 className={acceso.tituloEnviado}>{t("enviadoTitulo")}</h2>
        <p className={acceso.textoEnviado}>
          {t.rich("revisaEmail", { email: enviadoA, negrita: (texto) => <strong>{texto}</strong> })}
        </p>
        <p className={estilos.ayuda}>{t("revisaSpam")}</p>
        {reenviado && <Aviso tipo="exito">{t("reenviado", { email: enviadoA })}</Aviso>}
        <div className={acceso.accionesEnviado}>
          {!reenviado && (
            <button type="button" className={estilos.botonSecundario} onClick={reenviar} disabled={reenviando}>
              {reenviando ? t("reenviando") : t("reenviar")}
            </button>
          )}
          <button
            type="button"
            className={estilos.botonEnlace}
            onClick={() => {
              setEnviadoA(null);
              setReenviado(false);
            }}
          >
            {t("corregir")}
          </button>
        </div>
      </div>
    );
  }

  // R4: la casilla vale para Google y para el email; con Google va antes que los dos (R4b).
  const casilla = (
    <label className={estilos.casilla}>
      <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} required />
      <span>
        {t.rich("aceptoTerminos", {
          privacidad: (texto) => (
            <Link href="/privacidad" target="_blank" className={estilos.enlace}>
              {texto}
            </Link>
          ),
          terminos: (texto) => (
            <Link href="/terminos" target="_blank" className={estilos.enlace}>
              {texto}
            </Link>
          ),
        })}
      </span>
    </label>
  );

  return (
    <>
      <form className={estilos.formulario} onSubmit={registrar} noValidate>
        {error && <Aviso tipo="error">{te(error)}</Aviso>}
        {google && (
          <>
            {casilla}
            <BotonGoogle desdeRegistro deshabilitado={!acepta} />
            {!acepta && <p className={estilos.ayuda}>{t("googleAcepta")}</p>}
            <p className={`${estilos.separador} ${acceso.separador}`}>{t("oConEmail")}</p>
          </>
        )}
        <Campo
          etiqueta={t("email")}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Campo
          etiqueta={t("contrasena")}
          type="password"
          autoComplete="new-password"
          required
          minLength={LONGITUD_MINIMA_CONTRASENA}
          ayuda={t("contrasenaAyuda", { minimo: LONGITUD_MINIMA_CONTRASENA })}
          error={corta ? te("contrasenaCorta") : null}
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
        />
        <Campo
          etiqueta={t("nombre")}
          marca={t("opcional")}
          autoComplete="name"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        {!google && casilla}
        <button type="submit" className={estilos.boton} disabled={!acepta || corta || enviando}>
          {enviando ? t("creando") : t("crear")}
        </button>
      </form>

      <p className={acceso.alPie}>
        {t("yaTienes")}{" "}
        <Link href="/acceso" className={estilos.enlace}>
          {t("entrar")}
        </Link>
      </p>
    </>
  );
}
