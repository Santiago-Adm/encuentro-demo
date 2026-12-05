import Link from "next/link";
import { redirect } from "next/navigation";
import { FourPointStar } from "@/components/FourPointStar";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LogoutButton } from "@/components/LogoutButton";
import { StudentNav } from "@/components/StudentNav";
import { getServerI18n } from "@/i18n/server";
import { getCurrentSession } from "@/lib/auth/session";
import { APP_ROUTES } from "@/lib/routes";

export const dynamic = "force-dynamic";

export default async function EstudianteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/?aviso=sesion_requerida");
  }

  if (session.usuario.rol !== "estudiante") {
    redirect(APP_ROUTES["SCR-08"].path);
  }

  const { dict } = getServerI18n();

  return (
    <div className="min-h-screen flex flex-col bg-crema text-azul-noche">
      <header className="sticky top-0 z-30 border-b border-celeste/20 bg-azul-noche text-crema shadow-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            href={APP_ROUTES["SCR-01"].path}
            className="inline-flex items-center gap-2.5"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-azul-cobalto ring-1 ring-amarillo/60">
              <FourPointStar size={16} className="text-amarillo" />
            </span>
            <div className="leading-tight">
              <p className="font-heading text-sm font-bold text-crema sm:text-base">
                {dict.brand.name}
              </p>
              <p className="font-body text-[11px] text-celeste">
                {dict.brand.studentSpace}
              </p>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <span
              title="Tu código anónimo de participante"
              className="inline-flex items-center gap-1.5 rounded-full bg-azul-cobalto px-3 py-1 font-heading text-xs font-bold text-crema ring-1 ring-celeste/40"
            >
              <FourPointStar size={11} className="text-amarillo" />
              {session.usuario.codigo_participante}
            </span>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-7 sm:px-6 sm:pb-28 sm:pt-9">
        {children}
      </main>

      <StudentNav />
    </div>
  );
}
