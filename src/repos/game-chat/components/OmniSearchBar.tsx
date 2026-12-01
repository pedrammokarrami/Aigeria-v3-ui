import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  CircleDot,
  Compass,
  Flame,
  Lock,
  MessageSquare,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type { DirectoryMember, GameClub, StorefrontItem } from '../types/hub';
import { filterOmniSearch, getPortraitForHandle } from '../utils/hubLogic';
import { shortenWalletAddress } from '../utils/p2pCrypto';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface OmniSearchBarProps {
  clubs: GameClub[];
  peers: DirectoryMember[];
  stores: StorefrontItem[];
  onSelectClub: (clubId: string) => void;
  onStartP2PWithPeer: (peer: DirectoryMember) => void;
  onSelectStoreItem: (item: StorefrontItem) => void;
  onQuickLaunchClub: (gameTitle: string) => void;
}

const QUICK_TILES: Array<{
  query: string;
  label: string;
  photoSrc: string;
  tone: Photo3DTone;
  icon: typeof Flame;
}> = [
  {
    query: 'Basketball',
    label: 'Hoops',
    photoSrc: ASSETS.basketballArena,
    tone: 'gold',
    icon: CircleDot,
  },
  {
    query: 'Heist',
    label: 'Heist',
    photoSrc: ASSETS.neonSyndicate,
    tone: 'magenta',
    icon: Flame,
  },
  {
    query: '0x',
    label: '0x Peers',
    photoSrc: ASSETS.tacticalBunker,
    tone: 'cyan',
    icon: Wallet,
  },
  {
    query: 'Coaching',
    label: 'Pro',
    photoSrc: ASSETS.analystDesk,
    tone: 'emerald',
    icon: Sparkles,
  },
];

