import { redirect } from "next/navigation";
import { CuentaClient } from "@/components/CuentaClient";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function CuentaPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  const { dict } = getServerI18n();
  const fechaLabel = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(session.usuario.fecha_consentimiento));

  return (
    <div className="space-y-6">
      <div className="border-b border-azul-cobalto/15 pb-4">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
          {dict.pages.cuenta.kicker}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
          {dict.pages.cuenta.title}
        </h1>
        <p className="mt-1.5 max-w-2xl font-body text-base text-neutro">
          {dict.pages.cuenta.subtitle}
        </p>
      </div>

      <CuentaClient
        codigoParticipante={session.usuario.codigo_participante}
        versionConsentimiento={session.usuario.version_consentimiento}
        fechaConsentimientoLabel={fechaLabel}
      />
    </div>
  );
}
