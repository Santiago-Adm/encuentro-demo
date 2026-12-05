import Link from "next/link";
import { AndeanDivider } from "@/components/AndeanDivider";
import { AuthPanel } from "@/components/AuthPanel";
import { FourPointStar } from "@/components/FourPointStar";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { LogoutButton } from "@/components/LogoutButton";
import { getServerI18n } from "@/i18n/server";
import {
  getCurrentSession,
  getHomePathForSession,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams?: {
    aviso?: string;
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [{ dict }, session] = await Promise.all([
    Promise.resolve(getServerI18n()),
    getCurrentSession(),
  ]);
  const aviso = searchParams?.aviso;

  const pasosEncuentro = [
    { numero: "1", titulo: dict.home.step1Title, descripcion: dict.home.step1Desc },
    { numero: "2", titulo: dict.home.step2Title, descripcion: dict.home.step2Desc },
    { numero: "3", titulo: dict.home.step3Title, descripcion: dict.home.step3Desc },
    { numero: "4", titulo: dict.home.step4Title, descripcion: dict.home.step4Desc },
  ];

  const garantiasEticas = [
    { titulo: dict.home.ethic1Title, detalle: dict.home.ethic1Desc },
    { titulo: dict.home.ethic2Title, detalle: dict.home.ethic2Desc },
    { titulo: dict.home.ethic3Title, detalle: dict.home.ethic3Desc },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-crema text-azul-noche">
      <header className="sticky top-0 z-30 border-b border-celeste/20 bg-azul-noche text-crema shadow-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-azul-cobalto ring-1 ring-amarillo/60">
              <FourPointStar size={20} className="text-amarillo" />
            </span>
            <div className="leading-tight">
              <p className="font-heading text-sm font-bold tracking-tight text-crema sm:text-base">
                {dict.brand.name}
              </p>
              <p className="font-body text-xs text-celeste">
                {dict.brand.subtitle}
              </p>
            </div>
          </Link>

          <nav
            aria-label="Secciones de la portada"
            className="hidden items-center gap-1 md:flex"
          >
            <a
              href="#como-funciona"
              className="rounded-lg px-3.5 py-2 font-heading text-sm font-semibold text-crema transition hover:bg-white/10 hover:text-amarillo"
            >
              {dict.nav.howItWorks}
            </a>
            <a
              href="#privacidad"
              className="rounded-lg px-3.5 py-2 font-heading text-sm font-semibold text-crema transition hover:bg-white/10 hover:text-amarillo"
            >
              {dict.nav.privacy}
            </a>
            <a
              href="#acceso"
              className="rounded-lg bg-azul-cobalto px-3.5 py-2 font-heading text-sm font-semibold text-crema transition hover:bg-amarillo hover:text-azul-noche"
            >
              {dict.nav.access}
            </a>
          </nav>

          <LanguageSwitcher />
        </div>
      </header>

      <main className="flex-1">
        <section
          id="acceso"
          className="relative overflow-hidden bg-azul-noche text-crema"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(43,63,166,0.55),transparent_50%),radial-gradient(circle_at_85%_80%,rgba(143,200,240,0.16),transparent_45%)]"
          />

          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-amarillo/35 bg-azul-cobalto/40 px-3.5 py-1 text-xs font-heading font-semibold text-celeste">
                <FourPointStar size={13} className="text-amarillo" />
                <span>{dict.home.badge}</span>
              </div>

              <h1 className="mt-5 font-heading text-3xl font-bold leading-tight text-crema sm:text-4xl lg:text-[42px]">
                {dict.home.titleLead}{" "}
                <span className="text-amarillo">
                  {dict.home.titleHighlight}
                </span>
              </h1>

              <p className="mt-4 max-w-xl font-body text-base leading-relaxed text-celeste sm:text-lg">
                {dict.home.subtitle}
              </p>

              <ul className="mt-6 space-y-2.5 font-body text-sm text-crema/90 sm:text-base">
                <li className="flex items-start gap-2.5">
                  <FourPointStar
                    size={15}
                    className="mt-1 shrink-0 text-amarillo"
                  />
                  <span>{dict.home.bullet1}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FourPointStar
                    size={15}
                    className="mt-1 shrink-0 text-amarillo"
                  />
                  <span>{dict.home.bullet2}</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FourPointStar
                    size={15}
                    className="mt-1 shrink-0 text-amarillo"
                  />
                  <span>{dict.home.bullet3}</span>
                </li>
              </ul>

              {aviso === "sesion_requerida" && !session && (
                <div
                  role="status"
                  className="mt-6 rounded-xl border border-amarillo/50 bg-azul-cobalto/70 px-4 py-3 font-body text-sm text-crema"
                >
                  {dict.home.sessionRequired}
                </div>
              )}

              {aviso === "cuenta_eliminada" && !session && (
                <div
                  role="status"
                  className="mt-6 rounded-xl border border-exito-oscuro/50 bg-emerald-950/70 px-4 py-3 font-body text-sm text-crema"
                >
                  {dict.home.accountDeleted}
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              {session ? (
                <div className="rounded-2xl border border-celeste/30 bg-crema p-6 text-azul-noche shadow-2xl sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-azul-cobalto/15 px-3 py-1 font-heading text-xs font-bold capitalize text-azul-cobalto">
                      <FourPointStar size={12} className="text-azul-cobalto" />
                      {session.usuario.rol}
                    </span>
                    <span className="font-heading text-xs font-semibold text-neutro">
                      {session.usuario.codigo_participante}
                    </span>
                  </div>

                  <h2 className="mt-4 font-heading text-2xl font-bold text-azul-noche">
                    {dict.home.activeSessionTitle}
                  </h2>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <Link
                      href={getHomePathForSession(
                        session.usuario,
                        session.hasPerfil
                      )}
                      className="inline-flex items-center justify-center rounded-lg bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95"
                    >
                      {dict.home.activeSessionCta}
                    </Link>
                    <LogoutButton className="rounded-lg border border-azul-cobalto/30 px-4 py-3 font-heading text-sm font-semibold text-azul-noche transition hover:bg-azul-noche/5 disabled:opacity-60" />
                  </div>
                </div>
              ) : (
                <AuthPanel />
              )}
            </div>
          </div>
        </section>

        <section
          id="como-funciona"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16"
        >
          <div className="max-w-2xl">
            <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
              {dict.home.stepsKicker}
            </p>
            <h2 className="mt-2 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
              {dict.home.stepsTitle}
            </h2>
            <p className="mt-2 font-body text-base text-neutro">
              {dict.home.stepsSubtitle}
            </p>
          </div>

          <div className="my-6">
            <AndeanDivider />
          </div>

          <ol className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {pasosEncuentro.map((paso) => (
              <li
                key={paso.numero}
                className="flex flex-col rounded-xl border border-azul-cobalto/15 bg-white p-5 shadow-sm transition hover:border-azul-cobalto/35 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-azul-noche font-heading text-xs font-bold text-amarillo">
                    {paso.numero}
                  </span>
                  <FourPointStar size={16} className="text-amarillo" />
                </div>
                <h3 className="mt-4 font-heading text-base font-bold text-azul-noche">
                  {paso.titulo}
                </h3>
                <p className="mt-2 font-body text-sm leading-relaxed text-neutro">
                  {paso.descripcion}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          id="privacidad"
          className="border-t border-azul-cobalto/15 bg-azul-noche/[0.04]"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <div className="max-w-2xl">
              <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
                {dict.home.ethicsKicker}
              </p>
              <h2 className="mt-2 font-heading text-2xl font-bold text-azul-noche">
                {dict.home.ethicsTitle}
              </h2>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
              {garantiasEticas.map((item) => (
                <div
                  key={item.titulo}
                  className="rounded-xl border border-azul-cobalto/15 bg-crema p-5"
                >
                  <h3 className="font-heading text-base font-bold text-azul-noche">
                    {item.titulo}
                  </h3>
                  <p className="mt-2 font-body text-sm leading-relaxed text-neutro">
                    {item.detalle}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-celeste/20 bg-azul-noche text-celeste">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <FourPointStar size={16} className="text-amarillo" />
            <span className="font-heading font-semibold text-crema">
              {dict.brand.name} · {dict.brand.subtitle}
            </span>
          </div>
          <p className="font-body text-celeste/90">{dict.home.footer}</p>
        </div>
      </footer>
    </div>
  );
}
