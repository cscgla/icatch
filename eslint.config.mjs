import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Third-party drop-in maintained by another engineer (read-only here).
    "gazectl/**",
    // Copied at build time by gazectl:assets (MediaPipe wasm loaders, the tracker worker):
    // generated third-party code, not ours to lint. Gitignored.
    "public/gazectl/**",
  ]),
]);

export default eslintConfig;
