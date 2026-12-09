import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache: pages are either built at deploy time or rendered per request.
export default defineCloudflareConfig({});
