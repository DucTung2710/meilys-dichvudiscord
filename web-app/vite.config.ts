import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"
import obfuscator from "vite-plugin-javascript-obfuscator"
import fs from "fs";

// Frontend-only mode: backend plugin removed

// Obfuscation is scoped tightly to api/auth modules with lightweight string
// encoding so UI routes and React renders stay fast.

// After Vite copies `public/sitemap.xml` to `dist/`, rewrite every `<lastmod>`
// with the build timestamp (W3C date-only, matches the checked-in template).
// Cloudflare Pages exports CF_PAGES_COMMIT_SHA and this runs at deploy time,
// so `lastmod` will always reflect when the currently-live bundle was built.
function sitemapLastmod(): Plugin {
  return {
    name: "sitemap-lastmod",
    apply: "build",
    closeBundle: {
      order: "post",
      handler() {
        const outPath = path.resolve(import.meta.dirname, "dist/sitemap.xml")
        if (!fs.existsSync(outPath)) return
        const stamp = new Date().toISOString().slice(0, 10)
        const xml = fs.readFileSync(outPath, "utf-8")
          .replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${stamp}</lastmod>`)
        fs.writeFileSync(outPath, xml)
        // eslint-disable-next-line no-console
        console.log(`sitemap.xml: lastmod set to ${stamp}`)
      },
    },
  }
}

export default defineConfig(({ mode }) => {
  const isProd = mode === "production"
  const env = loadEnv(mode, process.cwd(), "VITE_")

  // Sort by descending length so a token that is a prefix/suffix of another
  // (e.g. "ab" vs "abc") doesn't steal the longer token's position when the
  // client picks placements greedily. Backend applies the same sort.
  const clientTokens = (env.VITE_CLIENT_TOKENS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)

  // Cloudflare Pages sets CF_PAGES_COMMIT_SHA to the full SHA-1 of the
  // deploying commit. Falls back to "dev" for local builds. Not VITE_-prefixed
  // → read straight from Node's process.env at build time.
  const commitSha = (process.env.CF_PAGES_COMMIT_SHA ?? "").slice(0, 7) || "dev"

  return {
    server: {
      host: "127.0.0.1",
      port: 5176,
      strictPort: true,
    },
    define: {
      __API_BASE_URL__: JSON.stringify(env.VITE_API_BASE_URL ?? "/api"),
      __CLIENT_TOKENS__: JSON.stringify(clientTokens.length ? clientTokens : ["meilys"]),
      __TURNSTILE_SITEKEY__: JSON.stringify(env.VITE_TURNSTILE_SITEKEY ?? ""),
      __REQUEST_TTL_SEC__: JSON.stringify(env.VITE_REQUEST_TTL_SEC ?? "30"),
      __COMMIT_SHA__: JSON.stringify(commitSha),
      __DEV__: JSON.stringify(!isProd),
    },
    plugins: [
      react(),
      tailwindcss(),
      sitemapLastmod(),
      isProd &&
        obfuscator({
          include: ["src/lib/api/**/*.ts", "src/lib/auth/**/*.ts"],
          options: {
            compact: true,
            controlFlowFlattening: false,
            deadCodeInjection: false,
            stringArray: true,
            stringArrayEncoding: ["base64"],
            stringArrayThreshold: 0.75,
            splitStrings: false,
            renameGlobals: false,
            selfDefending: false,
            disableConsoleOutput: true,
          },
        }),
    ],
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
    build: {
      sourcemap: false,
      minify: "terser",
      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
          passes: 2,
        },
        mangle: {
          toplevel: true,
        },
        format: {
          comments: false,
        },
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined
            if (id.includes("react-dom") || id.includes("react-router")) return "vendor-react-runtime"
            if (/[/\\]react[/\\]/.test(id)) return "vendor-react-core"
            if (id.includes("@radix-ui") || id.includes("radix-ui")) return "vendor-radix"
            if (id.includes("lucide-react")) return "vendor-icons"
            if (id.includes("zod")) return "vendor-zod"
            if (id.includes("sonner") || id.includes("vaul") || id.includes("next-themes")) return "vendor-ui-misc"
            if (id.includes("@fontsource") || id.includes("geist")) return "vendor-fonts"
            return "vendor-misc"
          },
          entryFileNames: "assets/[hash].js",
          chunkFileNames: "assets/[hash].js",
          assetFileNames: "assets/[hash][extname]",
        },
      },
    },
  }
})