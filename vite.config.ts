import {defineConfig, loadEnv} from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({mode}) => {
    const env = loadEnv(mode, process.cwd(), "");
    return {
        plugins: [react()],
        server: {
            port: Number(env.FRONTEND_PORT),
            proxy: {
                "/api": {target: env.API_PROXY_TARGET, changeOrigin: true},
                "/s3": {
                    target: env.S3_PROXY_TARGET,
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/s3/, ""),
                },
            },
        },
    };
});
