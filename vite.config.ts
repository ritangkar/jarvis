import { defineConfig, loadEnv, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** GitHub Pages cannot send headers, so the content policy is a <meta> tag, added only to built files. */
function contentPolicy(authDomain: string, test: boolean): Plugin {
  const local = test ? ' http://127.0.0.1:8085 http://127.0.0.1:9099' : '';
  const csp = [
    "default-src 'none'", "script-src 'self' https://apis.google.com", "style-src 'self'", "img-src 'self' data: blob:", "font-src 'self'",
    `connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com${local}`,
    `frame-src ${authDomain ? `https://${authDomain}` : "'none'"}`, "manifest-src 'self'", "worker-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'none'",
  ].join('; ');
  return { name: 'jarvis-csp', apply: 'build', transformIndexHtml: { order: 'post', handler: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' }] } };
}

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env };
  return {
    base: '/jarvis/',
    define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.0.0'), __BUILT_AT__: JSON.stringify(new Date().toISOString()), __COMMIT__: JSON.stringify((process.env.GITHUB_SHA ?? 'local').slice(0, 7)),
      ...(mode === 'test' ? { 'import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID': JSON.stringify('1-test.apps.googleusercontent.com') } : {}) },
    build: { target: 'es2022', sourcemap: false, assetsInlineLimit: 0, modulePreload: { polyfill: false } },
    server: { host: '127.0.0.1', port: 5173 }, preview: { host: '127.0.0.1', port: 4173 },
    plugins: [
      contentPolicy(env.VITE_FIREBASE_AUTH_DOMAIN ?? '', mode === 'test'),
      VitePWA({
        registerType: 'prompt', injectRegister: false, scope: '/jarvis/', base: '/jarvis/',
        manifest: {
          id: '/jarvis/', name: 'Jarvis', short_name: 'Jarvis', description: 'A private personal planner.', lang: 'en', start_url: '/jarvis/', scope: '/jarvis/',
          display: 'standalone', background_color: '#D6E0E3', theme_color: '#D6E0E3', orientation: 'any',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        // App files only. Requests to other addresses are never touched, so no record or sign-in answer is ever cached.
        workbox: { cacheId: 'jarvis', globPatterns: ['**/*.{html,js,css,woff2,svg,png,json}'], globIgnores: ['**/version.json', '**/preview.png'], navigateFallback: '/jarvis/index.html', cleanupOutdatedCaches: true, clientsClaim: false, skipWaiting: false, runtimeCaching: [], maximumFileSizeToCacheInBytes: 3_000_000 },
      }),
    ],
  };
});
