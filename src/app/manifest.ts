import type { MetadataRoute } from "next";

/**
 * Web app manifest: makes Century installable ("Add to Home Screen").
 * Opens straight to today's dashboard in its own window.
 *
 * There is deliberately no service worker / offline cache: every page is
 * per-user and per-request, and caching signed-in pages on a shared device
 * would be a privacy risk. Installing works without one in current browsers.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Century: 100 push-ups a day",
    short_name: "Century",
    description: "Log every set. Watch the ring close.",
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
