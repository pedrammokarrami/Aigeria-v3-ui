import type { ComponentType } from 'react';

export type GlobModuleLoader = () => Promise<{ default?: ComponentType }>;
export type GlobModuleMap = Record<string, GlobModuleLoader>;

export const GAME_CHAT_REPO_API_URL =
  'https://api.github.com/repos/pedrammokarrami/Game-chat';
export const GAME_CHAT_REPO_HTML_URL =
  'https://github.com/pedrammokarrami/Game-chat';

const PREFERRED_ENTRY_PATHS = [
  '/src/repos/Game-chat/src/App.tsx',
  '/src/repos/Game-chat/src/App.jsx',
  '/src/repos/Game-chat/App.tsx',
  '/src/repos/Game-chat/App.jsx',
  '/src/repos/game-chat/src/App.tsx',
  '/src/repos/game-chat/src/App.jsx',
  '/src/repos/game-chat/App.tsx',
  '/src/repos/game-chat/App.jsx',
];

/**
 * Pure entry resolver for dynamically mounted Game-chat repository modules.
 * Prefers @game-chat/src/App and @game-chat/App in src/repos/Game-chat,
 * and falls back cleanly when no local files are present.
 */
export function resolveGameChatEntry(
  primaryMap: GlobModuleMap,
  secondaryMap: GlobModuleMap = {},
): { path: string; loader: GlobModuleLoader } | null {
  const merged: GlobModuleMap = { ...secondaryMap, ...primaryMap };
  for (const candidate of PREFERRED_ENTRY_PATHS) {
    const loader = merged[candidate];
    if (typeof loader === 'function') {
      return { path: candidate, loader };
    }
  }
  return null;
}

/**
 * Normalizes optional VITE_GAME_CHAT_URL so blank or non-http(s) strings are ignored.
 */
export function resolveExternalGameChatUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
