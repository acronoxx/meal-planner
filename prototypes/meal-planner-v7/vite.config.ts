import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The prototype has no node_modules or public/ of its own: it reuses those of
// the project root (two levels up), so nothing is duplicated and the root is
// never modified.
const projectRoot = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig({
  plugins: [react()],
  worker: { format: "es" }, // the catalog worker imports modules
  publicDir: `${projectRoot}/public`, // data/data.csv and openmoji/*.svg
  server: {
    port: 5180,
    fs: { allow: [projectRoot] },
  },
});
