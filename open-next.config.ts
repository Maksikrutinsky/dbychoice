import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// The site has no ISR: prerendered pages are read from static assets and never written.
// Writes are dropped silently (the stock read-only cache logs an error on every request).
const readOnlyCache: typeof staticAssetsIncrementalCache = Object.assign(
  Object.create(Object.getPrototypeOf(staticAssetsIncrementalCache)),
  staticAssetsIncrementalCache,
  {
    name: 'read-only-static-assets',
    set: async () => {},
    delete: async () => {},
  },
);

export default defineCloudflareConfig({
  incrementalCache: readOnlyCache,
});
