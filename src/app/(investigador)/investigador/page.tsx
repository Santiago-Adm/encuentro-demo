import { redirect } from "next/navigation";
import { InvestigadorDashboardClient } from "@/components/InvestigadorDashboardClient";
import { getCurrentSession } from "@/lib/auth/session";
import { buildInvestigadorDashboardData } from "@/lib/investigador/analytics";
import { APP_ROUTES } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function InvestigadorPage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  if (session.usuario.rol !== "investigador") {
    redirect(`${APP_ROUTES["SCR-03"].path}?aviso=solo_investigador`);
  }

  const dashboardData = await buildInvestigadorDashboardData(
    session.accessToken
  );

  return <InvestigadorDashboardClient initialData={dashboardData} />;
}
