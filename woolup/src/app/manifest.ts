import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "woolup",
    short_name: "woolup",
    description: "Made by hand. Loved across Europe.",
    start_url: "/",
    display: "standalone",
    background_color: "#f9f4ea",
    theme_color: "#f9f4ea",
    icons: [{ src: "/icon.svg", type: "image/svg+xml", sizes: "any" }],
  };
}
