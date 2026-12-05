import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "azul-noche": "var(--color-azul-noche)",
        "azul-cobalto": "var(--color-azul-cobalto)",
        amarillo: "var(--color-amarillo)",
        celeste: "var(--color-celeste)",
        crema: "var(--color-crema)",
        exito: "var(--color-exito)",
        "exito-oscuro": "var(--color-exito-oscuro)",
        error: "var(--color-error)",
        "error-oscuro": "var(--color-error-oscuro)",
        advertencia: "var(--color-advertencia)",
        neutro: "var(--color-neutro)",
      },
      fontFamily: {
        sans: ["var(--font-montserrat)", "Montserrat", "system-ui", "sans-serif"],
        serif: ["var(--font-lora)", "Lora", "Georgia", "serif"],
        heading: ["var(--font-montserrat)", "Montserrat", "system-ui", "sans-serif"],
        body: ["var(--font-lora)", "Lora", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
