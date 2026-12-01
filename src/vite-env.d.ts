/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OMDb api key — see .env.example. Leave empty to use demo data. */
  readonly VITE_OMDB_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
