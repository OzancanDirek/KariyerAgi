import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { routeLogoMarkup, startRouteLogo } from "./src/shared/ui/loader/routeLogo.js";
import { runBoot } from "./src/shared/ui/loader/bootScreen.js";
// İlk açılış ekranı uygulama kodu inmeden görünsün diye logo, stil ve küçük betik index.html'e yazılır.
const pathoraBoot = {
  name: "pathora-boot",
  transformIndexHtml(html) {
    const css = readFileSync(new URL("./src/shared/ui/loader/loader.css", import.meta.url), "utf8");
    return html.replace("<!--pathora-boot-->", () => `<div id="pathora-boot" role="status"><style>${css}</style><section><svg viewBox="47.3 76.2 239.3 239.3" aria-hidden="true">${routeLogoMarkup()}</svg><strong>Pathora</strong><p></p></section></div>
    <script>(${runBoot})(${startRouteLogo});</script>`);
  }
};
var stdin_default = defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), pathoraBoot],
    resolve: {
      alias: {
        "@": import.meta.dirname
      }
    },
    server: {
      proxy: {
        '/api': 'http://localhost:5088'
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== "true",
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === "true" ? null : {}
    }
  };
});
export {
  stdin_default as default
};
