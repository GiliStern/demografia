import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import checker from "vite-plugin-checker";
import wyw from "@wyw-in-js/vite";

// One id per build: the commit when CI builds it, and the time either way.
const BUILD_ID = [
  (process.env.GITHUB_SHA ?? "local").slice(0, 7),
  new Date().toISOString().slice(0, 16).replace("T", " "),
].join(" ");

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  // Ensure assets resolve correctly when hosted at /demografia/ on GitHub Pages
  base: mode === "production" ? "/demografia/" : "/",
  plugins: [
    react(),
    {
      // Lets an open tab find out that a newer build was published.
      name: "write-version-json",
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "version.json",
          source: JSON.stringify({ build: BUILD_ID }),
        });
      },
    },
    // @ts-expect-error - wyw-in-js default export has no call signatures in type definitions
    wyw({
      include: ["./src/**/*.{ts,tsx}"],
      babelOptions: {
        presets: ["@babel/preset-typescript", "@babel/preset-react"],
      },
      displayName: true,
    }),
    checker({
      typescript: {
        tsconfigPath: "./tsconfig.json",
        buildMode: true,
      },
      eslint: {
        // Use ESLint flat config directly
        lintCommand: 'eslint "./src/**/*.{ts,tsx}" --max-warnings 0',
        useFlatConfig: true,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": "/src",
    },
  },
  assetsInclude: ["**/*.mpeg"],
  server: {
    watch: {
      ignored: ["./node_modules/**/*"],
    },
  },
  define: {
    APP_VERSION: JSON.stringify(process.env.npm_package_version ?? ""),
    APP_BUILD: JSON.stringify(BUILD_ID),
  },
  test: {
    environment: "node",
  },
}));
