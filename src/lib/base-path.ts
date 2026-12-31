/**
 * The sub-path the site is mounted under: "" at the root (Sites), or for
 * example "/boardgame" on a shared domain. vinext inlines the value of
 * next.config's basePath at build time; unit tests run without it.
 */
export const BASE_PATH: string = process.env.__NEXT_ROUTER_BASEPATH ?? "";

/** Turn a root-absolute site path ("/api/game", "/favicon.svg") into one that works under the mount path. */
export const withBase = (path: string) => BASE_PATH + path;

/** Cookies stay inside the mount path, so a shared domain's other apps never receive them. */
export const COOKIE_PATH = BASE_PATH || "/";
