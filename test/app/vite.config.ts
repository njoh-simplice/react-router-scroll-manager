import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const { version } = createRequire(import.meta.url)("react-router/package.json");

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  resolve: {
    alias: {
      // The built package, so the tests cover what gets published.
      "react-router-scroll-manager": fileURLToPath(
        new URL("../../dist/index.js", import.meta.url),
      ),
      // BrowserRouter and Link moved to "react-router" in v7.
      "test-router": version.startsWith("6.")
        ? "react-router-dom"
        : "react-router",
    },
  },
});
