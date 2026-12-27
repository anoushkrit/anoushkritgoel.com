import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve prerendered pages from static assets. Blog MDX cannot be evaluated at request
// time on Workers, so those pages must come from the build.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
