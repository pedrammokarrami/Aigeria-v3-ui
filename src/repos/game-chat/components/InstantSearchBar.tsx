import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Gamepad2, Map, Play, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { SavedGuideItem } from '../types/hub';
import { filterInstantSearch } from '../utils/hubLogic';

interface InstantSearchBarProps {
  query?: string;
  onQueryChange?: (value: string) => void;
  items: SavedGuideItem[];
  onSelectGuide: (guide: SavedGuideItem) => void;
}

const QUICK_TERMS = ['breach', 'trivela', 'drift', 'jungle'];

export function InstantSearchBar({
  query: controlledQuery,
  onQueryChange: controlledOnChange,
  items,
  onSelectGuide,
}: InstantSearchBarProps) {
  const [internalQuery, setInternalQuery] = useState('');
  const query = controlledQuery !== undefined ? controlledQuery : internalQuery;
  const onQueryChange = controlledOnChange ?? setInternalQuery;
  const inputRef = useRef<HTMLInputElement>(null);
  const isTriggered = query.trim().length >= 2;
  const results = filterInstantSearch(items, query);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && query.length > 0) {
        onQueryChange('');
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [query, onQueryChange]);

  return (
    <section aria-label="Instant Playbook Search" className="relative">
      <div className="rounded-2xl border border-white/10 bg-[#111520] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Instant Tactical &amp; Clip Search
            </h2>
            <p className="text-xs text-slate-400">
              Type 2+ characters to drop playable game-menu cards with external video, controller
              timing, and map motion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
            <span className="mr-1 text-slate-500">Try:</span>
            {QUICK_TERMS.map((term) => (
              <button
                key={term}
                type="button"
                onClick={() => onQueryChange(term)}
                className="min-h-[32px] rounded-md border border-white/10 bg-white/4 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
              >
                {term}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-3.5">
          <label htmlFor="instant-playbook-search" className="sr-only">
            Search saved playbooks, clips, or games (minimum 2 characters)
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="instant-playbook-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search playbooks, skills, maps, or games (e.g. breach, flick, drift)..."
            className="h-12 w-full rounded-xl border border-white/10 bg-[#0A0D14] pl-10 pr-12 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search query"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/8 hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Staggered Game-Menu Suggestion Cards */}
        <AnimatePresence mode="wait">
          {isTriggered && (
            <motion.div
              key={`results-${query.trim().toLowerCase()}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              data-testid="instant-search-results"
              className="mt-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  {results.length}{' '}
                  {results.length === 1 ? 'matching playbook card' : 'matching playbook cards'}
                </span>
                <span className="font-mono text-[11px] text-slate-500">
                  Select any card to inspect
                </span>
              </div>

              {results.length === 0 ? (
                <div className="rounded-xl border border-white/8 bg-[#0B0E16] px-4 py-6 text-center">
                  <p className="text-sm font-medium text-slate-200">
                    No saved playbooks match &ldquo;{query.trim()}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Try searching for &ldquo;breach&rdquo;, &ldquo;flick&rdquo;, &ldquo;drift&rdquo;,
                    or &ldquo;velox&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {results.map((item, idx) => (
                    <motion.button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        inputRef.current?.blur();
                        onSelectGuide(item);
                      }}
                      initial={{ opacity: 0, y: -14, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: 0.24,
                        delay: idx * 0.065,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="group flex w-full flex-col gap-3 rounded-xl border border-white/8 bg-[#0C101A] p-3 text-left transition-colors hover:border-cyan-400/50 hover:bg-[#101625] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:flex-row sm:items-center"
                    >
                      <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-lg bg-slate-900 sm:h-16 sm:w-28">
                        <img
                          src={item.media.previewImage}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <span className="absolute bottom-1.5 right-1.5 font-mono text-[10px] font-medium text-slate-100 tabular-nums">
                          {item.media.durationLabel}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                          <span className="font-medium text-cyan-300">{item.game}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.difficulty}</span>
                        </div>
                        <p className="truncate font-display text-sm font-semibold text-slate-100 group-hover:text-cyan-200 sm:text-base">
                          {item.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Play className="h-3 w-3 text-cyan-400" aria-hidden="true" />
                            {item.media.provider}
                          </span>
                          {item.controllerSequence && (
                            <span className="inline-flex items-center gap-1">
                              <Gamepad2 className="h-3 w-3 text-violet-400" aria-hidden="true" />
                              {item.controllerSequence.length} timed inputs
                            </span>
                          )}
                          {item.tacticalMap && (
                            <span className="inline-flex items-center gap-1">
                              <Map className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                              {item.tacticalMap.mapName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="hidden items-center gap-1 text-xs font-medium text-cyan-300 sm:flex shrink-0">
                        <span>Inspect</span>
                        <ChevronRight
                          className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
