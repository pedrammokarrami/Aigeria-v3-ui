import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Flame,
  Mic,
  Plus,
  Radio,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { FeedPost, GameGenre, RadarPing, SavedGuideItem, VoteDirection } from '../types/hub';
import { calculateHeatScore, calculateStakePayout, GENRE_LABELS } from '../utils/hubLogic';

interface RadarStakingViewProps {
  pings: RadarPing[];
  posts: FeedPost[];
  guides: SavedGuideItem[];
  availableRep: number;
  onJoinPing: (pingId: string) => void;
  onBroadcastPing: (payload: {
    game: string;
    genre: GameGenre;
    squadName: string;
    region: RadarPing['region'];
    neededRole: string;
    voiceStatus: RadarPing['voiceStatus'];
  }) => void;
  onVotePost: (postId: string, direction: Exclude<VoteDirection, null>) => void;
  onStakeRep: (postId: string, amount: number) => { ok: boolean; error?: string };
  onVerifyPostWin: (postId: string) => void;
  onClaimStake: (postId: string) => void;
  onSelectGuide: (guide: SavedGuideItem) => void;
}

export function RadarStakingView({
  pings,
  posts,
  availableRep,
  onJoinPing,
  onBroadcastPing,
  onVotePost,
  onStakeRep,
  onVerifyPostWin,
  onClaimStake,
}: RadarStakingViewProps) {
  const [gameFilter, setGameFilter] = useState<string>('All');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [stakeError, setStakeError] = useState<string | null>(null);

  // Broadcast modal state
  const [bGame, setBGame] = useState('Velox Arena');
  const [bGenre, setBGenre] = useState<GameGenre>('tactical-shooter');
  const [bSquadName, setBSquadName] = useState('');
  const [bRegion, setBRegion] = useState<RadarPing['region']>('EU-West');
  const [bRole, setBRole] = useState('Entry Fragger');
  const [bVoice] = useState<RadarPing['voiceStatus']>('Open Voice');

  useEffect(() => {
    if (!showBroadcastModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowBroadcastModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showBroadcastModal]);

  const uniqueGames = useMemo(
    () => ['All', ...Array.from(new Set(pings.map((p) => p.game)))],
    [pings]
  );

  const filteredPings = useMemo(
    () => pings.filter((p) => gameFilter === 'All' || p.game === gameFilter),
    [pings, gameFilter]
  );

  const handleBroadcastSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBroadcastPing({
      game: bGame.trim() || 'Velox Arena',
      genre: bGenre,
      squadName: bSquadName.trim() || `${bGame.trim() || 'Squad'} Fast Lobby`,
      region: bRegion,
      neededRole: bRole.trim() || 'Flex',
      voiceStatus: bVoice,
    });
    setBSquadName('');
    setShowBroadcastModal(false);
  };

  const handleStake = (postId: string, amount: number) => {
    setStakeError(null);
    const res = onStakeRep(postId, amount);
    if (!res.ok) setStakeError(res.error || 'Not enough REP available.');
  };

  return (
    <div className="space-y-8">
      {/* Minimal Header */}
      <section className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold text-cyan-300">
            &lt;10s Squad Radar · REP Prediction Economy
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Ping Radar &amp; Staking
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowBroadcastModal(true)}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-cyan-400 px-4 text-xs font-bold text-slate-950 hover:bg-cyan-300 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Broadcast Ping</span>
        </button>
      </section>

      {/* Main Split: Animated Radar Scope + 1-Tap Low-Ping Squads */}
      <section aria-label="Live Ping Radar" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Visual Radar Scope (5 cols) */}
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-white">Live Proximity Scope</h2>
            <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
              {filteredPings.length} squads
            </span>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[270px]">
            <svg viewBox="0 0 260 260" className="h-full w-full" aria-hidden="true">
              <circle cx="130" cy="130" r="118" fill="#050912" stroke="rgba(34,211,238,0.24)" />
              <circle cx="130" cy="130" r="82" fill="none" stroke="rgba(34,211,238,0.16)" strokeDasharray="4 4" />
              <circle cx="130" cy="130" r="46" fill="none" stroke="rgba(34,211,238,0.16)" />
              <line x1="130" y1="12" x2="130" y2="248" stroke="rgba(255,255,255,0.07)" />
              <line x1="12" y1="130" x2="248" y2="130" stroke="rgba(255,255,255,0.07)" />
              <g
                className="animate-[spin_6s_linear_infinite]"
                style={{ transformOrigin: '130px 130px' }}
              >
                <path
                  d="M 130 130 L 130 14 A 116 116 0 0 1 212 48 Z"
                  fill="rgba(34,211,238,0.16)"
                />
                <line x1="130" y1="130" x2="130" y2="14" stroke="#22D3EE" strokeWidth="1.75" />
              </g>

              {filteredPings.map((ping) => {
                const rad = (ping.radarAngleDeg * Math.PI) / 180;
                const dist = (ping.radarRadiusPct / 100) * 104;
                const cx = 130 + Math.cos(rad) * dist;
                const cy = 130 + Math.sin(rad) * dist;
                return (
                  <g key={ping.id}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={ping.joined ? 7 : 5.5}
                      fill={ping.joined ? '#34D399' : '#F43F94'}
                    />
                    <text
                      x={cx + 9}
                      y={cy + 3}
                      fill="#E2E8F0"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {ping.pingMs}ms
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
            {uniqueGames.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGameFilter(g)}
                className={`min-h-[34px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  gameFilter === g
                    ? 'bg-cyan-400 text-slate-950'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Clean 1-Tap Squad Queue Cards (7 cols) */}
        <div className="space-y-3 lg:col-span-7">
          {filteredPings.map((ping, idx) => (
            <motion.article
              key={ping.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.2) }}
              whileHover={{ y: -2 }}
              className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <p className="font-mono text-xs tabular-nums">
                  <span className="font-bold text-cyan-300">{ping.pingMs}ms</span> ·{' '}
                  <span className="text-slate-300">{ping.game}</span> ·{' '}
                  <span className="text-amber-300">{ping.neededRole}</span> ·{' '}
                  <span className="text-slate-400">{ping.expiresInSec}s</span>
                </p>
                <h3 className="font-display text-base font-bold text-white">{ping.squadName}</h3>
                <p className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Mic className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>
                    {ping.region} · {ping.slotsFilled}/{ping.slotsTotal} ready · @{ping.hostHandle}
                  </span>
                </p>
              </div>

              <button
                type="button"
                disabled={ping.joined}
                onClick={() => onJoinPing(ping.id)}
                className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold whitespace-nowrap ${
                  ping.joined
                    ? 'border border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
                    : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                }`}
              >
                {ping.joined ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Joined</span>
                  </>
                ) : (
                  <>
                    <Radio className="h-4 w-4" aria-hidden="true" />
                    <span>Join (&lt;10s)</span>
                  </>
                )}
              </button>
            </motion.article>
          ))}
        </div>
      </section>

      {/* REPUTATION STAKING (REP) PREDICTION CARDS */}
      <section aria-label="Reputation Staking" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-white">Reputation Staking (REP)</h2>
          <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
            {availableRep} REP Available
          </span>
        </div>

        {stakeError && (
          <p role="alert" className="text-xs font-medium text-rose-400">
            {stakeError}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {posts.map((post, idx) => {
            const heat = calculateHeatScore(post.likes, post.dislikes, post.stakedPoolRep);
            const payout = calculateStakePayout(post.userStakedRep || 25, post.stakeMultiplier);
            return (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: Math.min(idx * 0.05, 0.2) }}
                className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                    <span className="text-amber-300 font-semibold">
                      {post.game} · @{post.authorHandle}
                    </span>
                    <span className="inline-flex items-center gap-1 text-fuchsia-300">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{heat}</span>
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{post.headline}</h3>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    Pool {post.stakedPoolRep} REP · {post.stakeMultiplier}x multiplier
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onVotePost(post.id, 'up')}
                      aria-label={`Upvote ${post.headline}`}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 font-mono text-xs tabular-nums ${
                        post.userVote === 'up'
                          ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-200'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{post.likes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onVotePost(post.id, 'down')}
                      aria-label={`Downvote ${post.headline}`}
                      className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 font-mono text-xs tabular-nums ${
                        post.userVote === 'down'
                          ? 'border-rose-400/50 bg-rose-400/15 text-rose-200'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{post.dislikes}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {post.outcome === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStake(post.id, 25)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-amber-400 px-3 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
                        >
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Stake 25 REP</span>
                        </button>
                        {post.userStakedRep > 0 && (
                          <button
                            type="button"
                            onClick={() => onVerifyPostWin(post.id)}
                            className="inline-flex min-h-[38px] items-center rounded-xl border border-cyan-400/40 bg-cyan-400/12 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20 whitespace-nowrap"
                          >
                            Verify Win
                          </button>
                        )}
                      </>
                    )}
                    {post.outcome === 'verified_win' && post.userStakedRep > 0 && !post.claimedByUser && (
                      <button
                        type="button"
                        onClick={() => onClaimStake(post.id)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-400 px-3 text-xs font-bold text-slate-950 hover:bg-emerald-300 whitespace-nowrap"
                      >
                        <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Claim +{payout.stakerReturn} REP</span>
                      </button>
                    )}
                    {post.claimedByUser && (
                      <span className="font-mono text-xs font-semibold text-emerald-300">
                        Paid Out
                      </span>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Broadcast Ping Slide-Up Drawer */}
      <AnimatePresence>
        {showBroadcastModal && (
          <motion.div
            key="broadcast-ping-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowBroadcastModal(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="broadcast-modal-title"
              initial={{ opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 36 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-t-3xl border border-white/15 bg-[#090D18] p-5 shadow-2xl sm:rounded-3xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <h2 id="broadcast-modal-title" className="font-display text-lg font-bold text-white">
                  Broadcast &lt;10s Squad Ping
                </h2>
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  aria-label="Close Broadcast Ping drawer"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/6 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleBroadcastSubmit} className="mt-4 space-y-3">
                <input
                  type="text"
                  aria-label="Game Title"
                  value={bGame}
                  onChange={(e) => setBGame(e.target.value)}
                  placeholder="Game Title"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white focus:outline-none"
                />
                <input
                  type="text"
                  aria-label="Squad Name"
                  value={bSquadName}
                  onChange={(e) => setBSquadName(e.target.value)}
                  placeholder="Squad Name (e.g. Fast 5-Stack)"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    aria-label="Needed Role"
                    value={bRole}
                    onChange={(e) => setBRole(e.target.value)}
                    placeholder="Needed Role"
                    className="h-11 rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white focus:outline-none"
                  />
                  <select
                    aria-label="Region"
                    value={bRegion}
                    onChange={(e) => setBRegion(e.target.value as RadarPing['region'])}
                    className="h-11 rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white focus:outline-none"
                  >
                    <option value="EU-West">EU-West</option>
                    <option value="NA-East">NA-East</option>
                    <option value="NA-West">NA-West</option>
                    <option value="Asia-Pac">Asia-Pac</option>
                  </select>
                </div>
                <select
                  aria-label="Genre"
                  value={bGenre}
                  onChange={(e) => setBGenre(e.target.value as GameGenre)}
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white focus:outline-none"
                >
                  {(Object.keys(GENRE_LABELS) as GameGenre[]).map((g) => (
                    <option key={g} value={g}>
                      {GENRE_LABELS[g]}
                    </option>
                  ))}
                </select>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBroadcastModal(false)}
                    className="min-h-[42px] rounded-xl border border-white/12 px-4 text-xs font-semibold text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-cyan-400 px-5 text-xs font-bold text-slate-950 hover:bg-cyan-300"
                  >
                    <Radio className="h-4 w-4" aria-hidden="true" />
                    <span>Go Live</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
