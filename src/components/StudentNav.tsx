"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { STUDENT_NAV_ROUTES, type ScreenId } from "@/lib/routes";

type StudentRouteId =
  | "SCR-02"
  | "SCR-03"
  | "SCR-04"
  | "SCR-05"
  | "SCR-06"
  | "SCR-07";

function NavIcon({ id }: { id: ScreenId }) {
  const cls = "h-4 w-4 shrink-0";

  switch (id) {
    case "SCR-02":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" strokeLinecap="round" />
        </svg>
      );
    case "SCR-03":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="8" cy="9" r="3" />
          <circle cx="16" cy="9" r="3" />
          <path d="M3 19c1-3 3-4.5 5-4.5s4 1.5 5 4.5" strokeLinecap="round" />
          <path d="M13 19c.7-2.5 2.5-4 4.5-4 1.5 0 2.8.8 3.5 2.5" strokeLinecap="round" />
        </svg>
      );
    case "SCR-04":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "SCR-05":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 0-3 3V4z" strokeLinejoin="round" />
          <path d="M9 9h6M9 13h6" strokeLinecap="round" />
        </svg>
      );
    case "SCR-06":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2l2.4 7.2L21.5 12l-7.1 2.8L12 22l-2.4-7.2L2.5 12l7.1-2.8L12 2z" />
        </svg>
      );
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.08a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
  }
}

export function StudentNav() {
  const pathname = usePathname();
  const { dict } = useI18n();
  const [openMobile, setOpenMobile] = useState(false);

  const activeRoute =
    STUDENT_NAV_ROUTES.find(
      (r) => pathname === r.path || pathname.startsWith(`${r.path}/`)
    ) || STUDENT_NAV_ROUTES[0];

  const getLabel = (id: ScreenId, fallback: string) =>
    dict.nav.routes[id as StudentRouteId] || fallback;

  useEffect(() => {
    setOpenMobile(false);
  }, [pathname]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMobile(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <nav
        aria-label="Navegación principal del estudiante"
        className="fixed bottom-5 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-celeste/30 bg-azul-noche/95 p-1.5 shadow-2xl ring-1 ring-white/10 backdrop-blur md:flex"
      >
        {STUDENT_NAV_ROUTES.map((route) => {
          const isActive =
            pathname === route.path || pathname.startsWith(`${route.path}/`);
          return (
            <Link
              key={route.id}
              href={route.path}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 font-heading text-xs font-semibold transition ${
                isActive
                  ? "bg-amarillo text-azul-noche shadow-sm"
                  : "text-crema/90 hover:bg-azul-cobalto/80 hover:text-crema"
              }`}
            >
              <NavIcon id={route.id} />
              <span>{getLabel(route.id, route.label)}</span>
            </Link>
          );
        })}
      </nav>

      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 md:hidden">
        {openMobile && (
          <nav
            aria-label="Menú flotante del estudiante"
            className="w-64 rounded-2xl border border-celeste/30 bg-azul-noche p-2 shadow-2xl ring-1 ring-white/10"
          >
            <p className="px-3 py-1.5 font-heading text-[11px] font-bold uppercase tracking-wider text-celeste">
              {dict.nav.sections}
            </p>
            <ul className="space-y-1">
              {STUDENT_NAV_ROUTES.map((route) => {
                const isActive =
                  pathname === route.path ||
                  pathname.startsWith(`${route.path}/`);
                return (
                  <li key={route.id}>
                    <Link
                      href={route.path}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-heading text-sm font-semibold transition ${
                        isActive
                          ? "bg-amarillo text-azul-noche"
                          : "text-crema hover:bg-azul-cobalto/80"
                      }`}
                    >
                      <NavIcon id={route.id} />
                      <span>{getLabel(route.id, route.label)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        <button
          type="button"
          aria-expanded={openMobile}
          aria-label="Abrir menú de navegación"
          onClick={() => setOpenMobile((prev) => !prev)}
          className="inline-flex items-center gap-2 rounded-full border border-amarillo/50 bg-azul-noche px-4 py-3 font-heading text-xs font-bold text-crema shadow-xl transition hover:bg-azul-cobalto"
        >
          <NavIcon id={activeRoute.id} />
          <span>
            {openMobile
              ? dict.nav.closeMenu
              : getLabel(activeRoute.id, activeRoute.label)}
          </span>
          <span className="text-amarillo" aria-hidden="true">
            {openMobile ? "✕" : "▲"}
          </span>
        </button>
      </div>
    </>
  );
}
