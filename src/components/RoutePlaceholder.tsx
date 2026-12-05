import Link from "next/link";
import { APP_ROUTES, type ScreenId } from "@/lib/routes";

interface RoutePlaceholderProps {
  screenId: ScreenId;
  title: string;
  description: string;
  plannedTask: string;
}

export function RoutePlaceholder({
  screenId,
  title,
  description,
  plannedTask,
}: RoutePlaceholderProps) {
  return (
    <section className="rounded-xl border border-azul-cobalto/20 bg-white/85 p-6 shadow-sm">
      <p className="font-heading text-xs font-bold uppercase tracking-wider text-azul-cobalto">
        {screenId} · {plannedTask}
      </p>
      <h1 className="mt-2 font-heading text-2xl font-bold text-azul-noche">
        {title}
      </h1>
      <p className="mt-3 font-body text-base text-neutro">{description}</p>
      <div className="mt-6">
        <Link
          href={APP_ROUTES["SCR-01"].path}
          className="inline-flex items-center rounded-lg bg-azul-cobalto px-4 py-2.5 font-heading text-sm font-semibold text-crema transition hover:bg-azul-noche"
        >
          Volver a la portada
        </Link>
      </div>
    </section>
  );
}
