import {readFileSync} from "node:fs";
import {defineConfig, loadEnv} from "vite";
import react from "@vitejs/plugin-react";
import {VitePWA} from "vite-plugin-pwa";

export default defineConfig(({mode, command}) => {
    const env = loadEnv(mode, process.cwd(), "");
    const pages = mode === "pages";
    const base = pages ? env.PAGES_BASE : "/";

    const local = !pages && command === "serve" ? {
        host: "0.0.0.0",
        port: Number(env.FRONTEND_PORT),
        strictPort: true,
        https: {key: readFileSync(env.TLS_KEY), cert: readFileSync(env.TLS_CERT)},
        proxy: {
            "/api": {target: env.API_PROXY_TARGET, changeOrigin: true},
            "/s3": {
                target: env.S3_PROXY_TARGET,
                changeOrigin: true,
                rewrite: (path: string) => path.replace(/^\/s3/, ""),
            },
        },
    } : {};

    return {
        base,
        build: {outDir: pages ? "dist-pages" : "dist"},
        server: {...local, fs: {deny: [".env", ".env.*", "**/.certs/**", "**/*.{crt,pem,key}", "**/.git/**"]}},
        preview: local,
        plugins: [
            react(),
            pages && VitePWA({
                strategies: "injectManifest",
                srcDir: "worker",
                filename: "sw.js",
                injectRegister: "script",
                injectManifest: {
                    globDirectory: "dist-pages",
                    globPatterns: ["**/*.{js,html,css,png,mp4,webmanifest}"],
                    maximumFileSizeToCacheInBytes: 25 * 1024 * 1024,
                },
                manifest: {
                    name: "FRAX — факторы риска",
                    short_name: "FRAX",
                    lang: "ru",
                    start_url: base,
                    scope: base,
                    display: "standalone",
                    theme_color: "#C8102E",
                    background_color: "#F2F2F2",
                    icons: [192, 512].map(size => ({
                        src: "frax-" + size + ".png",
                        sizes: size + "x" + size,
                        type: "image/png",
                    })),
                },
            }),
        ],
    };
});
