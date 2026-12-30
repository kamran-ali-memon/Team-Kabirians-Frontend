import type { NextConfig } from "next";

const API_ORIGIN = (() => {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_API_URL || "https://team-kabirians-backend-9d66333bf7f0.herokuapp.com/api/v1"
    ).origin;
  } catch {
    return "";
  }
})();

const R2_PUBLIC_ORIGIN = (() => {
  try {
    const raw = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "";
    return raw ? new URL(raw).origin : "";
  } catch {
    return "";
  }
})();

const isDev = process.env.NODE_ENV !== "production";

// Content Security Policy. Next.js injects inline bootstrap scripts, so
// 'unsafe-inline' is still required for scripts without a nonce setup; the
// policy still blocks all third-party script origins, plugins and framing.
const mediaSources = [
  "'self'",
  "blob:",
  "data:",
  "https://res.cloudinary.com",
  "https://*.r2.dev",
  "https://pub-173ddaafc001450caad5eb5ed1d76e86.r2.dev",
  R2_PUBLIC_ORIGIN,
]
  .filter(Boolean)
  .join(" ");

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://firebasestorage.googleapis.com https://i.ytimg.com",
  "font-src 'self' data:",
  // *.r2.cloudflarestorage.com: browsers PUT videos straight to R2 with presigned URLs.
  `connect-src 'self' ${API_ORIGIN} https://api.cloudinary.com https://*.r2.cloudflarestorage.com https://*.r2.dev https://pub-173ddaafc001450caad5eb5ed1d76e86.r2.dev${R2_PUBLIC_ORIGIN ? ` ${R2_PUBLIC_ORIGIN}` : ""}${isDev ? " http://localhost:5000 ws:" : ""}`,
  `media-src ${mediaSources}`,
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://drive.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      { protocol: "https", hostname: "firebasestorage.googleapis.com", pathname: "/**" },
    ],
  },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      // Pictures, film and 3D figures of the public pages. Give a changed file a new name.
      { source: "/assets/tk/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      ...[
        "/admin/:path*",
        "/portal/:path*",
        "/login",
        "/register",
        "/dashboard",
        "/forgot-password",
        "/reset-password",
        "/events/:id/register",
      ].map((source) => ({ source, headers: noindex })),
    ];
  },
  async redirects() {
    return [
      // /gallery and /portfolio rendered identical content (duplicate content for SEO).
      { source: "/gallery", destination: "/portfolio", permanent: true },
      // The old Terms of Use page was replaced by the full Terms of Service.
      { source: "/terms", destination: "/terms-of-service", permanent: true },
    ];
  },
};

export default nextConfig;
