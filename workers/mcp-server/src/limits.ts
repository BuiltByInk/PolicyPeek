// Kept out of index.ts: workerd refuses to start when a Worker's entry file
// exports anything that is not a handler.

/** Room for a 128 KB AI-PBOM inside a JSON-RPC message. */
export const MAX_BODY_BYTES = 160 * 1024;
