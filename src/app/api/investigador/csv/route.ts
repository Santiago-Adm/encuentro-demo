import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  buildInvestigadorDashboardData,
  serializeParticipantesToCsv,
} from "@/lib/investigador/analytics";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión expiró. Vuelve a iniciar sesión." },
      { status: 401 }
    );
  }

  // RNF03 / RNT-05: exportación exclusiva del rol investigador
  if (session.usuario.rol !== "investigador") {
    return NextResponse.json(
      { error: "Acceso denegado: exportación exclusiva del rol investigador." },
      { status: 403 }
    );
  }

  const data = await buildInvestigadorDashboardData(session.accessToken);
  const csv = serializeParticipantesToCsv(data.participantes);
  const today = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="encuentros-demo-anonimizado-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
