// App-wide branding/configuration sourced from environment variables.
// NEXT_PUBLIC_ vars are inlined at build time, so this is safe to import
// from both Server and Client Components.
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "SPEEDI";
