import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';
import { ClearIconKeycapButton } from '../hud/TactileIconButtons';
import {
  GAME_CHAT_REPO_API_URL,
  GAME_CHAT_REPO_HTML_URL,
  resolveExternalGameChatUrl,
  resolveGameChatEntry,
  type GlobModuleMap,
} from './gameChatHostResolver';

const GAME_CHAT_SUBMODULE_MODULES = import.meta.glob<{ default?: ComponentType }>(
  '/src/repos/Game-chat/**/*.{tsx,jsx}',
) as GlobModuleMap;

const GAME_CHAT_CLONED_MODULES = import.meta.glob<{ default?: ComponentType }>(
  '/src/repos/game-chat/**/*.{tsx,jsx}',
) as GlobModuleMap;

interface GameChatHostBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
}

interface GameChatHostBoundaryState {
  failed: boolean;
}

class GameChatHostBoundary extends Component<
  GameChatHostBoundaryProps,
  GameChatHostBoundaryState
> {
  state: GameChatHostBoundaryState = { failed: false };

  static getDerivedStateFromError(): GameChatHostBoundaryState {
    return { failed: true };
  }

  componentDidCatch(): void {
    // Omit gracefully without rendering fabricated social content
  }

  render(): ReactNode {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

interface GameChatRepoHostProps {
  onExit: () => void;
}

export function GameChatRepoHost({ onExit }: GameChatRepoHostProps) {
  const localEntry = useMemo(
    () => resolveGameChatEntry(GAME_CHAT_SUBMODULE_MODULES, GAME_CHAT_CLONED_MODULES),
    [],
  );

  const LazyGameChatApp = useMemo(() => {
    if (!localEntry) return null;
    return lazy(async () => {
      const mod = await localEntry.loader();
      if (typeof mod.default !== 'function') {
        throw new Error('Game-chat module missing default export');
      }
      return { default: mod.default };
    });
  }, [localEntry]);

  const externalGameChatUrl = useMemo(
    () => resolveExternalGameChatUrl(import.meta.env.VITE_GAME_CHAT_URL),
    [],
  );

  const [repoVerified, setRepoVerified] = useState<boolean | null>(null);

  // Verify the live public GitHub repository when no local submodule files are mounted
  useEffect(() => {
    if (LazyGameChatApp) return;
    const controller = new AbortController();

    fetch(GAME_CHAT_REPO_API_URL, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => {
        if (!controller.signal.aborted) {
          setRepoVerified(res.ok);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRepoVerified(false);
        }
      });

    return () => controller.abort();
  }, [LazyGameChatApp]);

  const emptyExternalMountFrame = (
    <div
      id="external-repo-game-chat"
      data-repo={GAME_CHAT_REPO_HTML_URL}
      data-repo-verified={repoVerified === null ? 'pending' : String(repoVerified)}
      data-testid="external-repo-game-chat"
      className="flex h-full w-full items-center justify-center bg-[#06080F]/90 p-6 backdrop-blur-xl"
    >
      <a
        href={GAME_CHAT_REPO_HTML_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open pedrammokarrami Game-chat repository on GitHub"
        title="github.com/pedrammokarrami/Game-chat"
        className="tactile-keycap tactile-keycap-cyan flex h-16 w-16 items-center justify-center rounded-2xl text-cyan-100"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
          />
        </svg>
      </a>
    </div>
  );

  return (
    <div
      dir="ltr"
      data-testid="game-chat-repo-host"
      className="relative flex h-full w-full min-w-0 max-w-full flex-col overflow-hidden bg-[#06080F]"
    >
      {/* Top-Left 3D Icon-Only Portal Exit Button (Zero fabricated social header copy) */}
      <div className="flex h-14 w-full shrink-0 items-center justify-start border-b border-white/10 bg-[#06080F]/95 px-3.5">
        <ClearIconKeycapButton
          testId="close-game-chat-btn"
          ariaLabel="Exit Social Gaming World"
          onClick={onExit}
        />
      </div>

      {/* External Repository Mount Viewport (pedrammokarrami/Game-chat ONLY) */}
      <div className="relative min-h-0 w-full flex-1 overflow-y-auto overflow-x-hidden bg-[#06080F] [transform:translateZ(0)]">
        {LazyGameChatApp ? (
          <GameChatHostBoundary fallback={emptyExternalMountFrame}>
            <Suspense
              fallback={
                <div
                  aria-hidden="true"
                  className="h-full w-full bg-[#06080F]"
                />
              }
            >
              <div data-testid="repo-game-chat" className="h-full w-full">
                <LazyGameChatApp />
              </div>
            </Suspense>
          </GameChatHostBoundary>
        ) : externalGameChatUrl ? (
          <iframe
            src={externalGameChatUrl}
            title="pedrammokarrami/Game-chat"
            className="h-full w-full border-0"
            allow="microphone; camera; clipboard-write"
          />
        ) : (
          emptyExternalMountFrame
        )}
      </div>
    </div>
  );
}
