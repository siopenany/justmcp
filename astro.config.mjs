import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://justmcp.openany.si",
  trailingSlash: "always",
  build: {
    format: "directory",
    inlineStylesheets: "always",
  },
  vite: {
    ssr: {
      external: ["@resvg/resvg-js"],
    },
  },
  i18n: {
    defaultLocale: "en",
    locales: ["en", "zh"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
