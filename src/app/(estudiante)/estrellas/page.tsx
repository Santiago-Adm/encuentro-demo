import { redirect } from "next/navigation";
import { FourPointStar } from "@/components/FourPointStar";
import { SelsaFormClient } from "@/components/SelsaFormClient";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { TABLA_ESTRELLAS } from "@/lib/estrellas/server";
import { computeSelsaSubscales } from "@/lib/selsa/scoring";
import { supabaseUserRest } from "@/lib/supabase/server";
import type {
  AccionEstrella,
  EstrellaRow,
  RespuestaCuestionarioRow,
  VentanaMedicionRow,
} from "@/types/database";

export const dynamic = "force-dynamic";

const ETIQUETAS_ACCION: Record<AccionEstrella, string> = {
  aceptar_emparejamiento: "Aceptar un emparejamiento",
  completar_reto: "Completar un reto de 90 min",
  publicar_registro: "Publicar registro del proceso",
  hacer_pregunta: "Hacer una pregunta del cómo",
  responder_pregunta: "Responder una pregunta propia",
};

const ORDEN_ACCIONES: AccionEstrella[] = [
  "aceptar_emparejamiento",
  "completar_reto",
  "publicar_registro",
  "hacer_pregunta",
  "responder_pregunta",
];

export default async function EstrellasPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  const { dict } = getServerI18n();
  const [{ data: estrellaRows }, { data: ventanaRows }, { data: respRows }] =
    await Promise.all([
      supabaseUserRest<EstrellaRow[]>(
        `estrellas?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&order=creado_en.desc`,
        session.accessToken
      ),
      supabaseUserRest<VentanaMedicionRow[]>(
        "ventanas_medicion?order=momento.asc",
        session.accessToken
      ),
      supabaseUserRest<RespuestaCuestionarioRow[]>(
        `respuestas_cuestionario?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&order=numero_item.asc`,
        session.accessToken
      ),
    ]);

  const estrellas = estrellaRows ?? [];
  const ventanas = ventanaRows ?? [];
  const respuestas = respRows ?? [];

  const totalEstrellas = estrellas.reduce((acc, item) => acc + item.cantidad, 0);

  const resumenPorAccion = ORDEN_ACCIONES.map((accion) => {
    const eventos = estrellas.filter((e) => e.accion === accion);
    return {
      accion,
      etiqueta: dict.estrellas.actions[accion] || ETIQUETAS_ACCION[accion],
      valorUnitario: TABLA_ESTRELLAS[accion],
      veces: eventos.length,
      subtotal: eventos.reduce((sum, e) => sum + e.cantidad, 0),
    };
  });

  const preScores = computeSelsaSubscales(
    respuestas.filter((r) => r.momento === "pre")
  );
  const postScores = computeSelsaSubscales(
    respuestas.filter((r) => r.momento === "post")
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-azul-cobalto/15 pb-4">
        <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
          {dict.pages.estrellas.kicker}
        </p>
        <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
          {dict.pages.estrellas.title}
        </h1>
        <p className="mt-1.5 max-w-2xl font-body text-base text-neutro">
          {dict.pages.estrellas.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl bg-azul-noche p-6 text-crema shadow-md lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-celeste">
              {dict.estrellas.accumulated}
            </span>
            <FourPointStar size={28} className="text-amarillo" />
          </div>

          <p className="mt-4 font-heading text-5xl font-bold text-amarillo">
            {totalEstrellas}
          </p>

          <div className="mt-6 border-t border-celeste/20 pt-4">
            <p className="font-heading text-xs font-semibold uppercase tracking-wider text-celeste">
              {dict.estrellas.howTitle}
            </p>
            <p className="mt-1 font-body text-xs text-crema/85">
              {dict.estrellas.howDesc}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:p-6 lg:col-span-7">
          <h2 className="font-heading text-lg font-bold text-azul-noche">
            {dict.estrellas.breakdownTitle}
          </h2>

          <ul className="mt-4 divide-y divide-azul-cobalto/10">
            {resumenPorAccion.map((row) => (
              <li
                key={row.accion}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-azul-noche">
                    {row.etiqueta}
                  </p>
                  <p className="font-body text-xs text-neutro">
                    +{row.valorUnitario}{" "}
                    {row.valorUnitario === 1 ? "estrella" : "estrellas"} por
                    evento · {row.veces}{" "}
                    {row.veces === 1 ? "vez" : "veces"}
                  </p>
                </div>

                <span className="inline-flex items-center gap-1 rounded-full bg-crema px-3 py-1 font-heading text-sm font-bold text-azul-noche ring-1 ring-amarillo/60">
                  <FourPointStar size={13} className="text-amarillo" />
                  {row.subtotal}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <SelsaFormClient
        ventanas={ventanas}
        initialScores={{ pre: preScores, post: postScores }}
      />
    </div>
  );
}
