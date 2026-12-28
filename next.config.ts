import type { NextConfig } from "next";

// HUB_BASE_PATH mounts the whole site under a sub-path (for example
// "/boardgame"). Leave it unset for the Sites build, which serves from "/".
const basePath = process.env.HUB_BASE_PATH || "";
if (basePath && !/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(basePath))
  throw new Error(`HUB_BASE_PATH must look like "/boardgame", got ${JSON.stringify(basePath)}`);

const nextConfig: NextConfig = {
  ...(basePath ? { basePath } : {}),
};

export default nextConfig;
