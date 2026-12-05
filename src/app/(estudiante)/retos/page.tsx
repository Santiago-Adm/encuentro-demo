import { redirect } from "next/navigation";
import { RetosClient } from "@/components/RetosClient";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listRetosContextForStudent } from "@/lib/retos/queries";

export const dynamic = "force-dynamic";

function getTodayDateLima(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "12";
  const day = parts.find((p) => p.type === "day")?.value ?? "04";
  return `${year}-${month}-${day}`;
}

export default async function RetosPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  const { dict } = getServerI18n();
  const { parejasAceptadas, retos } = await listRetosContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-azul-cobalto/15 pb-4">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
          {dict.pages.retos.kicker}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
          {dict.pages.retos.title}
        </h1>
        <p className="mt-1.5 max-w-2xl font-body text-base text-neutro">
          {dict.pages.retos.subtitle}
        </p>
      </div>

      <RetosClient
        initialParejas={parejasAceptadas}
        initialRetos={retos}
        defaultDate={getTodayDateLima()}
      />
    </div>
  );
}
