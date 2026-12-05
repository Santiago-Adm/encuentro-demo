import Link from "next/link";
import { FourPointStar } from "@/components/FourPointStar";
import { APP_ROUTES } from "@/lib/routes";

export default function InvestigadorLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col bg-crema text-azul-noche">
      <header className="bg-azul-noche text-crema border-b border-amarillo/30">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href={APP_ROUTES["SCR-01"].path}
            className="inline-flex items-center gap-2 font-heading text-sm font-bold text-crema"
          >
            <FourPointStar size={18} className="text-amarillo" />
            <span>Encuentros · Panel del Investigador</span>
          </Link>
          <span className="rounded-full bg-azul-cobalto px-3 py-1 font-heading text-xs font-semibold text-amarillo">
            Rol exclusivo: investigador (RLS en Fase 0/2)
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
