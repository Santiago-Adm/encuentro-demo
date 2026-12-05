import Link from "next/link";
import { FourPointStar } from "@/components/FourPointStar";
import { APP_ROUTES, STUDENT_NAV_ROUTES } from "@/lib/routes";

export default function EstudianteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-crema text-azul-noche">
      <header className="bg-azul-noche text-crema border-b border-celeste/20">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <Link
              href={APP_ROUTES["SCR-01"].path}
              className="inline-flex items-center gap-2 font-heading text-sm font-bold text-crema"
            >
              <FourPointStar size={18} className="text-amarillo" />
              <span>Encuentros · Estudiante</span>
            </Link>
            <span className="rounded-full bg-azul-cobalto px-3 py-1 font-heading text-xs font-semibold text-celeste">
              Ruta protegida (autenticación en Fase 1)
            </span>
          </div>

          <nav
            aria-label="Navegación del estudiante"
            className="flex flex-wrap gap-2"
          >
            {STUDENT_NAV_ROUTES.map((route) => (
              <Link
                key={route.id}
                href={route.path}
                className="rounded-md border border-celeste/30 px-3 py-1.5 font-heading text-xs font-semibold text-crema transition hover:border-amarillo hover:text-amarillo"
              >
                {route.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
