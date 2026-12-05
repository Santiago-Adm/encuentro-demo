import Link from "next/link";
import { AndeanDivider } from "@/components/AndeanDivider";
import { FourPointStar } from "@/components/FourPointStar";
import { IDIOMAS_SOPORTADOS } from "@/config/verificar";
import { APP_ROUTES } from "@/lib/routes";

const PILARES_AFICHE = [
  {
    paso: "01",
    titulo: "Te presentamos a alguien",
    descripcion:
      "Conecta con un compañero o compañera con intereses complementarios y el motivo explicado en una frase clara.",
  },
  {
    paso: "02",
    titulo: "Construyan algo juntos en 90 minutos",
    descripcion:
      "Acuerden un encuentro presencial de 90 minutos en un espacio del campus dentro del horario saludable de 08:00 a 20:00.",
  },
  {
    paso: "03",
    titulo: "Muestren cómo lo hicieron",
    descripcion:
      "Compartan el relato del proceso y respondan preguntas del cómo con otros estudiantes de la comunidad.",
  },
  {
    paso: "04",
    titulo: "Ganas estrellas cuando conectas",
    descripcion:
      "Cada acto real de encuentro suma estrellas personales, sin rankings públicos ni competencia por horas.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-crema text-azul-noche">
      <header className="bg-azul-noche text-crema border-b border-celeste/20">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <FourPointStar size={24} className="text-amarillo shrink-0" />
            <div>
              <p className="font-heading text-sm font-bold tracking-wide text-crema sm:text-base">
                Encuentros entre estudiantes
              </p>
              <p className="font-body text-xs text-celeste">
                Demo Web Tesis · EPIS-UNSCH
              </p>
            </div>
          </div>

          <nav
            aria-label="Selector de idioma base"
            className="flex items-center gap-1 rounded-full border border-celeste/30 bg-azul-cobalto/30 p-1"
          >
            {IDIOMAS_SOPORTADOS.map((idioma, index) => (
              <span
                key={idioma.codigo}
                aria-current={index === 0 ? "true" : undefined}
                title={idioma.nombre}
                className={`rounded-full px-2.5 py-1 font-heading text-xs font-semibold ${
                  index === 0
                    ? "bg-amarillo text-azul-noche"
                    : "text-celeste/90"
                }`}
              >
                {idioma.etiqueta}
              </span>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-azul-noche text-crema">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="inline-flex items-center gap-2 rounded-full border border-amarillo/40 bg-azul-cobalto/40 px-3.5 py-1.5 text-xs font-heading font-semibold text-celeste">
              <FourPointStar size={14} className="text-amarillo" />
              <span>SCR-01 · Portada base (Fase 0)</span>
            </div>

            <h1 className="mt-5 max-w-3xl font-heading text-2xl font-bold leading-tight text-crema sm:text-4xl">
              Encuentros reales entre estudiantes para crear juntos en el campus
            </h1>

            <p className="mt-4 max-w-2xl font-body text-base leading-relaxed text-celeste sm:text-lg">
              Una experiencia serena y transparente diseñada para facilitar
              vínculos presenciales de 90 minutos, documentar cómo se construyó
              cada idea y evaluar el bienestar estudiantil con ética y
              privacidad.
            </p>

            <div className="mt-8 flex items-center gap-3">
              <FourPointStar size={18} className="text-amarillo shrink-0" />
              <div className="golden-thread h-0.5 flex-1" />
              <FourPointStar size={18} className="text-amarillo shrink-0" />
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={APP_ROUTES["SCR-02"].path}
                className="inline-flex items-center justify-center rounded-lg bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche transition hover:brightness-95"
              >
                Ruta protegida: Estudiante
              </Link>
              <Link
                href={APP_ROUTES["SCR-08"].path}
                className="inline-flex items-center justify-center rounded-lg border border-celeste/50 bg-azul-cobalto px-5 py-3 font-heading text-sm font-semibold text-crema transition hover:bg-azul-cobalto/90"
              >
                Ruta protegida: Investigador
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-2">
            <h2 className="font-heading text-xl font-bold text-azul-noche sm:text-2xl">
              Cómo funciona el ciclo de encuentro
            </h2>
            <p className="font-body text-base text-neutro">
              Principios e identidad visual alineados con el afiche oficial del
              estudio.
            </p>
          </div>

          <div className="my-5">
            <AndeanDivider />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {PILARES_AFICHE.map((pilar) => (
              <article
                key={pilar.paso}
                className="rounded-xl border border-azul-cobalto/20 bg-white/80 p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading text-xs font-bold uppercase tracking-wider text-azul-cobalto">
                    Paso {pilar.paso}
                  </span>
                  <FourPointStar size={16} className="text-amarillo" />
                </div>
                <h3 className="mt-2 font-heading text-lg font-semibold text-azul-noche">
                  {pilar.titulo}
                </h3>
                <p className="mt-2 font-body text-sm leading-relaxed text-azul-noche/85 sm:text-base">
                  {pilar.descripcion}
                </p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-azul-cobalto/15 bg-azul-noche/5">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 py-6 text-xs text-neutro sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-heading font-semibold text-azul-noche">
            Encuentros entre estudiantes · EPIS-UNSCH
          </p>
          <p className="font-body">
            Privacidad y ética visibles · Sin chat libre ni rankings públicos.
          </p>
        </div>
      </footer>
    </div>
  );
}
