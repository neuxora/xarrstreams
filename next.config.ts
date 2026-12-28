import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  images: {
    // TMDB (w342/w500/w1280) & AniList sudah menyediakan gambar terkompresi siap pakai.
    // unoptimized: true mencegah kuota Image Optimization Vercel Hobby cepat habis.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "s4.anilist.co" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Content-Security-Policy",
            value:
              "frame-ancestors 'self'; frame-src 'self' https://embed.vidrift.net https://bingeapi.st https://bingeapi.com https://vidly.pro https://1337embed.wtf https://megaplay.buzz https://vidtube.site https://streamrip.fun https://www.youtube-nocookie.com https://www.youtube.com;",
          },
        ],
      },
      {
        source: "/",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=43200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/movies",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=43200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/tv",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=43200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/anime",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=43200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/discover",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=43200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/upcoming",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=43200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/hub/:slug",
        headers: [
          {
            key: "Cloudflare-CDN-Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
