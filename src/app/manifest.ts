import type { MetadataRoute } from "next";

/**
 * Web app manifest: makes Century installable ("Add to Home Screen").
 * Opens straight to today's dashboard in its own window.
 *
 * The service worker (public/sw.js) caches one thing only: a static
 * "you're offline" page. Signed-in pages and data are never cached, since
 * that would be a privacy risk on a shared device.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Century by Open Air",
    short_name: "Century",
    description: "Log every set. Reach 100 push-ups a day.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff8f0",
    theme_color: "#fff8f0",
    categories: ["health", "fitness", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Log a set",
        url: "/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "History",
        url: "/history",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
