import { redirect } from "next/navigation";
import { PerfilForm } from "@/components/PerfilForm";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { PerfilRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  const { dict } = getServerI18n();
  const { data } = await supabaseUserRest<PerfilRow[]>(
    `perfiles?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&select=*&limit=1`,
    session.accessToken
  );

  const perfil = data?.[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="border-b border-azul-cobalto/15 pb-4">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
          {dict.pages.perfil.kicker}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
          {dict.pages.perfil.title}
        </h1>
        <p className="mt-1.5 max-w-2xl font-body text-base text-neutro">
          {dict.pages.perfil.subtitle}
        </p>
      </div>

      <PerfilForm
        initialPerfil={perfil}
        codigoParticipante={session.usuario.codigo_participante}
      />
    </div>
  );
}
