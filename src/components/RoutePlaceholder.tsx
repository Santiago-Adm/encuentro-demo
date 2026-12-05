import Link from "next/link";
import { FourPointStar } from "@/components/FourPointStar";
import { APP_ROUTES, type ScreenId } from "@/lib/routes";

interface RoutePlaceholderProps {
  screenId: ScreenId;
  title: string;
  description: string;
  plannedTask: string;
}

export function RoutePlaceholder({
  title,
  description,
}: RoutePlaceholderProps) {
  return (
    <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-6 shadow-sm sm:p-8">
      <div className="inline-flex items-center gap-2 rounded-full bg-azul-cobalto/10 px-3 py-1 font-heading text-xs font-semibold text-azul-cobalto">
        <FourPointStar size={12} className="text-azul-cobalto" />
        <span>Próximamente disponible</span>
      </div>
      <h1 className="mt-3 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl font-body text-base leading-relaxed text-neutro">
        {description}
      </p>
      <div className="mt-6">
        <Link
          href={APP_ROUTES["SCR-01"].path}
          className="inline-flex items-center rounded-lg bg-azul-cobalto px-4 py-2.5 font-heading text-sm font-semibold text-crema transition hover:bg-azul-noche"
        >
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
