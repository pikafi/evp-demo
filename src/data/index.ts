import type { DataAdapter } from '@/data/adapter';
import { liveAdapter } from '@/data/live';
import { mockAdapter } from '@/data/mock';

/**
 * Defaults to mock so the application stays demo-ready with no backend
 * (01_MASTER_PROMPT.md §16). Set `VITE_DATA_SOURCE=live` to switch.
 */
export function getAdapter(): DataAdapter {
  return import.meta.env.VITE_DATA_SOURCE === 'live' ? liveAdapter : mockAdapter;
}

export { NotImplementedError, scopeForUser } from '@/data/adapter';
export type { DataAdapter, DemoPersona } from '@/data/adapter';
