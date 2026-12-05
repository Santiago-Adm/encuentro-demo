import { redirect } from "next/navigation";
import { BitacoraClient } from "@/components/BitacoraClient";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listBitacoraContextForStudent } from "@/lib/bitacora/queries";

export const dynamic = "force-dynamic";

export default async function BitacoraPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  const { dict } = getServerI18n();
  const { retosCompletados, registros } = await listBitacoraContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-azul-cobalto/15 pb-4">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
          {dict.pages.bitacora.kicker}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
          {dict.pages.bitacora.title}
        </h1>
        <p className="mt-1.5 max-w-2xl font-body text-base text-neutro">
          {dict.pages.bitacora.subtitle}
        </p>
      </div>

      <BitacoraClient
        initialRetos={retosCompletados}
        initialRegistros={registros}
      />
    </div>
  );
}
