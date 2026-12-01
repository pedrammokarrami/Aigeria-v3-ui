import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveExternalGameChatUrl,
  resolveGameChatEntry,
  type GlobModuleMap,
} from './gameChatHostResolver';

test('resolveGameChatEntry returns null when no local Game-chat files exist', () => {
  assert.equal(resolveGameChatEntry({}, {}), null);
});

test('resolveGameChatEntry prefers @game-chat/src/App over @game-chat/App', () => {
  const srcLoader = async () => ({ default: () => null });
  const rootLoader = async () => ({ default: () => null });
  const primary: GlobModuleMap = {
    '/src/repos/Game-chat/App.tsx': rootLoader,
    '/src/repos/Game-chat/src/App.tsx': srcLoader,
  };
  const resolved = resolveGameChatEntry(primary);
  assert.equal(resolved?.path, '/src/repos/Game-chat/src/App.tsx');
  assert.equal(resolved?.loader, srcLoader);
});

test('resolveGameChatEntry falls back to lowercase cloned game-chat repo when Game-chat is absent', () => {
  const clonedLoader = async () => ({ default: () => null });
  const resolved = resolveGameChatEntry({}, { '/src/repos/game-chat/App.tsx': clonedLoader });
  assert.equal(resolved?.path, '/src/repos/game-chat/App.tsx');
  assert.equal(resolved?.loader, clonedLoader);
});

test('resolveExternalGameChatUrl accepts valid http/https URLs and rejects empty or unsafe schemes', () => {
  assert.equal(resolveExternalGameChatUrl(''), null);
  assert.equal(resolveExternalGameChatUrl('   '), null);
  assert.equal(resolveExternalGameChatUrl('javascript:alert(1)'), null);
  assert.equal(
    resolveExternalGameChatUrl('https://game-chat.example.com/'),
    'https://game-chat.example.com/',
  );
});
