/// <reference types="vite/client" />

declare const APP_VERSION: string;
/** Unique per build: short commit and build time. */
declare const APP_BUILD: string;

declare module "*.mpeg" {
  const src: string;
  export default src;
}
