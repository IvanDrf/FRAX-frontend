import {defineConfig} from '@playwright/test'
import {loadEnv} from 'vite'
import {X509Certificate, createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const env = loadEnv('test', process.cwd(), '')
const local = 'http://127.0.0.1:4177' + env.PAGES_BASE
const pages = process.env.PAGES_URL || local
const lan = 'https://' + env.LAN_IP + ':' + env.FRONTEND_PORT
const cert = process.env.PAGES_URL ? null : new X509Certificate(readFileSync(env.TLS_CERT))
const pin = cert && createHash('sha256').update(cert.publicKey.export({type: 'spki', format: 'der'})).digest('base64')

export default defineConfig({
  testDir: './tests',
  use: {channel: 'chrome', headless: true, viewport: {width: 390, height: 844}},
  projects: [
    {name: 'pages', testMatch: /pages.spec.ts/, use: {baseURL: pages}},
    {name: 'lan', testMatch: /lan.spec.ts/, use: {
      baseURL: lan,
      launchOptions: {args: ['--ignore-certificate-errors-spki-list=' + pin]},
    }},
  ],
  webServer: process.env.PAGES_URL ? undefined : {
    command: 'npm run preview -- --mode pages --host 127.0.0.1 --port 4177 --strictPort',
    url: local,
    reuseExistingServer: true,
  },
})
