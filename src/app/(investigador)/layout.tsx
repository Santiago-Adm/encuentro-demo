import Link from "next/link";
import { redirect } from "next/navigation";
import { FourPointStar } from "@/components/FourPointStar";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LogoutButton } from "@/components/LogoutButton";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { APP_ROUTES } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function InvestigadorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  if (session.usuario.rol !== "investigador") {
    redirect(`${APP_ROUTES["SCR-03"].path}?aviso=solo_investigador`);
  }

  const { dict } = getServerI18n();

  return (
    <div className="min-h-screen flex flex-col bg-crema text-azul-noche">
      <header className="sticky top-0 z-30 border-b border-amarillo/30 bg-azul-noche text-crema shadow-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href={APP_ROUTES["SCR-01"].path}
            className="inline-flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-azul-cobalto/60 ring-1 ring-amarillo/50">
              <FourPointStar size={16} className="text-amarillo" />
            </span>
            <div className="leading-tight">
              <p className="font-heading text-sm font-bold text-crema">
                {dict.brand.researcherSpace}
              </p>
              <p className="font-body text-[11px] text-celeste">
                {dict.brand.researcherSubtitle}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <span className="rounded-full bg-azul-cobalto px-3 py-1 font-heading text-xs font-semibold text-amarillo">
              {session.usuario.codigo_participante}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-9">
        {children}
      </main>
    </div>
  );
}
