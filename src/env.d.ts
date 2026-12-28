/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/vanillajs" />
declare const __APP_VERSION__: string;
declare const __BUILT_AT__: string;
declare const __COMMIT__: string;
interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY?: string; readonly VITE_FIREBASE_AUTH_DOMAIN?: string; readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string; readonly VITE_GOOGLE_WEB_CLIENT_ID?: string;
}
