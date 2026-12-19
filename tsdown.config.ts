import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  platform: "neutral",
  target: "esnext",
  dts: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  unbundle: true,
});
