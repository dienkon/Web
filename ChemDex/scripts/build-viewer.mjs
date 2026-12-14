import path from "node:path";
import { build } from "esbuild";
import { viewerLifecyclePlugin } from "./3dmol-lifecycle.mjs";
import { chemicalNamesEsbuildPlugin } from "./chemical-names.mjs";

export async function buildViewer(output) {
  await build({
    entryPoints: [
      "platform/structures.js",

      "platform/viewer.js",

      "platform/sidebar.js",
    ],
    bundle: true,
    splitting: true,
    format: "esm",
    outdir: path.join(output, "platform"),
    minify: true,
    chunkNames: "chunks/[name]-[hash]",
    target: "es2022",
    plugins: [viewerLifecyclePlugin, chemicalNamesEsbuildPlugin],
    loader: { ".frag": "text", ".vert": "text" },
    // Transform source before bundling so content hashes reflect the final names.
  });
}
