import { defineConfig } from "tsdown";
import { readFileSync } from "node:fs";

// The published version, injected as the literal `__SDK_VERSION__` (see below).
const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
);

// Single ESM bundle for the browser. Native WebSocket + fetch, no polyfills, no
// Node built-ins — the whole client is browser-first and tree-shakeable.
export default defineConfig({
  // The `encrypted` entry is the opt-in cipher for encrypted channels; a
  // separate entry point keeps it out of the default bundle.
  entry: ["src/index.ts", "src/encrypted.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  target: "es2022",
  platform: "neutral",
  // `platform: neutral` switches tsdown's ESM output extension to `.js`; pin it
  // back to `.mjs`/`.d.mts` so the entry points match the SDK's convention.
  fixedExtension: true,
  // The published version, injected as the literal `__SDK_VERSION__` so the
  // handshake query stays in lockstep with package.json — no second copy to
  // forget on a release bump (same arrangement as the SDK).
  define: { __SDK_VERSION__: JSON.stringify(version) },
});
