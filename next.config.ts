import type { NextConfig } from "next";

// Cache Components ist bewusst deaktiviert: Jede Seite hängt vom eingeloggten
// Mitglied ab und wird pro Anfrage dynamisch gerendert. Das hält den Code einfach.
const nextConfig: NextConfig = {
  devIndicators: { position: "bottom-right" },
  // Das Logo steht oben im PDF der Notfallkontakte; die Route liest es von der Platte.
  outputFileTracingIncludes: {
    "/api/notfall/pdf": ["./public/logo.png"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
