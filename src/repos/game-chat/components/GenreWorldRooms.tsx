import {
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Crosshair,
  ExternalLink,
  Flame,
  Gauge,
  MapPin,
  Mic,
  MicOff,
  Radio,
  Shield,
  ShieldCheck,
  Swords,
  ThumbsDown,
  ThumbsUp,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { CREW_MILESTONES } from '../data/worldData';
import type {
  CrewMeetup,
  FeedPost,
  GameClub,
  GarageBayCar,
  MarketListing,
  OperatorLoadoutSlot,
  RadarPing,
  TerritorySector,
  UserProfileState,
  VoteDirection,
} from '../types/hub';
import {
  calculateHeatScore,
  calculateStakePayout,
  evaluateCrewProgress,
} from '../utils/hubLogic';

/* ============================================================================
   1. TACTICAL SHOOTER WORLD — 5-STACK OPERATOR LOADOUT HUD + <10s PING RADAR
   ============================================================================ */
interface ShooterRadarRoomProps {
  club: GameClub;
  pings: RadarPing[];
  operatorLoadouts: OperatorLoadoutSlot[];
  onJoinPing: (pingId: string) => void;
  onOpenFullRadar: () => void;
}

export function ShooterRadarRoom({
  club,
  pings,
  operatorLoadouts,
  onJoinPing,
  onOpenFullRadar,
}: ShooterRadarRoomProps) {
  const clubPings = pings.filter(
    (p) => p.genre === club.genre || p.game.toLowerCase() === club.gameTitle.toLowerCase()
  );
  const displayPings = clubPings.length > 0 ? clubPings : pings.slice(0, 3);

  const clubLoadouts = operatorLoadouts.filter((o) => o.clubId === club.id);
  const displayLoadouts = clubLoadouts.length > 0 ? clubLoadouts : operatorLoadouts.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* 5-Stack Operator Loadout HUD */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold text-cyan-300">
              Active 5-Stack Tactical Comms · Weapon &amp; Utility Telemetry
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-white sm:text-xl">
              5-Stack Operator Loadout HUD
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-300 tabular-nums">
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {displayLoadouts.filter((l) => l.voiceReady).length}/{displayLoadouts.length} Voice
              Locked
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {displayLoadouts.map((slot, idx) => (
            <motion.article
              key={slot.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.04 }}
              whileHover={{ y: -2 }}
              className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-3.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1 font-mono text-[11px] tabular-nums">
                  <span className="font-bold text-cyan-300">
                    0{slot.slotIndex} · {slot.role}
                  </span>
                  <span
                    className={
                      slot.pingMs <= 22 ? 'text-emerald-300' : 'text-amber-300'
                    }
                  >
                    {slot.pingMs}ms
                  </span>
                </div>
                <h3 className="font-display text-sm font-bold text-white truncate">
                  @{slot.operatorHandle}
                </h3>
              </div>

              <div className="space-y-1.5 border-t border-white/8 pt-2.5 text-[11px]">
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Primary
                  </span>
                  <span className="font-medium text-slate-200">{slot.primaryWeapon}</span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase tracking-wider text-slate-500">
                    Utility Kit
                  </span>
                  <span className="text-slate-300">{slot.utilityKit}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/8 pt-2 font-mono text-[11px]">
                <span className="text-slate-400">Comms</span>
                {slot.voiceReady ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-300">
                    <Mic className="h-3 w-3" aria-hidden="true" />
                    <span>Open Mic</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <MicOff className="h-3 w-3" aria-hidden="true" />
                    <span>Push-to-Talk</span>
                  </span>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Bottom Split: Radar Scope + Live Breach Lobbies */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Animated Tactical Radar Scope (5 cols) */}
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-cyan-300">
                Command Bunker · Live Proximity Scan
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                &lt;10s Tactical Ping Radar
              </h2>
            </div>
            <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
              {displayPings.length} live
            </span>
          </div>

          <div className="relative mx-auto aspect-square w-full max-w-[260px]">
            <svg viewBox="0 0 260 260" className="h-full w-full" aria-hidden="true">
              <circle cx="130" cy="130" r="118" fill="#050912" stroke="rgba(34,211,238,0.28)" />
              <circle
                cx="130"
                cy="130"
                r="82"
                fill="none"
                stroke="rgba(34,211,238,0.16)"
                strokeDasharray="4 4"
              />
              <circle cx="130" cy="130" r="46" fill="none" stroke="rgba(34,211,238,0.16)" />
              <line x1="130" y1="12" x2="130" y2="248" stroke="rgba(255,255,255,0.07)" />
              <line x1="12" y1="130" x2="248" y2="130" stroke="rgba(255,255,255,0.07)" />
              <g
                className="animate-[spin_6s_linear_infinite]"
                style={{ transformOrigin: '130px 130px' }}
              >
                <path d="M130,130 L130,12 A118,118 0 0,1 213,47 Z" fill="rgba(34,211,238,0.16)" />
                <line x1="130" y1="130" x2="130" y2="12" stroke="#22D3EE" strokeWidth="1.75" />
              </g>
              {displayPings.map((p) => {
                const rad = (p.radarAngleDeg * Math.PI) / 180;
                const r = (p.radarRadiusPct / 100) * 104;
                const cx = 130 + Math.cos(rad) * r;
                const cy = 130 + Math.sin(rad) * r;
                return (
                  <g key={p.id}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r="6"
                      fill={p.joined ? '#34D399' : '#22D3EE'}
                      stroke="#050912"
                      strokeWidth="2"
                    />
                    <text
                      x={cx + 9}
                      y={cy + 3}
                      fill="#E2E8F0"
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {p.pingMs}ms
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <button
            type="button"
            onClick={onOpenFullRadar}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/18"
          >
            <Radio className="h-4 w-4" aria-hidden="true" />
            <span>Open Global Radar &amp; Broadcast Ping</span>
          </button>
        </div>

        {/* Right: Instant <10s Squad Queue Cards (7 cols) */}
        <div className="space-y-3.5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Active {club.gameTitle} Breach Lobbies
              </h3>
              <p className="text-xs text-slate-400">
                Join any live squad in one click — automatically opens a synced Squad Lobby chat.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {displayPings.map((ping) => (
              <motion.article
                key={ping.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-cyan-300">{ping.pingMs}ms</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-300">{ping.region}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-amber-300">Need {ping.neededRole}</span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400">{ping.expiresInSec}s cycle</span>
                  </div>
                  <h4 className="font-display text-base font-bold text-white">{ping.squadName}</h4>
                  <p className="flex items-center gap-1.5 text-xs text-slate-400">
                    <Mic className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span>
                      {ping.voiceStatus} · {ping.slotsFilled}/{ping.slotsTotal} operators · Host @
                      {ping.hostHandle}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  disabled={ping.joined}
                  onClick={() => onJoinPing(ping.id)}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold whitespace-nowrap shrink-0 ${
                    ping.joined
                      ? 'border border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
                      : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                  }`}
                >
                  {ping.joined ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Squad Joined</span>
                    </>
                  ) : (
                    <>
                      <Radio className="h-4 w-4" aria-hidden="true" />
                      <span>Join Squad (&lt;10s)</span>
                    </>
                  )}
                </button>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2A. STRATEGY / GUILD WORLD — TERRITORY WAR TABLE (SECTOR CONTROL & GARRISONS)
   ============================================================================ */
interface StrategyTerritoryWarTableProps {
  club: GameClub;
  sectors: TerritorySector[];
  onDeployGarrison: (sectorId: string) => void;
}

export function StrategyTerritoryWarTable({
  club,
  sectors,
  onDeployGarrison,
}: StrategyTerritoryWarTableProps) {
  const clubSectors = sectors.filter((s) => s.clubId === club.id);
  const displaySectors = clubSectors.length > 0 ? clubSectors : sectors;
  const totalYield = displaySectors.reduce((acc, s) => acc + s.dailyRepYield, 0);

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] font-semibold text-amber-300">
            Imperial Strategic Map · Live Siege Telemetry
          </p>
          <h2 className="mt-0.5 font-display text-lg font-bold text-white sm:text-xl">
            Territory War Table
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-amber-300 tabular-nums">
          <Swords className="h-3.5 w-3.5" aria-hidden="true" />
          <span>+{totalYield} REP / Day Total Yield</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {displaySectors.map((sector, idx) => {
          const statusColor =
            sector.status === 'Fortified'
              ? 'text-emerald-300 border-emerald-400/35 bg-emerald-400/10'
              : sector.status === 'Contested'
              ? 'text-amber-300 border-amber-400/35 bg-amber-400/10'
              : 'text-rose-300 border-rose-400/35 bg-rose-400/10';
          const barColor =
            sector.status === 'Fortified'
              ? 'bg-emerald-400'
              : sector.status === 'Contested'
              ? 'bg-amber-400'
              : 'bg-rose-400';

          return (
            <motion.article
              key={sector.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="font-bold text-slate-300">{sector.code}</span>
                  <span className={`rounded-md border px-2 py-0.5 font-semibold ${statusColor}`}>
                    {sector.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-white">{sector.name}</h3>
                  <p className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                    Siege Window: <span className="text-slate-200">{sector.siegeTimerLabel}</span>
                  </p>
                </div>

                {/* Sector Control Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                    <span className="text-slate-400">Sector Control</span>
                    <span className="font-bold text-white">{sector.controlPct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={false}
                      animate={{ width: `${sector.controlPct}%` }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className={`h-full rounded-full ${barColor}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 border-t border-white/8 pt-2.5 font-mono text-[11px] tabular-nums">
                  <div>
                    <span className="block text-slate-500">Daily Yield</span>
                    <span className="font-bold text-amber-300">+{sector.dailyRepYield} REP</span>
                  </div>
                  <div className="text-right">
                    <span className="block text-slate-500">Garrisons</span>
                    <span className="font-bold text-white">{sector.garrisons} Deployed</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={sector.controlPct >= 100}
                onClick={() => onDeployGarrison(sector.id)}
                className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap ${
                  sector.controlPct >= 100
                    ? 'border border-emerald-400/35 bg-emerald-400/15 text-emerald-200'
                    : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {sector.controlPct >= 100 ? 'Sector Secured (100%)' : 'Deploy Garrison (+6%)'}
                </span>
              </button>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

/* ============================================================================
   2B. STRATEGY / GUILD WORLD — EMBEDDED REP STAKING & CREW PROGRESSION HALL
   ============================================================================ */
interface StrategyRepCrewRoomProps {
  club: GameClub;
  posts: FeedPost[];
  availableRep: number;
  profile: UserProfileState;
  onVotePost: (postId: string, direction: Exclude<VoteDirection, null>) => void;
  onStakeRep: (postId: string, amount: number) => { ok: boolean; error?: string };
  onVerifyPostWin: (postId: string) => void;
  onClaimStake: (postId: string) => void;
  onRecruitReferral: () => void;
}

export function StrategyRepCrewRoom({
  club,
  posts,
  availableRep,
  profile,
  onVotePost,
  onStakeRep,
  onVerifyPostWin,
  onClaimStake,
  onRecruitReferral,
}: StrategyRepCrewRoomProps) {
  const crewProgress = evaluateCrewProgress(
    profile.referrals,
    profile.squadMatches,
    CREW_MILESTONES
  );
  const displayPosts = posts.slice(0, 3);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Reputation (REP) Staking Hall (7 cols) */}
      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold text-amber-300">
              Alliance Prediction &amp; Proof Economy
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              Reputation (REP) Staking Hall
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
            Balance: {availableRep} REP
          </span>
        </div>

        <div className="space-y-3.5">
          {displayPosts.map((post) => {
            const heat = calculateHeatScore(post.likes, post.dislikes, post.stakedPoolRep);
            const payout = calculateStakePayout(post.userStakedRep || 25, post.stakeMultiplier);
            return (
              <motion.article
                key={post.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                className="glass-card rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-slate-400">
                    <span className="font-semibold text-amber-300">{post.game}</span> · @
                    {post.authorHandle} · {post.createdAgo}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-fuchsia-300 tabular-nums">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Heat {heat}</span>
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-base font-bold text-white">{post.headline}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{post.body}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3">
                  <div className="flex items-center gap-2">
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
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      Pool {post.stakedPoolRep} REP · {post.stakeMultiplier}x
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {post.outcome === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onStakeRep(post.id, 25)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-amber-400 px-3 text-xs font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
                        >
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Stake 25 REP</span>
                        </button>
                        {post.userStakedRep > 0 && (
                          <button
                            type="button"
                            onClick={() => onVerifyPostWin(post.id)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-cyan-400/40 bg-cyan-400/12 px-3 text-xs font-semibold text-cyan-200 hover:bg-cyan-400/20 whitespace-nowrap"
                          >
                            <span>Verify Win</span>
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
      </div>

      {/* Right: Crew Progression & Referral Ranks (5 cols) */}
      <div className="space-y-4 lg:col-span-5">
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] font-semibold text-violet-300">
                {club.name} · Alliance Ladder
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                Crew Progression (Lv.{crewProgress.crewLevel})
              </h3>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
              {profile.referrals} Referrals
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Recruit alliance players to unlock VIP sponsor lounges and 0% Smart Escrow fees across
            the entire hub.
          </p>

          <div className="space-y-2.5">
            {CREW_MILESTONES.map((m) => {
              const unlocked = crewProgress.unlockedKeys.has(m.perkKey);
              return (
                <div
                  key={m.perkKey}
                  className={`rounded-2xl border p-3.5 ${
                    unlocked
                      ? 'border-emerald-400/35 bg-emerald-400/8'
                      : 'border-white/8 bg-[#060912]/90'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                    <span className={unlocked ? 'font-semibold text-emerald-300' : 'text-slate-400'}>
                      {unlocked ? 'Unlocked' : `${m.requiredReferrals} Referrals`}
                    </span>
                    <span className="text-slate-500">Lv.{m.level}</span>
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-white">{m.title}</p>
                  <p className="mt-0.5 text-xs text-slate-400">{m.perkSummary}</p>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRecruitReferral}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Recruit Alliance Member (+1 Referral)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. STREET / RACING WORLD — NEON GARAGE BAYS & TELEMETRY + MEETUPS + ESCROW
   ============================================================================ */
interface RacingPaddockExchangeRoomProps {
  club: GameClub;
  garageCars: GarageBayCar[];
  meetups: CrewMeetup[];
  listings: MarketListing[];
  onToggleStageCar: (carId: string) => void;
  onToggleMeetupRsvp: (meetupId: string) => void;
  onStartEscrow: (listing: MarketListing) => { ok: boolean; error?: string };
}

export function RacingPaddockExchangeRoom({
  club,
  garageCars,
  meetups,
  listings,
  onToggleStageCar,
  onToggleMeetupRsvp,
  onStartEscrow,
}: RacingPaddockExchangeRoomProps) {
  const clubCars = garageCars.filter((c) => c.clubId === club.id);
  const displayCars = clubCars.length > 0 ? clubCars : garageCars;

  const clubMeetups = meetups.filter((m) => m.clubId === club.id);
  const displayMeetups = clubMeetups.length > 0 ? clubMeetups : meetups.slice(0, 2);

  const clubListings = listings.filter((l) => l.genre === club.genre);
  const displayListings = clubListings.length > 0 ? clubListings : listings.slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Neon Garage Bays & Telemetry */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] font-semibold text-fuchsia-300">
              Dyno &amp; Aero Telemetry · Zero-Upload Spec Sheets
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-white sm:text-xl">
              Neon Garage Bays &amp; Telemetry
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cyan-300 tabular-nums">
            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {displayCars.filter((c) => c.stagedForRun).length}/{displayCars.length} Staged for
              Midnight Run
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {displayCars.map((car, idx) => (
            <motion.article
              key={car.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.05 }}
              whileHover={{ y: -2 }}
              className={`glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 ${
                car.stagedForRun ? 'border-fuchsia-400/45' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-fuchsia-300">
                      {car.specClass} · @{car.driverHandle}
                    </p>
                    <h3 className="font-display text-base font-bold text-white">
                      {car.chassisName}
                    </h3>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <span className="block text-[10px] text-slate-400">BEST LAP</span>
                    <span className="text-xs font-bold text-cyan-300">{car.bestLap}</span>
                  </div>
                </div>

                {/* Telemetry Bars */}
                <div className="space-y-2 font-mono text-[11px] tabular-nums">
                  <div>
                    <div className="flex justify-between text-slate-400">
                      <span>Power Output</span>
                      <span className="font-bold text-white">{car.powerHp} HP</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-fuchsia-400"
                        style={{ width: `${Math.min(100, Math.round((car.powerHp / 1100) * 100))}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-400">
                      <span>Corner Grip</span>
                      <span className="font-bold text-white">{car.gripRating}/100</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-cyan-400"
                        style={{ width: `${car.gripRating}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-slate-400">
                      <span>Drift Angle Control</span>
                      <span className="font-bold text-white">{car.driftRating}/100</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${car.driftRating}%` }}
                      />
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-400">{car.telemetryNote}</p>
              </div>

              <button
                type="button"
                onClick={() => onToggleStageCar(car.id)}
                className={`inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold whitespace-nowrap ${
                  car.stagedForRun
                    ? 'border border-emerald-400/40 bg-emerald-400/15 text-emerald-200'
                    : 'bg-fuchsia-500 text-slate-950 hover:bg-fuchsia-400'
                }`}
              >
                {car.stagedForRun ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Staged for Run</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Stage for Run</span>
                  </>
                )}
              </button>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Bottom Split: Crew Meetups + Paddock Smart Escrow Exchange */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Midnight Crew Meetups (6 cols) */}
        <div className="space-y-4 lg:col-span-6">
          <div>
            <p className="font-mono text-[11px] font-semibold text-fuchsia-300">
              Neon Midnight Paddock · Live Schedule
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              Crew Meetups &amp; Convoy Runs
            </h2>
          </div>

          <div className="space-y-3.5">
            {displayMeetups.map((meetup) => (
              <motion.article
                key={meetup.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                className="glass-card rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="flex items-center gap-1.5 font-mono text-xs text-fuchsia-300">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{meetup.timeLabel}</span>
                    </p>
                    <h3 className="font-display text-base font-bold text-white">{meetup.title}</h3>
                    <p className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                      <span>{meetup.locationLabel}</span>
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-200 tabular-nums shrink-0">
                    <Users className="mr-1 inline h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                    {meetup.attendees}/{meetup.capacity}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">{meetup.highlightNote}</p>

                <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-3">
                  <span className="text-xs text-slate-400">Hosted by @{meetup.hostHandle}</span>
                  <button
                    type="button"
                    onClick={() => onToggleMeetupRsvp(meetup.id)}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold whitespace-nowrap ${
                      meetup.rsvped
                        ? 'border border-emerald-400/40 bg-emerald-400/15 text-emerald-200'
                        : 'bg-fuchsia-500 text-slate-950 hover:bg-fuchsia-400'
                    }`}
                  >
                    {meetup.rsvped ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Checked In</span>
                      </>
                    ) : (
                      <span>RSVP to Meetup</span>
                    )}
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* Right: Paddock Item & Account Exchange via Smart Escrow (6 cols) */}
        <div className="space-y-4 lg:col-span-6">
          <div>
            <p className="font-mono text-[11px] font-semibold text-cyan-300">
              Zero-Upload Verified Metadata · Smart Escrow Protected
            </p>
            <h2 className="font-display text-xl font-bold text-white">
              Paddock Account &amp; Garage Exchange
            </h2>
          </div>

          <div className="space-y-3.5">
            {displayListings.map((listing) => (
              <motion.article
                key={listing.id}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.16 }}
                className="glass-card overflow-hidden rounded-2xl"
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="h-32 w-full shrink-0 bg-slate-900 sm:h-auto sm:w-36">
                    <img
                      src={listing.previewImage}
                      alt={listing.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-cyan-300">
                          {listing.category} · {listing.tradeMode}
                        </span>
                        <span className="text-sm font-bold text-white">{listing.priceUsdc} USDC</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-white">{listing.title}</h3>
                      <p className="text-xs text-slate-400">
                        Seller @{listing.sellerHandle} · {listing.specs.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <a
                        href={listing.externalPreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-white"
                      >
                        <span>Inspect URL</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onStartEscrow(listing)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-fuchsia-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-fuchsia-400 whitespace-nowrap"
                      >
                        {listing.tradeMode === 'Timed Rental' ? (
                          <>
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Rent via Escrow</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Buy via Escrow</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
