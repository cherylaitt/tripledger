import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TripLedger",
    short_name: "TripLedger",
    description:
      "Record trip expenses across currencies and sum the month in your default currency or by currency group.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f8f8",
    theme_color: "#1f4d5c",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
