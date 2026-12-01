import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Check,
  CircleDot,
  Compass,
  Crosshair,
  Crown,
  Flame,
  Gauge,
  Handshake,
  MessageSquare,
  Mic,
  MicOff,
  Plus,
  Shield,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type {
  AccentKey,
  ClubEventItem,
  ClubZoneId,
  CommandStaffSeatId,
  CoreClubBaseKey,
  DirectoryMember,
  GameClub,
  GameGenre,
  SponsorDeal,
  VoiceParticipant,
} from '../types/hub';
import {
  CORE_CLUB_BASES,
  getPortraitForHandle,
  getRoleSpecsForBaseOrGenre,
  inferGenreFromGameTitle,
} from '../utils/hubLogic';
import { ApiErrorBanner, SpatialEmptyCard, SpatialLoadingSkeleton } from './AsyncStateViews';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface UniversalClubsViewProps {
  clubs: GameClub[];
  sponsorDeals: SponsorDeal[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  selectedClubId: string | null;
  onSelectClub: (clubId: string | null) => void;
  directory: DirectoryMember[];
  voiceParticipants: VoiceParticipant[];
  activeVoiceRoomId: string | null;
  voiceMuted: boolean;
  onToggleVoiceRoom: (roomId: string) => void;
  onToggleVoiceMute: () => void;
  onCreateClub: (payload: {
    name: string;
    tag: string;
    gameTitle: string;
    genre: GameGenre;
    baseKey?: CoreClubBaseKey;
    region: string;
    accentKey: AccentKey;
    description: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onOpenClubChat: (chatGroupId: string) => void;
  onSwapPlayerRole: (clubId: string, playerId: string, targetRoleCode: string) => Promise<void> | void;
  onAddRosterMember: (
    clubId: string,
    handle: string,
    roleCode: string
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onAppointStaff: (
    clubId: string,
    seatId: CommandStaffSeatId,
    holderHandle: string
  ) => Promise<void> | void;
  onToggleJoinEvent: (clubId: string, eventId: string) => Promise<void> | void;
  onLaunchEvent: (
    clubId: string,
    payload: {
      title: string;
      kind: ClubEventItem['kind'];
      prizeLabel: string;
      spotsTotal: number;
      startsIn: string;
    }
  ) => Promise<{ ok: boolean; error?: string }> | void;
  onProposeSponsor: (
    clubId: string,
    payload: {
      brandName: string;
      tagline: string;
      dealType: SponsorDeal['dealType'];
      amountUsdc: number;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  onSignSponsor: (clubId: string, dealId: string) => Promise<void> | void;
}

const BASE_ICONS: Record<CoreClubBaseKey, typeof Trophy> = {
  football: Trophy,
  basketball: CircleDot,
  shooter: Crosshair,
  strategy: Shield,
  coop: Users,
  'stories-rpg': Sparkles,
  'open-world': Flame,
  racing: Gauge,
};

const BASE_TONES: Record<CoreClubBaseKey, Photo3DTone> = {
  football: 'emerald',
  basketball: 'gold',
  shooter: 'cyan',
  strategy: 'gold',
  coop: 'emerald',
  'stories-rpg': 'violet',
  'open-world': 'magenta',
  racing: 'magenta',
};

const ACCENT_ORBS: Array<{ key: AccentKey; label: string; photoSrc: string; tone: Photo3DTone }> = [
  { key: 'magenta', label: 'Magenta', photoSrc: ASSETS.neonSyndicate, tone: 'magenta' },
  { key: 'cyan', label: 'Cyan', photoSrc: ASSETS.veloxArena, tone: 'cyan' },
  { key: 'gold', label: 'Gold', photoSrc: ASSETS.basketballArena, tone: 'gold' },
  { key: 'emerald', label: 'Emerald', photoSrc: ASSETS.strikerPitch, tone: 'emerald' },
  { key: 'violet', label: 'Violet', photoSrc: ASSETS.mobaArcane, tone: 'violet' },
  { key: 'crimson', label: 'Crimson', photoSrc: ASSETS.nightGarage, tone: 'magenta' },
];

const EVENT_KIND_SPECS: Array<{
  kind: ClubEventItem['kind'];
  photoSrc: string;
  tone: Photo3DTone;
}> = [
  { kind: 'Tournament', photoSrc: ASSETS.strikerPitch, tone: 'gold' },
  { kind: 'Tryout', photoSrc: ASSETS.veloxArena, tone: 'cyan' },
  { kind: 'Ranked Scrim', photoSrc: ASSETS.tacticalBunker, tone: 'emerald' },
  { kind: 'Heist', photoSrc: ASSETS.neonSyndicate, tone: 'magenta' },
];

const STAFF_BACKDROPS: Record<CommandStaffSeatId, { photoSrc: string; tone: Photo3DTone }> = {
  manager: { photoSrc: ASSETS.stadiumVip, tone: 'gold' },
  assistant: { photoSrc: ASSETS.tacticalBunker, tone: 'cyan' },
  coach: { photoSrc: ASSETS.analystDesk, tone: 'emerald' },
  scout: { photoSrc: ASSETS.veloxArena, tone: 'violet' },
  captain: { photoSrc: ASSETS.warRoomCitadel, tone: 'magenta' },
};

export function UniversalClubsView({
  clubs,
  sponsorDeals,
  loading = false,
  error = null,
  onRetry,
  selectedClubId,
  onSelectClub,
  directory,
  voiceParticipants,
  activeVoiceRoomId,
  voiceMuted,
  onToggleVoiceRoom,
  onToggleVoiceMute,
  onCreateClub,
  onOpenClubChat,
  onSwapPlayerRole,
  onAddRosterMember,
  onAppointStaff,
  onToggleJoinEvent,
  onLaunchEvent,
  onProposeSponsor,
  onSignSponsor,
}: UniversalClubsViewProps) {
  const [baseFilter, setBaseFilter] = useState<'all' | CoreClubBaseKey>('all');
  const [activeZone, setActiveZone] = useState<ClubZoneId>('roles');
  const [selectedRoleCode, setSelectedRoleCode] = useState<string | null>(null);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [activeStaffSeat, setActiveStaffSeat] = useState<CommandStaffSeatId | null>(null);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddRosterModal, setShowAddRosterModal] = useState(false);
  const [showLaunchEventModal, setShowLaunchEventModal] = useState(false);
  const [showSponsorModal, setShowSponsorModal] = useState(false);

  // Create Club Form
  const [selectedBaseKey, setSelectedBaseKey] = useState<CoreClubBaseKey | undefined>('football');
  const [newGameTitle, setNewGameTitle] = useState('');
  const [newClubName, setNewClubName] = useState('');
  const [newClubTag, setNewClubTag] = useState('');
  const [newGenre, setNewGenre] = useState<GameGenre>('football-sports');
  const [newRegion, setNewRegion] = useState('EU-West');
  const [newAccent, setNewAccent] = useState<AccentKey>('magenta');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creatingClub, setCreatingClub] = useState(false);

  // Add Roster Member Form
  const [rosterHandle, setRosterHandle] = useState('');
  const [rosterRoleCode, setRosterRoleCode] = useState('');
  const [rosterError, setRosterError] = useState<string | null>(null);

  // Launch Event Form
  const [eventTitle, setEventTitle] = useState('');
  const [eventKind, setEventKind] = useState<ClubEventItem['kind']>('Tournament');
  const [eventPrize, setEventPrize] = useState('$1,000');
  const [eventSpots, setEventSpots] = useState('12');
  const [eventStartsIn, setEventStartsIn] = useState('30m');
  const [eventError, setEventError] = useState<string | null>(null);

  // Propose Sponsor Deal Form
  const [sponsorBrand, setSponsorBrand] = useState('');
  const [sponsorTagline, setSponsorTagline] = useState('');
  const [sponsorType, setSponsorType] = useState<SponsorDeal['dealType']>('Prize Pool Funding');
  const [sponsorAmount, setSponsorAmount] = useState('2500');
  const [sponsorError, setSponsorError] = useState<string | null>(null);
  const [submittingSponsor, setSubmittingSponsor] = useState(false);

  const activeClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) ?? null,
    [clubs, selectedClubId]
  );

  useEffect(() => {
    setActiveZone('roles');
    setSelectedRoleCode(null);
    setSelectedPlayerId(null);
    setActiveStaffSeat(null);
    setShowAddRosterModal(false);
    setShowLaunchEventModal(false);
    setShowSponsorModal(false);
  }, [selectedClubId]);

  useEffect(() => {
    const anyModal =
      showCreateModal || showAddRosterModal || showLaunchEventModal || showSponsorModal;
    if (!anyModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setShowAddRosterModal(false);
        setShowLaunchEventModal(false);
        setShowSponsorModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCreateModal, showAddRosterModal, showLaunchEventModal, showSponsorModal]);

  const filteredBases = useMemo(
    () =>
      baseFilter === 'all'
        ? CORE_CLUB_BASES
        : CORE_CLUB_BASES.filter((b) => b.key === baseFilter),
    [baseFilter]
  );

  const primaryClubByBase = useMemo(() => {
    const map = new Map<CoreClubBaseKey, GameClub>();
    for (const c of clubs) {
      if (c.baseKey && !map.has(c.baseKey)) {
        map.set(c.baseKey, c);
      }
    }
    return map;
  }, [clubs]);

  const extraClubs = useMemo(() => {
    const primaryIds = new Set(Array.from(primaryClubByBase.values()).map((c) => c.id));
    return clubs.filter(
      (c) => !primaryIds.has(c.id) && (baseFilter === 'all' || c.baseKey === baseFilter)
    );
  }, [clubs, primaryClubByBase, baseFilter]);

  const openCreatorForBase = (baseKey: CoreClubBaseKey) => {
    const base = CORE_CLUB_BASES.find((b) => b.key === baseKey);
    if (base) {
      setSelectedBaseKey(base.key);
      setNewGenre(base.genre);
      setNewAccent(base.accentKey);
      setNewGameTitle(base.subtitle);
      setNewClubName('');
      setNewClubTag('');
    }
    setCreateError(null);
    setShowCreateModal(true);
  };

  const handleSelectBaseTemplate = (baseKey: CoreClubBaseKey) => {
    const base = CORE_CLUB_BASES.find((b) => b.key === baseKey);
    if (!base) return;
    setSelectedBaseKey(base.key);
    setNewGenre(base.genre);
    setNewAccent(base.accentKey);
    if (!newGameTitle.trim()) {
      setNewGameTitle(base.subtitle);
    }
  };

  const handleCreateClubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newGameTitle.trim().length < 2) {
      setCreateError('Enter any game title (2+ chars).');
      return;
    }
    if (newClubName.trim().length < 3) {
      setCreateError('Enter a club name (3+ chars).');
      return;
    }
    const cleanTag = newClubTag
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    if (cleanTag.length < 2) {
      setCreateError('Enter a 2–4 character tag.');
      return;
    }

    setCreatingClub(true);
    const res = await onCreateClub({
      name: newClubName.trim(),
      tag: cleanTag,
      gameTitle: newGameTitle.trim(),
      genre: newGenre,
      baseKey: selectedBaseKey,
      region: newRegion,
      accentKey: newAccent,
      description: `${newGameTitle.trim()} Club`,
    });
    setCreatingClub(false);

    if (!res.ok) {
      setCreateError(res.error ?? 'Could not create club.');
      return;
    }

    setNewGameTitle('');
    setNewClubName('');
    setNewClubTag('');
    setCreateError(null);
    setShowCreateModal(false);
  };

  /* ==========================================================================
     VIEW B: INSIDE EVERY CLUB — 3 PHOTO-BACKED 3D ZONES (ROLES | STAFF | EVENTS)
     ========================================================================== */
  if (activeClub) {
    const activeRoleSpecs = activeClub.roleSpecs;

    const handleTapRoleTile = (roleCode: string) => {
      if (selectedPlayerId) {
        onSwapPlayerRole(activeClub.id, selectedPlayerId, roleCode);
        setSelectedPlayerId(null);
        setSelectedRoleCode(null);
        return;
      }
      if (selectedRoleCode && selectedRoleCode !== roleCode) {
        const holder = activeClub.roster.find((p) => p.position === selectedRoleCode);
        if (holder) {
          onSwapPlayerRole(activeClub.id, holder.id, roleCode);
          setSelectedRoleCode(null);
          return;
        }
      }
      setSelectedRoleCode((prev) => (prev === roleCode ? null : roleCode));
    };

    const handleTapPlayerCard = (playerId: string) => {
      if (selectedRoleCode) {
        onSwapPlayerRole(activeClub.id, playerId, selectedRoleCode);
        setSelectedRoleCode(null);
        setSelectedPlayerId(null);
        return;
      }
      if (selectedPlayerId && selectedPlayerId !== playerId) {
        const targetPlayer = activeClub.roster.find((p) => p.id === playerId);
        if (targetPlayer) {
          onSwapPlayerRole(activeClub.id, selectedPlayerId, targetPlayer.position);
          setSelectedPlayerId(null);
          return;
        }
      }
      setSelectedPlayerId((prev) => (prev === playerId ? null : playerId));
    };

    const handleAddRosterSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const clean = rosterHandle.trim().replace(/^@/, '');
      if (clean.length < 2) {
        setRosterError('Enter a handle (2+ chars).');
        return;
      }
      const chosenRole = rosterRoleCode || activeRoleSpecs[0]?.code || 'FLEX';
      const res = await onAddRosterMember(activeClub.id, clean, chosenRole);
      if (res && !res.ok) {
        setRosterError(res.error ?? 'Failed to add player.');
        return;
      }
      setRosterHandle('');
      setRosterError(null);
      setShowAddRosterModal(false);
    };

    const handleLaunchEventSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (eventTitle.trim().length < 3) {
        setEventError('Enter an event title (3+ chars).');
        return;
      }
      const res = await onLaunchEvent(activeClub.id, {
        title: eventTitle.trim(),
        kind: eventKind,
        prizeLabel: eventPrize.trim() || '500 REP',
        spotsTotal: Math.max(2, Number(eventSpots) || 10),
        startsIn: eventStartsIn.trim() || '30m',
      });
      if (res && !res.ok) {
        setEventError(res.error ?? 'Failed to launch event.');
        return;
      }
      setEventTitle('');
      setEventError(null);
      setShowLaunchEventModal(false);
    };

    const handleProposeSponsorSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (sponsorBrand.trim().length < 2) {
        setSponsorError('Enter a sponsor brand name.');
        return;
      }
      const amt = Number(sponsorAmount);
      if (!Number.isFinite(amt) || amt <= 0) {
        setSponsorError('Enter a positive USDC milestone amount.');
        return;
      }
      setSubmittingSponsor(true);
      const res = await onProposeSponsor(activeClub.id, {
        brandName: sponsorBrand.trim(),
        tagline: sponsorTagline.trim() || `${activeClub.name} Official Partner`,
        dealType: sponsorType,
        amountUsdc: amt,
      });
      setSubmittingSponsor(false);
      if (!res.ok) {
        setSponsorError(res.error ?? 'Could not propose sponsor deal.');
        return;
      }
      setSponsorBrand('');
      setSponsorTagline('');
      setSponsorAmount('2500');
      setSponsorError(null);
      setShowSponsorModal(false);
    };

    const staffCandidates = Array.from(
      new Set([
        ...activeClub.roster.map((r) => r.handle),
        ...directory.map((d) => d.handle),
      ])
    );

    const clubSponsorDeals = sponsorDeals.filter((d) => d.clubId === activeClub.id);
    const clubVoiceRoomId = `club-${activeClub.id}`;
    const inClubVoice = activeVoiceRoomId === clubVoiceRoomId;
    const roomVoicePeers = voiceParticipants.filter((p) => p.roomId === clubVoiceRoomId);

    const zones: Array<{
      id: ClubZoneId;
      label: string;
      count: number;
      icon: typeof Zap;
      orbColor: string;
      tone: Photo3DTone;
      photoSrc: string;
    }> = [
      {
        id: 'roles',
        label: 'Roles',
        count: activeClub.roster.length,
        icon: Zap,
        orbColor: 'text-cyan-300',
        tone: 'cyan',
        photoSrc: activeClub.theme.heroBackdrop,
      },
      {
        id: 'staff',
        label: 'Staff',
        count: activeClub.commandStaff.filter((s) => Boolean(s.holderHandle)).length,
        icon: Crown,
        orbColor: 'text-amber-300',
        tone: 'gold',
        photoSrc: ASSETS.stadiumVip,
      },
      {
        id: 'events',
        label: 'Events',
        count: activeClub.events.length,
        icon: Trophy,
        orbColor: 'text-fuchsia-300',
        tone: 'magenta',
        photoSrc: activeClub.theme.secondaryBackdrop,
      },
      {
        id: 'sponsors',
        label: 'Sponsors',
        count: clubSponsorDeals.length,
        icon: Handshake,
        orbColor: 'text-emerald-300',
        tone: 'emerald',
        photoSrc: ASSETS.vanguardBundle,
      },
    ];

    return (
      <div className="space-y-5">
        {error && onRetry && <ApiErrorBanner message={error} onRetry={onRetry} />}

        {/* Cinematic Live GIF-Motion Club Header + Live Voice Room Strip */}
        <section className="relative overflow-hidden rounded-[28px] border border-white/15 bg-[#070B14] shadow-2xl">
          <div className="absolute inset-0 overflow-hidden">
            <img
              src={activeClub.theme.heroBackdrop}
              alt={activeClub.name}
              referrerPolicy="no-referrer"
              className="gif-motion-bg h-full w-full object-cover opacity-58"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050811] via-[#050811]/72 to-[#050811]/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050811] via-transparent to-transparent" />
          </div>

          <div className="relative space-y-5 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Photo3DButton
                photoSrc={activeClub.theme.secondaryBackdrop}
                tone="neutral"
                onClick={() => onSelectClub(null)}
                className="min-h-[42px] rounded-2xl px-3.5 text-white whitespace-nowrap"
              >
                <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                  <ArrowLeft className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                </span>
                <span className="font-display text-xs font-bold">Clubs</span>
              </Photo3DButton>

              <div className="flex items-center gap-2">
                <Photo3DButton
                  photoSrc={ASSETS.veloxArena}
                  tone={inClubVoice ? 'emerald' : 'cyan'}
                  active={inClubVoice}
                  onClick={() => onToggleVoiceRoom(clubVoiceRoomId)}
                  className="min-h-[42px] rounded-2xl px-3.5 text-white whitespace-nowrap"
                >
                  <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                    <Volume2
                      className={`h-3.5 w-3.5 ${inClubVoice ? 'text-emerald-300' : 'text-cyan-300'}`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="font-display text-xs font-bold">
                    {inClubVoice ? `Voice Live (${roomVoicePeers.length})` : 'Join Voice'}
                  </span>
                </Photo3DButton>

                {inClubVoice && (
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone={voiceMuted ? 'magenta' : 'emerald'}
                    active
                    onClick={onToggleVoiceMute}
                    aria-label={voiceMuted ? 'Unmute microphone' : 'Mute microphone'}
                    className="h-[42px] w-[42px] rounded-2xl text-white"
                  >
                    {voiceMuted ? (
                      <MicOff className="h-4 w-4 text-rose-300" aria-hidden="true" />
                    ) : (
                      <Mic className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                    )}
                  </Photo3DButton>
                )}

                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="magenta"
                  active
                  onClick={() => onOpenClubChat(activeClub.chatGroupId)}
                  className="min-h-[42px] rounded-2xl px-3.5 text-white whitespace-nowrap"
                >
                  <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                    <MessageSquare className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                  </span>
                  <span className="font-display text-xs font-bold">Comms</span>
                </Photo3DButton>
              </div>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <p className={`font-mono text-xs font-semibold ${activeClub.theme.accentTextClass}`}>
                  {activeClub.baseLabel ?? activeClub.gameTitle} · {activeClub.region}
                </p>
                <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  [{activeClub.tag}] {activeClub.name}
                </h1>
              </div>

              <div className="flex items-center gap-5 font-mono tabular-nums">
                <div>
                  <span className="block text-[10px] text-slate-400">Vault</span>
                  <span className="text-base font-bold text-white sm:text-lg">
                    ${activeClub.treasuryUsdc.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Pool</span>
                  <span className={`text-base font-bold sm:text-lg ${activeClub.theme.accentTextClass}`}>
                    ${activeClub.prizePoolUsdc.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Squad</span>
                  <span className="text-base font-bold text-white sm:text-lg">
                    {activeClub.roster.length}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Live Voice Room Participants Bar (WS /api/signaling) */}
            {roomVoicePeers.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Live Voice Room
                </span>
                {roomVoicePeers.map((vp) => (
                  <div
                    key={vp.peerId}
                    className={`flex items-center gap-2 rounded-2xl border px-2.5 py-1 text-xs ${
                      vp.speaking && !vp.muted
                        ? 'border-emerald-400/70 bg-emerald-500/15 text-white'
                        : 'border-white/15 bg-black/45 text-slate-200'
                    }`}
                  >
                    <img
                      src={getPortraitForHandle(vp.handle)}
                      alt={vp.handle}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full border border-white/30 object-cover"
                    />
                    <span className="font-display font-bold">@{vp.handle}</span>
                    {vp.muted ? (
                      <MicOff className="h-3 w-3 text-rose-300" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 4 PHOTO-BACKED 3D ZONE BUTTONS: ROLES · STAFF · EVENTS · SPONSORS */}
        <div
          role="tablist"
          aria-label="Club 3D Zones"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5"
        >
          {zones.map((z, idx) => {
            const Icon = z.icon;
            const selected = activeZone === z.id;
            return (
              <Photo3DButton
                key={z.id}
                role="tab"
                aria-selected={selected}
                photoSrc={z.photoSrc}
                tone={z.tone}
                active={selected}
                scrim="light"
                style={{ animationDelay: `${idx * 45}ms` }}
                onClick={() => setActiveZone(z.id)}
                className="anim-top min-h-[68px] rounded-2xl px-3 py-2.5 sm:px-4"
              >
                <span className="flex w-full items-center justify-center gap-2.5 sm:justify-start">
                  <span className="apple-3d-orb flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                    <Icon className={`h-4 w-4 ${z.orbColor}`} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 text-left">
                    <span className="block font-display text-sm font-bold leading-tight text-white">
                      {z.label}
                    </span>
                    <span className="block font-mono text-[11px] font-bold text-slate-200 tabular-nums">
                      {z.count}
                    </span>
                  </span>
                </span>
              </Photo3DButton>
            );
          })}
        </div>

        {/* ================================================================
            ZONE 1: ROLES & ROSTER (1-TAP ASSIGN / SWAP WITH REAL PORTRAITS)
            ================================================================ */}
        {activeZone === 'roles' && (
          <div className="space-y-5">
            {(selectedRoleCode || selectedPlayerId) && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-cyan-400/45 bg-cyan-500/14 px-4 py-2.5 text-xs text-cyan-100">
                <span className="flex items-center gap-2 font-semibold">
                  <ArrowLeftRight className="h-4 w-4 text-cyan-300 shrink-0" aria-hidden="true" />
                  {selectedRoleCode
                    ? `${selectedRoleCode} selected · tap player or role`
                    : `@${activeClub.roster.find((p) => p.id === selectedPlayerId)?.handle ?? 'Player'} · tap role`}
                </span>
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="cyan"
                  onClick={() => {
                    setSelectedRoleCode(null);
                    setSelectedPlayerId(null);
                  }}
                  className="min-h-[34px] rounded-xl px-3 text-[11px] font-bold text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </Photo3DButton>
              </div>
            )}

            {/* 4 Big 3D GIF-Motion Role Tiles */}
            <section aria-label="Club Role Tiles" className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
              {activeRoleSpecs.map((spec, idx) => {
                const assignedPlayer = activeClub.roster.find((p) => p.position === spec.code);
                const isSelected = selectedRoleCode === spec.code;
                return (
                  <Photo3DButton
                    key={spec.code}
                    data-testid={`role-tile-${spec.code}`}
                    photoSrc={spec.backdrop}
                    tone="cyan"
                    active={isSelected}
                    scrim="light"
                    style={{ animationDelay: `${idx * 55}ms` }}
                    onClick={() => handleTapRoleTile(spec.code)}
                    className="anim-left min-h-[164px] w-full rounded-3xl p-4 text-left sm:min-h-[184px]"
                  >
                    <span className="flex h-full w-full flex-col justify-between">
                      <span className="flex items-center justify-between gap-2">
                        <span className="apple-3d-orb inline-flex h-10 min-w-[46px] items-center justify-center rounded-xl px-2.5 font-mono text-xs font-extrabold text-white">
                          {spec.code}
                        </span>
                        {assignedPlayer && (
                          <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-cyan-300/70 shadow-lg">
                            <img
                              src={getPortraitForHandle(assignedPlayer.handle)}
                              alt={assignedPlayer.handle}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </span>
                        )}
                      </span>

                      <span className="space-y-0.5 text-left">
                        <span className="block font-mono text-[11px] font-semibold text-cyan-200">
                          {spec.label}
                        </span>
                        <span className="block truncate font-display text-base font-bold text-white sm:text-lg">
                          {assignedPlayer ? `@${assignedPlayer.handle}` : 'Open'}
                        </span>
                      </span>
                    </span>
                  </Photo3DButton>
                );
              })}
            </section>

            {/* Real Portrait Player Cards + Photo-Backed + Player Button */}
            <section aria-label="Tactical Roster" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-white sm:text-lg">
                  Squad ({activeClub.roster.length})
                </h2>
                <Photo3DButton
                  photoSrc={activeClub.theme.secondaryBackdrop}
                  tone="cyan"
                  active
                  onClick={() => {
                    setRosterRoleCode(activeRoleSpecs[0]?.code ?? '');
                    setRosterError(null);
                    setShowAddRosterModal(true);
                  }}
                  className="min-h-[42px] rounded-2xl px-3.5 text-white whitespace-nowrap"
                >
                  <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                    <UserPlus className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  </span>
                  <span className="font-display text-xs font-bold">+ Player</span>
                </Photo3DButton>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {activeClub.roster.map((player, idx) => {
                  const isPicked = selectedPlayerId === player.id;
                  const portrait = getPortraitForHandle(player.handle);
                  return (
                    <Photo3DButton
                      key={player.id}
                      data-testid={`roster-player-${player.handle}`}
                      photoSrc={activeClub.theme.secondaryBackdrop}
                      tone="magenta"
                      active={isPicked}
                      scrim="deep"
                      style={{ animationDelay: `${idx * 45}ms` }}
                      onClick={() => handleTapPlayerCard(player.id)}
                      className="anim-top min-h-[76px] w-full rounded-2xl p-3 text-left"
                    >
                      <span className="flex w-full items-center gap-3">
                        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-white/30 shadow-lg">
                          <img
                            src={portrait}
                            alt={player.handle}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 rounded-full border border-[#070B15] bg-emerald-400" />
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block truncate font-display text-sm font-bold text-white">
                            @{player.handle}
                          </span>
                          <span className="mt-0.5 flex items-center gap-2 font-mono text-[11px]">
                            <span className={`font-bold ${activeClub.theme.accentTextClass}`}>
                              {player.position}
                            </span>
                            <span className="text-slate-300 tabular-nums">{player.ovr}</span>
                          </span>
                        </span>
                      </span>
                    </Photo3DButton>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================================================================
            ZONE 2: COMMAND STAFF (5 PHOTO-BACKED 3D PORTRAIT SEATS)
            ================================================================ */}
        {activeZone === 'staff' && (
          <div className="space-y-4">
            <section
              aria-label="Command Staff Seats"
              className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5"
            >
              {activeClub.commandStaff.map((seat, idx) => {
                const isSelected = activeStaffSeat === seat.seatId;
                const seatVisual = STAFF_BACKDROPS[seat.seatId] ?? STAFF_BACKDROPS.manager;
                const portrait = seat.holderHandle
                  ? getPortraitForHandle(seat.holderHandle)
                  : null;
                return (
                  <Photo3DButton
                    key={seat.seatId}
                    data-testid={`staff-seat-${seat.seatId}`}
                    photoSrc={seatVisual.photoSrc}
                    tone={seatVisual.tone}
                    active={isSelected}
                    scrim="medium"
                    style={{ animationDelay: `${idx * 50}ms` }}
                    onClick={() =>
                      setActiveStaffSeat((prev) => (prev === seat.seatId ? null : seat.seatId))
                    }
                    className="anim-left min-h-[162px] w-full rounded-3xl p-4"
                  >
                    <span className="flex flex-col items-center justify-center gap-2.5 text-center">
                      {portrait ? (
                        <span className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-amber-300/70 shadow-xl">
                          <img
                            src={portrait}
                            alt={seat.holderHandle ?? seat.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-[#070B15] bg-emerald-400" />
                        </span>
                      ) : (
                        <span className="apple-3d-orb flex h-16 w-16 items-center justify-center rounded-full">
                          <Plus className="h-6 w-6 text-amber-300" aria-hidden="true" />
                        </span>
                      )}
                      <span className="space-y-0.5">
                        <span className="block font-mono text-[11px] font-bold text-amber-300">
                          {seat.title}
                        </span>
                        <span className="block truncate font-display text-sm font-bold text-white">
                          {seat.holderHandle ? `@${seat.holderHandle}` : 'Appoint'}
                        </span>
                      </span>
                    </span>
                  </Photo3DButton>
                );
              })}
            </section>

            {/* 1-Tap Portrait Picker for Selected Command Staff Seat */}
            <AnimatePresence>
              {activeStaffSeat && (
                <motion.section
                  key={`staff-picker-${activeStaffSeat}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  aria-label="Appoint Command Staff Member"
                  className="glass-panel rounded-3xl border border-amber-400/35 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-white">
                      Appoint{' '}
                      <span className="text-amber-300">
                        {activeClub.commandStaff.find((s) => s.seatId === activeStaffSeat)?.title}
                      </span>
                    </p>
                    <Photo3DButton
                      photoSrc={ASSETS.stadiumVip}
                      tone="neutral"
                      onClick={() => setActiveStaffSeat(null)}
                      aria-label="Close staff picker"
                      className="h-9 w-9 rounded-xl text-white"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </Photo3DButton>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                    {staffCandidates.map((handle) => {
                      const currentHolder = activeClub.commandStaff.find(
                        (s) => s.seatId === activeStaffSeat
                      )?.holderHandle;
                      const isCurrent = currentHolder === handle;
                      return (
                        <Photo3DButton
                          key={handle}
                          photoSrc={ASSETS.stadiumVip}
                          tone="gold"
                          active={isCurrent}
                          scrim="deep"
                          onClick={() => {
                            onAppointStaff(activeClub.id, activeStaffSeat, handle);
                            setActiveStaffSeat(null);
                          }}
                          className="min-h-[52px] rounded-2xl px-3 py-2 text-left text-white"
                        >
                          <span className="flex w-full items-center gap-2.5">
                            <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-white/30">
                              <img
                                src={getPortraitForHandle(handle)}
                                alt={handle}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            </span>
                            <span className="truncate font-display text-xs font-bold">
                              @{handle}
                            </span>
                          </span>
                        </Photo3DButton>
                      );
                    })}
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* ================================================================
            ZONE 3: CLUB EVENTS (PHOTO-BACKED 3D EVENT CARDS & LAUNCHER)
            ================================================================ */}
        {activeZone === 'events' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Events ({activeClub.events.length})
              </h2>
              <Photo3DButton
                photoSrc={ASSETS.warRoomCitadel}
                tone="gold"
                active
                onClick={() => {
                  setEventError(null);
                  setShowLaunchEventModal(true);
                }}
                className="min-h-[42px] rounded-2xl px-4 text-white whitespace-nowrap"
              >
                <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                  <Plus className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                </span>
                <span className="font-display text-xs font-bold">+ Event</span>
              </Photo3DButton>
            </div>

            {activeClub.events.length === 0 ? (
              <SpatialEmptyCard
                title="No Scheduled Events"
                subtitle="Launch a tournament, ranked scrim, tryout, or heist for your squad."
                photoSrc={activeClub.theme.secondaryBackdrop}
                tone="gold"
                icon={<Trophy className="h-6 w-6 text-amber-300" aria-hidden="true" />}
                actionLabel="+ Launch Event"
                onAction={() => {
                  setEventError(null);
                  setShowLaunchEventModal(true);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeClub.events.map((ev, idx) => (
                  <article
                    key={ev.id}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className="apple-3d-btn anim-left relative overflow-hidden rounded-3xl"
                  >
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <img
                        src={ev.backdrop}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="gif-motion-bg h-full w-full object-cover opacity-52"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#050811] via-[#050811]/78 to-[#050811]/45" />
                    </div>

                    <div className="relative z-10 flex items-center justify-between gap-4 p-4 sm:p-5">
                      <div className="min-w-0 space-y-1">
                        <p className="font-mono text-[11px] font-bold text-amber-300">
                          {ev.kind} · {ev.startsIn}
                        </p>
                        <h3 className="truncate font-display text-base font-bold text-white sm:text-lg">
                          {ev.title}
                        </h3>
                        <p className="font-mono text-xs text-slate-200 tabular-nums">
                          {ev.prizeLabel} · {ev.spotsFilled}/{ev.spotsTotal}
                        </p>
                      </div>

                      <Photo3DButton
                        photoSrc={ev.backdrop}
                        tone={ev.joined ? 'emerald' : 'magenta'}
                        active
                        scrim="medium"
                        onClick={() => onToggleJoinEvent(activeClub.id, ev.id)}
                        className="min-h-[46px] shrink-0 rounded-2xl px-4 text-white whitespace-nowrap"
                      >
                        <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                          {ev.joined ? (
                            <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                          ) : (
                            <Trophy className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                          )}
                        </span>
                        <span className="font-display text-xs font-bold">
                          {ev.joined ? 'Joined' : 'Join'}
                        </span>
                      </Photo3DButton>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================================================================
            ZONE 4: SPONSORS & MILESTONES (POST /api/clubs/:id/sponsors)
            ================================================================ */}
        {activeZone === 'sponsors' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white sm:text-lg">
                Sponsors ({clubSponsorDeals.length})
              </h2>
              <Photo3DButton
                photoSrc={ASSETS.vanguardBundle}
                tone="emerald"
                active
                onClick={() => {
                  setSponsorError(null);
                  setShowSponsorModal(true);
                }}
                className="min-h-[42px] rounded-2xl px-4 text-white whitespace-nowrap"
              >
                <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
                  <Plus className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                </span>
                <span className="font-display text-xs font-bold">+ Sponsor</span>
              </Photo3DButton>
            </div>

            {clubSponsorDeals.length === 0 ? (
              <SpatialEmptyCard
                title="No Sponsor Deals Yet"
                subtitle="Propose and sign milestone-backed brand sponsorships. Signed milestones become claimable in Vault."
                photoSrc={ASSETS.vanguardBundle}
                tone="emerald"
                icon={<Handshake className="h-6 w-6 text-emerald-300" aria-hidden="true" />}
                actionLabel="+ Propose Sponsor"
                onAction={() => {
                  setSponsorError(null);
                  setShowSponsorModal(true);
                }}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {clubSponsorDeals.map((deal, idx) => (
                  <article
                    key={deal.id}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className="apple-3d-btn anim-left relative overflow-hidden rounded-3xl"
                  >
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <img
                        src={ASSETS.vanguardBundle}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="gif-motion-bg h-full w-full object-cover opacity-48"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#050811] via-[#050811]/82 to-[#050811]/45" />
                    </div>

                    <div className="relative z-10 flex items-center justify-between gap-4 p-4 sm:p-5">
                      <div className="min-w-0 space-y-1">
                        <p className="font-mono text-[11px] font-bold text-emerald-300">
                          {deal.dealType} · {deal.status}
                        </p>
                        <h3 className="truncate font-display text-base font-bold text-white sm:text-lg">
                          {deal.brandName}
                        </h3>
                        <p className="truncate text-xs text-slate-300">{deal.tagline}</p>
                        <p className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                          ${deal.amountUsdc.toLocaleString()} USDC
                        </p>
                      </div>

                      {deal.status === 'Pending Offer' ? (
                        <Photo3DButton
                          photoSrc={ASSETS.strikerPitch}
                          tone="emerald"
                          active
                          onClick={() => onSignSponsor(activeClub.id, deal.id)}
                          className="min-h-[46px] shrink-0 rounded-2xl px-4 text-white whitespace-nowrap"
                        >
                          <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                          <span className="font-display text-xs font-bold">Sign Deal</span>
                        </Photo3DButton>
                      ) : (
                        <span className="apple-3d-orb rounded-xl px-3 py-2 font-mono text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                          {deal.status === 'Claimable' ? 'Claim in Vault' : 'Claimed ✓'}
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODAL: ADD ROSTER PLAYER */}
        <AnimatePresence>
          {showAddRosterModal && (
            <motion.div
              key="add-roster-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddRosterModal(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-roster-title"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-cyan-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h2 id="add-roster-title" className="font-display text-lg font-bold text-white">
                    + Player
                  </h2>
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone="neutral"
                    onClick={() => setShowAddRosterModal(false)}
                    aria-label="Close Add Player modal"
                    className="h-9 w-9 rounded-xl text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Photo3DButton>
                </div>

                <form onSubmit={handleAddRosterSubmit} noValidate className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="roster-handle" className="block font-mono text-xs text-slate-300">
                      Handle
                    </label>
                    <input
                      id="roster-handle"
                      type="text"
                      value={rosterHandle}
                      onChange={(e) => {
                        setRosterHandle(e.target.value);
                        setRosterError(null);
                      }}
                      placeholder="@NovaAce"
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {activeRoleSpecs.map((spec) => (
                      <Photo3DButton
                        key={spec.code}
                        photoSrc={spec.backdrop}
                        tone="cyan"
                        active={rosterRoleCode === spec.code}
                        onClick={() => setRosterRoleCode(spec.code)}
                        className="min-h-[48px] rounded-2xl px-3 text-white"
                      >
                        <span className="font-mono text-xs font-extrabold">{spec.code}</span>
                        <span className="text-[11px] text-slate-200">{spec.label}</span>
                      </Photo3DButton>
                    ))}
                  </div>

                  {rosterError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {rosterError}
                    </p>
                  )}

                  <Photo3DButton
                    type="submit"
                    photoSrc={activeClub.theme.heroBackdrop}
                    tone="cyan"
                    active
                    className="min-h-[48px] w-full rounded-2xl text-white"
                  >
                    <UserPlus className="h-4 w-4 text-cyan-200" aria-hidden="true" />
                    <span className="font-display text-sm font-bold">Add to Squad</span>
                  </Photo3DButton>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL: LAUNCH CLUB EVENT */}
        <AnimatePresence>
          {showLaunchEventModal && (
            <motion.div
              key="launch-event-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLaunchEventModal(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="launch-event-title"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-amber-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h2 id="launch-event-title" className="font-display text-lg font-bold text-white">
                    + Club Event
                  </h2>
                  <Photo3DButton
                    photoSrc={ASSETS.warRoomCitadel}
                    tone="neutral"
                    onClick={() => setShowLaunchEventModal(false)}
                    aria-label="Close Launch Event modal"
                    className="h-9 w-9 rounded-xl text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Photo3DButton>
                </div>

                <form onSubmit={handleLaunchEventSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    {EVENT_KIND_SPECS.map((k) => (
                      <Photo3DButton
                        key={k.kind}
                        photoSrc={k.photoSrc}
                        tone={k.tone}
                        active={eventKind === k.kind}
                        onClick={() => setEventKind(k.kind)}
                        className="min-h-[44px] rounded-2xl px-3 text-xs font-bold text-white"
                      >
                        <span>{k.kind}</span>
                      </Photo3DButton>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="ev-title" className="block font-mono text-xs text-slate-300">
                      Title
                    </label>
                    <input
                      id="ev-title"
                      type="text"
                      value={eventTitle}
                      onChange={(e) => {
                        setEventTitle(e.target.value);
                        setEventError(null);
                      }}
                      placeholder="Friday Night Cup"
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="ev-prize" className="block font-mono text-[11px] text-slate-300">
                        Prize
                      </label>
                      <input
                        id="ev-prize"
                        type="text"
                        value={eventPrize}
                        onChange={(e) => setEventPrize(e.target.value)}
                        className="h-10 w-full rounded-xl border border-white/14 bg-[#050811] px-2.5 font-mono text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="ev-spots" className="block font-mono text-[11px] text-slate-300">
                        Spots
                      </label>
                      <input
                        id="ev-spots"
                        type="number"
                        min="2"
                        value={eventSpots}
                        onChange={(e) => setEventSpots(e.target.value)}
                        className="h-10 w-full rounded-xl border border-white/14 bg-[#050811] px-2.5 font-mono text-xs text-white focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="ev-start" className="block font-mono text-[11px] text-slate-300">
                        Starts
                      </label>
                      <input
                        id="ev-start"
                        type="text"
                        value={eventStartsIn}
                        onChange={(e) => setEventStartsIn(e.target.value)}
                        className="h-10 w-full rounded-xl border border-white/14 bg-[#050811] px-2.5 font-mono text-xs text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {eventError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {eventError}
                    </p>
                  )}

                  <Photo3DButton
                    type="submit"
                    photoSrc={ASSETS.warRoomCitadel}
                    tone="gold"
                    active
                    className="min-h-[48px] w-full rounded-2xl text-white"
                  >
                    <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                    <span className="font-display text-sm font-bold">Launch Event</span>
                  </Photo3DButton>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* MODAL: PROPOSE SPONSOR DEAL */}
        <AnimatePresence>
          {showSponsorModal && (
            <motion.div
              key="propose-sponsor-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSponsorModal(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="propose-sponsor-title"
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 24, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-emerald-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h2 id="propose-sponsor-title" className="font-display text-lg font-bold text-white">
                    + Sponsor Milestone
                  </h2>
                  <Photo3DButton
                    photoSrc={ASSETS.vanguardBundle}
                    tone="neutral"
                    onClick={() => setShowSponsorModal(false)}
                    aria-label="Close Sponsor modal"
                    className="h-9 w-9 rounded-xl text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Photo3DButton>
                </div>

                <form onSubmit={handleProposeSponsorSubmit} noValidate className="space-y-3.5">
                  <div className="space-y-1">
                    <label htmlFor="sp-brand" className="block font-mono text-xs text-slate-300">
                      Brand
                    </label>
                    <input
                      id="sp-brand"
                      type="text"
                      value={sponsorBrand}
                      onChange={(e) => {
                        setSponsorBrand(e.target.value);
                        setSponsorError(null);
                      }}
                      placeholder="HyperNova Gear"
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="sp-tagline" className="block font-mono text-xs text-slate-300">
                      Milestone / Tagline
                    </label>
                    <input
                      id="sp-tagline"
                      type="text"
                      value={sponsorTagline}
                      onChange={(e) => setSponsorTagline(e.target.value)}
                      placeholder="Season Cup Official Partner"
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label htmlFor="sp-type" className="block font-mono text-xs text-slate-300">
                        Deal Type
                      </label>
                      <select
                        id="sp-type"
                        value={sponsorType}
                        onChange={(e) =>
                          setSponsorType(e.target.value as SponsorDeal['dealType'])
                        }
                        className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-2.5 text-xs text-white focus:outline-none"
                      >
                        <option value="Prize Pool Funding">Prize Pool Funding</option>
                        <option value="Club Title Banner">Club Title Banner</option>
                        <option value="Matchday Kit Deal">Matchday Kit Deal</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="sp-amount" className="block font-mono text-xs text-slate-300">
                        USDC
                      </label>
                      <input
                        id="sp-amount"
                        type="number"
                        min="1"
                        value={sponsorAmount}
                        onChange={(e) => {
                          setSponsorAmount(e.target.value);
                          setSponsorError(null);
                        }}
                        className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 font-mono text-sm text-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {sponsorError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {sponsorError}
                    </p>
                  )}

                  <Photo3DButton
                    type="submit"
                    photoSrc={ASSETS.vanguardBundle}
                    tone="emerald"
                    active
                    disabled={submittingSponsor}
                    className="min-h-[48px] w-full rounded-2xl text-white"
                  >
                    <Handshake className="h-4 w-4 text-emerald-200" aria-hidden="true" />
                    <span className="font-display text-sm font-bold">
                      {submittingSponsor ? 'Submitting...' : 'Propose Deal'}
                    </span>
                  </Photo3DButton>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  /* ==========================================================================
     VIEW A: PHOTO-BACKED BASE FILTERS + 8 CORE BASES + UNIVERSAL "+ CLUB" TILE
     ========================================================================== */
  if (loading && clubs.length === 0 && !error) {
    return <SpatialLoadingSkeleton cards={6} />;
  }

  return (
    <div className="space-y-5">
      {error && onRetry && <ApiErrorBanner message={error} onRetry={onRetry} />}

      {/* Header Row with Photo-Backed 3D "+ Club" Trigger */}
      <section className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Clubs
          </h1>
          <p className="font-mono text-[11px] text-slate-400 tabular-nums">
            {clubs.length === 0
              ? '0 synced clubs · Select any of the 8 Core Bases to launch via API'
              : `${clubs.length} live club${clubs.length === 1 ? '' : 's'} synced`}
          </p>
        </div>
        <Photo3DButton
          photoSrc={ASSETS.neonSyndicate}
          tone="magenta"
          active
          scrim="light"
          onClick={() => {
            setCreateError(null);
            setShowCreateModal(true);
          }}
          className="min-h-[44px] rounded-2xl px-4 text-white whitespace-nowrap"
        >
          <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
            <Plus className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
          </span>
          <span className="font-display text-xs font-bold">+ Club</span>
        </Photo3DButton>
      </section>

      {/* 100% Photo-Backed 3D Base Filter Strip */}
      <section
        aria-label="Base Filters"
        className="flex items-center gap-2 overflow-x-auto pb-1.5"
      >
        <Photo3DButton
          photoSrc={ASSETS.neonSyndicate}
          tone="magenta"
          active={baseFilter === 'all'}
          scrim="light"
          onClick={() => setBaseFilter('all')}
          className="min-h-[42px] rounded-2xl px-3 text-white whitespace-nowrap shrink-0"
        >
          <span className="apple-3d-orb flex h-6 w-6 items-center justify-center rounded-lg">
            <Compass className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
          </span>
          <span className="font-display text-xs font-bold">All</span>
        </Photo3DButton>

        {CORE_CLUB_BASES.map((base) => {
          const Icon = BASE_ICONS[base.key];
          return (
            <Photo3DButton
              key={base.key}
              photoSrc={base.backdrop}
              tone={BASE_TONES[base.key]}
              active={baseFilter === base.key}
              scrim="light"
              onClick={() => setBaseFilter(base.key)}
              className="min-h-[42px] rounded-2xl px-3 text-white whitespace-nowrap shrink-0"
            >
              <span className="apple-3d-orb flex h-6 w-6 items-center justify-center rounded-lg">
                <Icon className="h-3.5 w-3.5 text-white" aria-hidden="true" />
              </span>
              <span className="font-display text-xs font-bold">{base.title}</span>
            </Photo3DButton>
          );
        })}
      </section>

      {/* Additional Synced Clubs Strip */}
      {extraClubs.length > 0 && (
        <section aria-label="Additional Synced Clubs" className="space-y-2.5">
          <p className="font-mono text-[11px] font-semibold text-fuchsia-300">
            More Clubs ({extraClubs.length})
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {extraClubs.map((club, idx) => (
              <Photo3DButton
                key={club.id}
                photoSrc={club.theme.heroBackdrop}
                tone="magenta"
                scrim="light"
                motionSpeed="slow"
                style={{ animationDelay: `${idx * 45}ms` }}
                onClick={() => onSelectClub(club.id)}
                className="anim-top min-h-[126px] w-full rounded-3xl p-3.5 text-left"
              >
                <span className="flex h-full w-full flex-col justify-between">
                  <span className="flex items-center justify-between">
                    <span className="apple-3d-orb rounded-xl px-2 py-1 font-mono text-[10px] font-bold text-fuchsia-200">
                      {club.tag}
                    </span>
                    <span className="font-mono text-[10px] text-slate-200 tabular-nums">
                      {club.roster.length}
                    </span>
                  </span>
                  <span className="text-left">
                    <span className="block truncate font-display text-sm font-bold text-white">
                      {club.name}
                    </span>
                    <span className="block truncate font-mono text-[10px] text-cyan-300">
                      {club.gameTitle}
                    </span>
                  </span>
                </span>
              </Photo3DButton>
            ))}
          </div>
        </section>
      )}

      {/* THE 8 CORE CLUB BASES (LIVE CLUB OR + LAUNCH TEMPLATE) + UNIVERSAL "+ CLUB" TILE */}
      <section
        aria-label="8 Core Club Bases and Universal Club Creator"
        className="grid grid-cols-2 gap-3.5 md:grid-cols-3 sm:gap-4"
      >
        {filteredBases.map((base, idx) => {
          const liveClub = primaryClubByBase.get(base.key);
          const Icon = BASE_ICONS[base.key] ?? Trophy;
          const previewRoles = liveClub
            ? liveClub.roleSpecs
            : getRoleSpecsForBaseOrGenre(base.genre, base.key);
          return (
            <Photo3DButton
              key={base.key}
              data-testid={`club-base-card-${base.key}`}
              photoSrc={liveClub ? liveClub.theme.heroBackdrop : base.backdrop}
              photoAlt={liveClub ? liveClub.name : base.title}
              tone={BASE_TONES[base.key]}
              active={Boolean(liveClub)}
              scrim="light"
              motionSpeed="slow"
              style={{ animationDelay: `${idx * 50}ms` }}
              onClick={() =>
                liveClub ? onSelectClub(liveClub.id) : openCreatorForBase(base.key)
              }
              className="anim-left min-h-[192px] w-full rounded-[26px] p-4 text-left sm:min-h-[222px] sm:p-5"
            >
              <span className="flex h-full w-full flex-col justify-between">
                <span className="flex items-start justify-between gap-2">
                  <span className="apple-3d-orb flex h-12 w-12 items-center justify-center rounded-2xl">
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white" aria-hidden="true" />
                  </span>
                  <span className="apple-3d-orb rounded-xl px-2.5 py-1 font-mono text-[10px] font-extrabold text-white tabular-nums">
                    {liveClub ? liveClub.tag : '+ Launch'}
                  </span>
                </span>

                <span className="space-y-1 text-left">
                  <span className="block font-display text-lg font-bold leading-tight text-white sm:text-xl">
                    {base.title}
                  </span>
                  <span className="block truncate text-xs text-slate-200">
                    {liveClub ? liveClub.name : base.subtitle}
                  </span>
                  <span className="block truncate font-mono text-[10px] font-bold tracking-wide text-cyan-200/95">
                    {previewRoles.map((r) => r.code).join(' · ')}
                  </span>
                </span>
              </span>
            </Photo3DButton>
          );
        })}

        {/* 9TH TILE: PHOTO-BACKED 3D "+ CLUB" UNIVERSAL CREATOR FOR ANY GAME */}
        <Photo3DButton
          data-testid="create-any-club-tile"
          photoSrc={ASSETS.neonSyndicate}
          tone="magenta"
          active
          scrim="medium"
          motionSpeed="slow"
          style={{ animationDelay: `${filteredBases.length * 50}ms` }}
          onClick={() => {
            setCreateError(null);
            setShowCreateModal(true);
          }}
          className="anim-left min-h-[192px] w-full rounded-[26px] p-5 text-center sm:min-h-[222px]"
        >
          <span className="flex flex-col items-center justify-center gap-3">
            <span className="apple-3d-orb flex h-15 w-15 items-center justify-center rounded-full text-fuchsia-200 transition-transform group-hover:scale-105">
              <Plus className="h-7 w-7" aria-hidden="true" />
            </span>
            <span className="space-y-0.5">
              <span className="block font-display text-lg font-bold text-white sm:text-xl">
                + Club
              </span>
              <span className="block font-mono text-[11px] font-bold text-cyan-300">
                Any Game
              </span>
            </span>
          </span>
        </Photo3DButton>
      </section>

      {/* UNIVERSAL CLUB BUILDER MODAL (100% PHOTO-BACKED 3D CONTROLS) */}
      <AnimatePresence>
        {showCreateModal && (
          <motion.div
            key="universal-club-builder"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowCreateModal(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="create-club-modal-title"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-fuchsia-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4 sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2
                  id="create-club-modal-title"
                  className="font-display text-lg font-bold text-white"
                >
                  + Club · Any Game
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.neonSyndicate}
                  tone="neutral"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Close Create Club modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              {/* 8 Photo-Backed Base Templates */}
              <div className="grid grid-cols-4 gap-2">
                {CORE_CLUB_BASES.map((base) => {
                  const Icon = BASE_ICONS[base.key];
                  return (
                    <Photo3DButton
                      key={base.key}
                      photoSrc={base.backdrop}
                      tone={BASE_TONES[base.key]}
                      active={selectedBaseKey === base.key}
                      scrim="light"
                      onClick={() => handleSelectBaseTemplate(base.key)}
                      className="min-h-[48px] rounded-2xl px-1.5 py-1.5 text-white"
                    >
                      <span className="flex flex-col items-center gap-0.5">
                        <Icon className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                        <span className="truncate font-display text-[10px] font-bold">
                          {base.title.split(' ')[0]}
                        </span>
                      </span>
                    </Photo3DButton>
                  );
                })}
              </div>

              <form onSubmit={handleCreateClubSubmit} noValidate className="space-y-3.5">
                <div className="space-y-1">
                  <label htmlFor="new-club-game" className="block font-mono text-xs text-slate-300">
                    Game
                  </label>
                  <input
                    id="new-club-game"
                    type="text"
                    value={newGameTitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewGameTitle(val);
                      setNewGenre(inferGenreFromGameTitle(val));
                      setCreateError(null);
                    }}
                    placeholder="Any game title..."
                    className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="col-span-2 space-y-1">
                    <label htmlFor="new-club-name" className="block font-mono text-xs text-slate-300">
                      Club Name
                    </label>
                    <input
                      id="new-club-name"
                      type="text"
                      value={newClubName}
                      onChange={(e) => {
                        setNewClubName(e.target.value);
                        setCreateError(null);
                      }}
                      placeholder="Neon Hawks"
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="new-club-tag" className="block font-mono text-xs text-slate-300">
                      Tag
                    </label>
                    <input
                      id="new-club-tag"
                      type="text"
                      maxLength={4}
                      value={newClubTag}
                      onChange={(e) => {
                        setNewClubTag(e.target.value.toUpperCase());
                        setCreateError(null);
                      }}
                      placeholder="NHWK"
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 font-mono text-sm uppercase text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="new-club-region" className="block font-mono text-xs text-slate-300">
                      Region
                    </label>
                    <select
                      id="new-club-region"
                      value={newRegion}
                      onChange={(e) => setNewRegion(e.target.value)}
                      className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-2.5 text-xs text-white focus:outline-none"
                    >
                      <option value="EU-West">EU-West</option>
                      <option value="NA-East">NA-East</option>
                      <option value="NA-West">NA-West</option>
                      <option value="Asia-Pac">Asia-Pac</option>
                      <option value="Global">Global</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <span className="block font-mono text-xs text-slate-300">Glow</span>
                    <div className="grid grid-cols-6 gap-1">
                      {ACCENT_ORBS.map((a) => (
                        <Photo3DButton
                          key={a.key}
                          photoSrc={a.photoSrc}
                          tone={a.tone}
                          active={newAccent === a.key}
                          aria-label={a.label}
                          onClick={() => setNewAccent(a.key)}
                          className="h-10 w-full rounded-xl"
                        >
                          <span className="sr-only">{a.label}</span>
                        </Photo3DButton>
                      ))}
                    </div>
                  </div>
                </div>

                {createError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {createError}
                  </p>
                )}

                <Photo3DButton
                  type="submit"
                  photoSrc={ASSETS.neonSyndicate}
                  tone="magenta"
                  active
                  disabled={creatingClub}
                  className="min-h-[50px] w-full rounded-2xl text-white"
                >
                  <Plus className="h-4 w-4 text-fuchsia-200" aria-hidden="true" />
                  <span className="font-display text-sm font-bold">
                    {creatingClub ? 'Launching...' : 'Launch Club'}
                  </span>
                </Photo3DButton>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
