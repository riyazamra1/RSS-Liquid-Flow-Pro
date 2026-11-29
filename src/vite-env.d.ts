/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_ADMOB_APP_ID?: string;
  readonly VITE_GOOGLE_ADMOB_BANNER_ID?: string;
  readonly VITE_GOOGLE_ADMOB_INTERSTITIAL_ID?: string;
  readonly VITE_GOOGLE_ADMOB_REWARDED_ID?: string;
  readonly VITE_GOOGLE_ADS_TEST_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
