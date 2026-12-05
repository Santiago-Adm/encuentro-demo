import { redirect } from "next/navigation";
import { EmparejamientosClient } from "@/components/EmparejamientosClient";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listEnrichedEmparejamientos } from "@/lib/matching/queries";

export const dynamic = "force-dynamic";

interface EmparejamientosPageProps {
  searchParams?: {
    aviso?: string;
  };
}

export default async function EmparejamientosPage({
  searchParams,
}: EmparejamientosPageProps) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  const { dict } = getServerI18n();
  const accesoRestringido = searchParams?.aviso === "solo_investigador";
  const initialPairs = await listEnrichedEmparejamientos(
    session.usuario.id,
    session.accessToken
  );

  return (
    <div className="space-y-6">
      {accesoRestringido && (
        <div
          role="alert"
          className="rounded-xl border border-advertencia/40 bg-amber-50 px-4 py-3 font-body text-sm text-azul-noche"
        >
          El panel de supervisión es exclusivo para el rol{" "}
          <strong className="font-heading">investigador</strong> (RNF03). Te
          redirigimos a tu espacio de estudiante.
        </div>
      )}

      <div className="border-b border-azul-cobalto/15 pb-4">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
          {dict.pages.emparejamientos.kicker}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
          {dict.pages.emparejamientos.title}
        </h1>
        <p className="mt-1.5 max-w-2xl font-body text-base text-neutro">
          {dict.pages.emparejamientos.subtitle}
        </p>
      </div>

      <EmparejamientosClient
        hasPerfil={session.hasPerfil}
        initialPairs={initialPairs}
      />
    </div>
  );
}
