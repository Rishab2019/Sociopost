// Network API hosts and versions that change over time, kept in one place.
//
// Meta Graph API: each version is removed about two years after release, and calls
// to a removed version silently run on a newer one. v21.0 is removed on Jan 21, 2027.
// Override with META_GRAPH_VERSION (e.g. "v27.0") without a code change.
export const META_GRAPH_VERSION = (process.env.META_GRAPH_VERSION || "v26.0").trim();
export const META_GRAPH = `https://graph.facebook.com/${META_GRAPH_VERSION}`;
export const META_GRAPH_VIDEO = `https://graph-video.facebook.com/${META_GRAPH_VERSION}`;
export const META_DIALOG = `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth`;

// Threads moved to threads.com; Meta's docs now use these hosts (the .net ones still answer).
export const THREADS_AUTH = "https://threads.com/oauth/authorize";
export const THREADS_GRAPH_HOST = "https://graph.threads.com";
export const THREADS_GRAPH = `${THREADS_GRAPH_HOST}/v1.0`;

// LinkedIn supports each monthly version for about a year; 202511 is past that.
export const LINKEDIN_API_VERSION = (process.env.LINKEDIN_API_VERSION || "202605").trim();

// VK ID moved to vk.ru.
export const VK_ID_HOST = "https://id.vk.ru";
