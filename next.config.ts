import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

// Cabeceras de seguridad para todas las respuestas
const securityHeaders = [
  // Nadie puede meter la web dentro de un <iframe> de otro sitio (clickjacking)
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://accounts.google.com" },
  // Siempre por HTTPS
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=()" }, // micrófono: chat de voz de las parties
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Portadas de series y anime (parties de «ver juntos»)
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "s4.anilist.co" },
      { protocol: "https", hostname: "static.tvmaze.com" },
    ],
  },
  // Patrocinio retirado (dic. 2026): la URL antigua manda a la portada
  async redirects() {
    return [{ source: "/:locale(es|en)/sponsorship", destination: "/:locale", permanent: true }];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
