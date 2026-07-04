import type { ChatBackend } from './chatBackend';
import { complete, streamChat } from './sippClient';

/**
 * The production `ChatBackend`: the in-browser Sipp singleton (local 3B via
 * WebGPU). Kept separate from the `ChatBackend` interface so that importing the
 * interface (from the agent modules) never pulls the browser `sippClient`
 * runtime into a Node context — only the app imports this.
 */
export const sippBackend: ChatBackend = { complete, streamChat };