export function OmniSearchBar({
  clubs,
  peers,
  stores,
  onSelectClub,
  onStartP2PWithPeer,
  onSelectStoreItem,
  onQuickLaunchClub,
}: OmniSearchBarProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = query.trim();
  const isTriggered = trimmedQuery.length >= 2;
  const results = useMemo(
    () => filterOmniSearch(query, clubs, peers, stores),
    [query, clubs, peers, stores]
  );

  const totalMatches = results.clubs.length + results.peers.length + results.stores.length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (query.length > 0 || focused)) {
        setQuery('');
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [query, focused]);

  let runningIdx = 0;

  return (
    <div ref={containerRef} className="relative z-30 mb-4">
      <div className="glass-card flex items-center gap-2 rounded-2xl p-1.5 sm:px-2.5">
        <div className="relative flex-1">
          <label htmlFor="omni-search-input" className="sr-only">
            Omni-Search Clubs, Peers, Stores, or Launch Any Game Club
          </label>
          <span className="apple-3d-orb pointer-events-none absolute left-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-xl">
            <Search className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
          </span>
          <input
            ref={inputRef}
            id="omni-search-input"
            type="search"
            value={query}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(true);
            }}
            placeholder="Search any game, club, 0x... wallet, or pro store..."
            className="h-10 w-full rounded-xl bg-transparent pl-10 pr-10 text-xs text-white placeholder:text-slate-400 focus:outline-none sm:text-sm"
          />
          {query.length > 0 && (
            <Photo3DButton
              photoSrc={ASSETS.tacticalBunker}
              tone="neutral"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear omni-search"
              className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 rounded-xl text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </Photo3DButton>
          )}
        </div>

        {/* Photo-Backed 3D Quick-Filter Tiles */}
        <div className="hidden items-center gap-1.5 md:flex">
          {QUICK_TILES.map((tile) => {
            const Icon = tile.icon;
            return (
              <Photo3DButton
                key={tile.query}
                photoSrc={tile.photoSrc}
                tone={tile.tone}
                active={query.toLowerCase() === tile.query.toLowerCase()}
                scrim="light"
                onClick={() => {
                  setQuery(tile.query);
                  setFocused(true);
                }}
                className="min-h-[38px] rounded-xl px-2.5 text-white whitespace-nowrap shrink-0"
              >
                <span className="apple-3d-orb flex h-5 w-5 items-center justify-center rounded-lg shrink-0">
                  <Icon className="h-3 w-3 text-white" aria-hidden="true" />
                </span>
                <span className="font-mono text-[11px] font-bold">{tile.label}</span>
              </Photo3DButton>
            );
          })}
        </div>
      </div>

      {/* Top-to-Bottom Staggered Photo-3D Omni-Search Dropdown */}
      <AnimatePresence>
        {focused && isTriggered && (
          <motion.div
            key={`omni-${trimmedQuery.toLowerCase()}`}
            data-testid="omni-search-dropdown"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-0 right-0 top-[calc(100%+8px)] max-h-[72dvh] overflow-y-auto rounded-3xl border border-white/15 bg-[#070B15]/98 p-3 shadow-2xl backdrop-blur-xl space-y-3"
          >
            <div className="flex items-center justify-between border-b border-white/8 px-1 pb-2 text-[11px] text-slate-400">
              <span className="font-mono tabular-nums">
                <strong className="text-white">{totalMatches}</strong> results
              </span>
              <span className="font-mono text-slate-500">ESC</span>
            </div>

            {totalMatches > 0 && (
              <div className="space-y-3">
                {/* 1. CLUBS */}
                {results.clubs.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 px-1 font-mono text-[11px] font-bold text-fuchsia-300">
                      <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clubs</span>
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {results.clubs.map((club) => {
                        const idx = runningIdx++;
                        return (
                          <Photo3DButton
                            key={club.id}
                            photoSrc={club.theme.heroBackdrop}
                            tone="magenta"
                            scrim="medium"
                            style={{ animationDelay: `${idx * 45}ms` }}
                            onClick={() => {
                              onSelectClub(club.id);
                              setQuery('');
                              setFocused(false);
                            }}
                            className="anim-top min-h-[58px] w-full rounded-2xl px-3.5 py-2.5 text-left"
                          >
                            <span className="flex w-full items-center justify-between gap-2.5">
                              <span className="min-w-0 flex-1 text-left">
                                <span className="block truncate font-display text-sm font-bold text-white">
                                  [{club.tag}] {club.name}
                                </span>
                                <span className="block truncate font-mono text-[10px] text-slate-200/90">
                                  {club.baseLabel ?? club.gameTitle} · {club.region}
                                </span>
                              </span>
                              <span className="apple-3d-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
                                <ArrowUpRight className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                              </span>
                            </span>
                          </Photo3DButton>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. PORTRAIT WALLET PEERS */}
                {results.peers.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 px-1 font-mono text-[11px] font-bold text-cyan-300">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Peers &amp; Wallets</span>
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {results.peers.map((peer) => {
                        const idx = runningIdx++;
                        const portrait = peer.avatarUrl ?? getPortraitForHandle(peer.handle);
                        return (
                          <Photo3DButton
                            key={peer.id}
                            photoSrc={ASSETS.tacticalBunker}
                            tone="cyan"
                            scrim="deep"
                            style={{ animationDelay: `${idx * 45}ms` }}
                            onClick={() => {
                              onStartP2PWithPeer(peer);
                              setQuery('');
                              setFocused(false);
                            }}
                            className="anim-top min-h-[58px] w-full rounded-2xl px-3 py-2 text-left"
                          >
                            <span className="flex w-full items-center justify-between gap-2.5">
                              <span className="flex items-center gap-2.5 min-w-0">
                                <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-white/25">
                                  <img
                                    src={portrait}
                                    alt={peer.handle}
                                    referrerPolicy="no-referrer"
                                    className="h-full w-full object-cover"
                                  />
                                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-[#070B15] bg-emerald-400" />
                                </span>
                                <span className="min-w-0 text-left">
                                  <span className="block truncate font-display text-sm font-bold text-white">
                                    @{peer.handle}
                                  </span>
                                  <span className="flex items-center gap-1 truncate font-mono text-[10px] text-cyan-200">
                                    <Lock className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                                    <span>{shortenWalletAddress(peer.walletAddress)}</span>
                                  </span>
                                </span>
                              </span>
                              <span className="apple-3d-orb flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
                                <MessageSquare className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                              </span>
                            </span>
                          </Photo3DButton>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. STORES */}
                {results.stores.length > 0 && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 px-1 font-mono text-[11px] font-bold text-amber-300">
                      <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Stores</span>
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {results.stores.map((item) => {
                        const idx = runningIdx++;
                        return (
                          <Photo3DButton
                            key={item.id}
                            photoSrc={item.coverImageUrl}
                            tone="gold"
                            scrim="medium"
                            style={{ animationDelay: `${idx * 45}ms` }}
                            onClick={() => {
                              onSelectStoreItem(item);
                              setQuery('');
                              setFocused(false);
                            }}
                            className="anim-top min-h-[58px] w-full rounded-2xl px-3.5 py-2 text-left"
                          >
                            <span className="flex w-full items-center justify-between gap-2.5">
                              <span className="min-w-0 flex-1 text-left">
                                <span className="block truncate font-display text-sm font-bold text-white">
                                  {item.title}
                                </span>
                                <span className="block truncate font-mono text-[10px] text-slate-200">
                                  {item.game} · {item.type}
                                </span>
                              </span>
                              <span className="apple-3d-orb rounded-xl px-2.5 py-1 font-mono text-xs font-extrabold text-amber-200 tabular-nums">
                                ${item.priceUsd}
                              </span>
                            </span>
                          </Photo3DButton>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 1-TAP PHOTO-BACKED 3D LAUNCH CLUB BUTTON */}
            <div className="border-t border-white/8 pt-2.5">
              <Photo3DButton
                photoSrc={ASSETS.neonSyndicate}
                tone="magenta"
                active
                scrim="medium"
                onClick={() => {
                  onQuickLaunchClub(trimmedQuery);
                  setQuery('');
                  setFocused(false);
                }}
                className="min-h-[50px] w-full rounded-2xl px-4 text-white"
              >
                <span className="flex w-full items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <span className="apple-3d-orb flex h-8 w-8 items-center justify-center rounded-xl">
                      <Plus className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm font-bold">
                      + Club &ldquo;{trimmedQuery}&rdquo;
                    </span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-fuchsia-200">
                    1-TAP
                  </span>
                </span>
              </Photo3DButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
