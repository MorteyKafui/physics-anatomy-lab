import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * How the build becomes a Cloudflare Worker. What Next draws while building (icons, social cards, the
 * sitemap) is served from the site's own files: nothing changes between releases, so it needs no store.
 */
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
