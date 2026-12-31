import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import tailwind from "tailwindcss";
import react from "@vitejs/plugin-react";
import { chemicalNamesPlugin } from "./scripts/chemical-names.mjs";
import { apps } from "./scripts/projects.mjs";

const inputs = [
  "index.html",
  "tien-ich/index.html",
  "tien-ich/cau-truc-3d/index.html",
  ...fs
    .globSync("tien-ich/*/*/Page.jsx")
    .map((file) => path.join(path.dirname(file), "index.html")),
];

export default defineConfig({
  css: { postcss: { plugins: [tailwind()] } },
  cacheDir: ".cache/vite/web",
  publicDir: false,
  appType: "mpa",
  plugins: [
    chemicalNamesPlugin(),
    react({ exclude: /[\\/](node_modules|\.cache)[\\/]/ }),
    {
      name: "chemdex-pages",
      transformIndexHtml(html, ctx) {
        const route = ctx.path.replace(/index\.html$/, "");
        const home = route === "/";
        const tool = html.includes("data-cd-standalone");
        const css =
          home || tool
            ? ["/css/utilities.css", "/vendor/fontawesome/css/all.min.css"]
            : ["/platform/styles.css"];
        if (home) css.push("/css/app.css", "/vendor/katex/katex.min.css");
        if (route === "/tien-ich/cau-truc-3d/")
          css.unshift("/css/element-profile.css");
        css.push("/css/offline-fonts.css", "/platform/sidebar.css");
        return [
          {
            tag: "script",
            attrs: { id: "chemdex-theme-boot" },
            children:
              '(()=>{let theme="dark";try{for(const key of ["chemdex:theme","chemdex_doc_theme","chem_theme"]){const raw=localStorage.getItem(key);if(raw==="light"||raw===\'"light"\'){theme="light";break}if(raw==="dark"||raw===\'"dark"\')break}}catch{}const el=document.documentElement;el.dataset.theme=theme;el.classList.toggle("dark",theme==="dark");el.classList.toggle("cd-light-mode",theme==="light");el.classList.toggle("light-mode",theme==="light")})()',
            injectTo: "head-prepend",
          },
          ...css.map((href) => ({
            tag: "link",
            attrs: { rel: "stylesheet", href },
          })),
          {
            tag: "link",
            attrs: { rel: "icon", href: "/assets/icon/chemdex-32.png", sizes: "32x32" },
          },
          {
            tag: "link",
            attrs: { rel: "apple-touch-icon", href: "/assets/icon/chemdex-180.png" },
          },
          {
            tag: "link",
            attrs: { rel: "manifest", href: "/manifest.webmanifest" },
          },
          {
            tag: "script",
            attrs: { type: "module", src: "/platform/sidebar.js" },
            injectTo: "body",
          },
        ];
      },
      async configureServer(server) {
        const { servePreview } = await import("./scripts/preview.mjs");
        let viewer;
        server.watcher.on("change", (file) => {
          if (file.includes(path.sep + "platform" + path.sep))
            viewer = undefined;
        });
        server.middlewares.use(async (req, res, next) => {
          const url = new URL(req.url, "http://localhost");
          if (url.pathname === "/nguyen-to.html")
            req.url = "/index.html" + url.search;
          if (url.pathname === "/css/utilities.css")
            req.url = "/platform/tailwind.css" + url.search;
          if (url.pathname.startsWith("/vendor/katex/"))
            req.url = req.url.replace(
              "/vendor/katex/",
              "/node_modules/katex/dist/",
            );
          if (
            /^\/platform\/(structures|chunks\/[a-zA-Z0-9_-]+)\.js$/.test(
              url.pathname,
            )
          ) {
            try {
              viewer ??= import("./scripts/build-viewer.mjs").then((m) =>
                m.buildViewer(".cache/dev"),
              );
              await viewer;
              const file = path.join(".cache/dev", url.pathname);
              if (!fs.existsSync(file)) return next();
              res.setHeader("Content-Type", "text/javascript");
              return fs.createReadStream(file).pipe(res);
            } catch (error) {
              viewer = undefined;
              return next(error);
            }
          }
          if (
            /^\/(api|lab|thi-nghiem|tai-lieu-so)(\/|$)|^\/thi-nghiem\.html$/.test(
              url.pathname,
            ) ||
            Object.values(apps).some(
              (app) =>
                url.pathname === "/" + app ||
                url.pathname.startsWith("/" + app + "/"),
            )
          )
            return servePreview(req, res);
          next();
        });
      },
    },
  ],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/.cache/{api,build,tests,playwright,logs,research,python}/**",
      ],
    },
    host: "127.0.0.1",
    port: 5173,
    watch: { ignored: ["**/.cache/**", "**/dist/**", "**/artifacts/**", "**/docs/**", "**/tmp/**", "**/src-rust/**", "**/android/**", "**/DATA PERIOD TABLE/**", ...Object.values(apps).map(dir => "**/"+dir+"/**")] },
  },
  optimizeDeps: { noDiscovery: true, include: ["react", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "three", "katex", "katex/contrib/mhchem"] },
  build: {
    outDir: ".cache/build/web",
    assetsDir: "web",
    target: "es2022",
    rollupOptions: { input: inputs },
  },
});
