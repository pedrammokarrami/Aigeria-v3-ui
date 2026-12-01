import type {
  AccentKey,
  AppNotification,
  ChatConversation,
  ChatKind,
  ChatMessage,
  ClubEventItem,
  ClubRole,
  ClubRoleTerminology,
  ClubRoleTileSpec,
  ClubTheme,
  ClubWorldArchetype,
  CommandStaffSeat,
  CommandStaffSeatId,
  CoreClubBaseKey,
  CrewMeetup,
  CrewMilestone,
  DirectoryMember,
  EscrowContract,
  EscrowStatus,
  FeedPost,
  GameClub,
  GameGenre,
  GarageBayCar,
  HubTab,
  ManagedWallet,
  NotificationCategory,
  OmniSearchResults,
  SavedGuideItem,
  StorefrontItem,
  TerritorySector,
  VoteDirection,
  WalletProvider,
  WalletState,
} from '../types/hub';

export const SCENE_ASSETS = {
  stadiumVip: '/src/assets/images/scene_stadium_locker_vip_1795996266225.jpg',
  strikerPitch: '/src/assets/images/hero_striker_pitch_1795994286495.jpg',
  basketballArena: '/src/assets/images/scene_hoops_arena_1796057224613.jpg',
  tacticalBunker: '/src/assets/images/scene_tactical_bunker_hud_1795996267004.jpg',
  veloxArena: '/src/assets/images/hero_velox_arena_1795994285796.jpg',
  warRoomCitadel: '/src/assets/images/scene_war_room_citadel_1795996266403.jpg',
  coopRaid: '/src/assets/images/scene_tactical_bunker_hud_1795996267004.jpg',
  storiesRealm: '/src/assets/images/scene_moba_arcane_arena_1795998223352.jpg',
  nightGarage: '/src/assets/images/scene_night_garage_paddock_1795996268028.jpg',
  neonSyndicate: '/src/assets/images/hero_neon_syndicate_1795994286741.jpg',
  mobaArcane: '/src/assets/images/scene_moba_arcane_arena_1795998223352.jpg',
  fightingRing: '/src/assets/images/scene_fighting_underground_ring_1795998223158.jpg',
  plasmaCarbine: '/src/assets/images/item_plasma_carbine_1795994287849.jpg',
  vanguardBundle: '/src/assets/images/item_vanguard_bundle_1795994288255.jpg',
  analystDesk: '/src/assets/images/storefront_banner_1795994289503.jpg',
} as const;

export const AVATAR_ASSETS = {
  proStriker: '/src/assets/images/avatar_pro_striker_1796057221176.jpg',
  tacticalCoach: '/src/assets/images/avatar_tactical_coach_1796057221532.jpg',
  cyberRacer: '/src/assets/images/avatar_cyber_racer_1796057222786.jpg',
  squadCaptain: '/src/assets/images/avatar_squad_captain_1796057221961.jpg',
  sponsorVip: '/src/assets/images/avatar_sponsor_vip_1796057223229.jpg',
} as const;

const AVATAR_POOL: readonly string[] = [
  AVATAR_ASSETS.proStriker,
  AVATAR_ASSETS.tacticalCoach,
  AVATAR_ASSETS.cyberRacer,
  AVATAR_ASSETS.squadCaptain,
  AVATAR_ASSETS.sponsorVip,
];

const NAMED_PORTRAITS: Record<string, string> = {
  vexnova: AVATAR_ASSETS.proStriker,
  kiracoach: AVATAR_ASSETS.tacticalCoach,
  mateofinisher: AVATAR_ASSETS.squadCaptain,
  solarisbrand: AVATAR_ASSETS.sponsorVip,
  rendrift: AVATAR_ASSETS.cyberRacer,
  dariusmacro: AVATAR_ASSETS.squadCaptain,
  taliaigl: AVATAR_ASSETS.tacticalCoach,
  kaelenvault: AVATAR_ASSETS.proStriker,
  lukaten: AVATAR_ASSETS.cyberRacer,
  andrewall: AVATAR_ASSETS.squadCaptain,
  nyxbreach: AVATAR_ASSETS.proStriker,
  sableoptic: AVATAR_ASSETS.tacticalCoach,
  aldenkeep: AVATAR_ASSETS.squadCaptain,
  minaturbo: AVATAR_ASSETS.cyberRacer,
  lyramid: AVATAR_ASSETS.sponsorVip,
};

/**
 * Deterministic photographic portrait resolver so zero plain-letter circles ever appear.
 */
export function getPortraitForHandle(handle: string): string {
  const clean = handle.trim().replace(/^@/, '').toLowerCase();
  if (!clean) return AVATAR_ASSETS.proStriker;
  if (NAMED_PORTRAITS[clean]) return NAMED_PORTRAITS[clean];
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return AVATAR_POOL[hash % AVATAR_POOL.length];
}

export interface CoreClubBaseSpec {
  key: CoreClubBaseKey;
  title: string;
  subtitle: string;
  genre: GameGenre;
  accentKey: AccentKey;
  backdrop: string;
  secondaryBackdrop: string;
  roles: ClubRoleTileSpec[];
}

export const CORE_CLUB_BASES: CoreClubBaseSpec[] = [
  {
    key: 'football',
    title: 'Football',
    subtitle: 'Pro Pitch',
    genre: 'football-sports',
    accentKey: 'emerald',
    backdrop: SCENE_ASSETS.strikerPitch,
    secondaryBackdrop: SCENE_ASSETS.stadiumVip,
    roles: [
      { code: 'ST', label: 'Striker', backdrop: SCENE_ASSETS.strikerPitch },
      { code: 'CAM', label: 'Playmaker', backdrop: SCENE_ASSETS.stadiumVip },
      { code: 'CB', label: 'Defender', backdrop: SCENE_ASSETS.strikerPitch },
      { code: 'GK', label: 'Keeper', backdrop: SCENE_ASSETS.stadiumVip },
    ],
  },
  {
    key: 'basketball',
    title: 'Basketball',
    subtitle: 'Pro Hoops',
    genre: 'football-sports',
    accentKey: 'gold',
    backdrop: SCENE_ASSETS.basketballArena,
    secondaryBackdrop: SCENE_ASSETS.stadiumVip,
    roles: [
      { code: 'PG', label: 'Guard', backdrop: SCENE_ASSETS.basketballArena },
      { code: 'SF', label: 'Wing', backdrop: SCENE_ASSETS.stadiumVip },
      { code: 'PF', label: 'Power', backdrop: SCENE_ASSETS.basketballArena },
      { code: 'C', label: 'Center', backdrop: SCENE_ASSETS.stadiumVip },
    ],
  },
  {
    key: 'shooter',
    title: 'Shooter',
    subtitle: 'Tactical Ops',
    genre: 'tactical-shooter',
    accentKey: 'cyan',
    backdrop: SCENE_ASSETS.veloxArena,
    secondaryBackdrop: SCENE_ASSETS.tacticalBunker,
    roles: [
      { code: 'ENTRY', label: 'Rusher', backdrop: SCENE_ASSETS.veloxArena },
      { code: 'SMOKE', label: 'Controller', backdrop: SCENE_ASSETS.tacticalBunker },
      { code: 'SNIPER', label: 'Recon', backdrop: SCENE_ASSETS.veloxArena },
      { code: 'ANCHOR', label: 'Defender', backdrop: SCENE_ASSETS.tacticalBunker },
    ],
  },
  {
    key: 'strategy',
    title: 'Strategy',
    subtitle: 'War Room',
    genre: 'strategy-rpg',
    accentKey: 'gold',
    backdrop: SCENE_ASSETS.warRoomCitadel,
    secondaryBackdrop: SCENE_ASSETS.mobaArcane,
    roles: [
      { code: 'KING', label: 'Commander', backdrop: SCENE_ASSETS.warRoomCitadel },
      { code: 'SIEGE', label: 'Attack', backdrop: SCENE_ASSETS.mobaArcane },
      { code: 'GUARD', label: 'Defense', backdrop: SCENE_ASSETS.warRoomCitadel },
      { code: 'GOLD', label: 'Supply', backdrop: SCENE_ASSETS.mobaArcane },
    ],
  },
  {
    key: 'coop',
    title: 'Co-op',
    subtitle: 'Squad Raid',
    genre: 'survival',
    accentKey: 'emerald',
    backdrop: SCENE_ASSETS.coopRaid,
    secondaryBackdrop: SCENE_ASSETS.tacticalBunker,
    roles: [
      { code: 'TANK', label: 'Frontline', backdrop: SCENE_ASSETS.coopRaid },
      { code: 'HEAL', label: 'Medic', backdrop: SCENE_ASSETS.tacticalBunker },
      { code: 'DPS', label: 'Damage', backdrop: SCENE_ASSETS.coopRaid },
      { code: 'TECH', label: 'Support', backdrop: SCENE_ASSETS.tacticalBunker },
    ],
  },
  {
    key: 'stories-rpg',
    title: 'Stories / RPG',
    subtitle: 'Mythic Realm',
    genre: 'moba',
    accentKey: 'violet',
    backdrop: SCENE_ASSETS.storiesRealm,
    secondaryBackdrop: SCENE_ASSETS.mobaArcane,
    roles: [
      { code: 'HERO', label: 'Lead', backdrop: SCENE_ASSETS.storiesRealm },
      { code: 'GUIDE', label: 'Lore Master', backdrop: SCENE_ASSETS.mobaArcane },
      { code: 'RAID', label: 'Quest Partner', backdrop: SCENE_ASSETS.storiesRealm },
      { code: 'CLIP', label: 'Streamer', backdrop: SCENE_ASSETS.mobaArcane },
    ],
  },
  {
    key: 'open-world',
    title: 'Open-World',
    subtitle: 'Heist Crew',
    genre: 'battle-royale',
    accentKey: 'magenta',
    backdrop: SCENE_ASSETS.neonSyndicate,
    secondaryBackdrop: SCENE_ASSETS.nightGarage,
    roles: [
      { code: 'BOSS', label: 'Crew Boss', backdrop: SCENE_ASSETS.neonSyndicate },
      { code: 'WHEEL', label: 'Driver', backdrop: SCENE_ASSETS.nightGarage },
      { code: 'HACK', label: 'Hacker', backdrop: SCENE_ASSETS.neonSyndicate },
      { code: 'HEAVY', label: 'Enforcer', backdrop: SCENE_ASSETS.nightGarage },
    ],
  },
  {
    key: 'racing',
    title: 'Racing',
    subtitle: 'Night Paddock',
    genre: 'street-racing',
    accentKey: 'crimson',
    backdrop: SCENE_ASSETS.nightGarage,
    secondaryBackdrop: SCENE_ASSETS.neonSyndicate,
    roles: [
      { code: 'LEAD', label: 'Pace Lead', backdrop: SCENE_ASSETS.nightGarage },
      { code: 'DRIFT', label: 'Drift King', backdrop: SCENE_ASSETS.neonSyndicate },
      { code: 'TUNE', label: 'Mechanic', backdrop: SCENE_ASSETS.nightGarage },
      { code: 'DRAFT', label: 'Blocker', backdrop: SCENE_ASSETS.neonSyndicate },
    ],
  },
];

export function getRoleSpecsForBaseOrGenre(
  genre: GameGenre,
  baseKey?: CoreClubBaseKey
): ClubRoleTileSpec[] {
  if (baseKey) {
    const found = CORE_CLUB_BASES.find((b) => b.key === baseKey);
    if (found) return found.roles;
  }
  const byGenre = CORE_CLUB_BASES.find((b) => b.genre === genre);
  return byGenre ? byGenre.roles : CORE_CLUB_BASES[2].roles;
}

export function buildDefaultCommandStaff(founderHandle: string): CommandStaffSeat[] {
  return [
    { seatId: 'manager', title: 'Manager', holderHandle: founderHandle },
    { seatId: 'assistant', title: 'Assistant', holderHandle: null },
    { seatId: 'coach', title: 'Coach', holderHandle: null },
    { seatId: 'scout', title: 'Scout', holderHandle: null },
    { seatId: 'captain', title: 'Captain', holderHandle: founderHandle },
  ];
}

export const GENRE_LABELS: Record<GameGenre, string> = {
  'tactical-shooter': 'Tactical Shooter',
  'football-sports': 'Football & Sports',
  'battle-royale': 'Battle Royale',
  moba: 'MOBA',
  'strategy-rpg': 'Strategy & RPG',
  'street-racing': 'Street Racing',
  survival: 'Survival',
  fighting: 'Fighting',
};

export const ACCENT_TOKENS: Record<
  AccentKey,
  {
    hex: string;
    text: string;
    bg: string;
    border: string;
    softBg: string;
  }
> = {
  magenta: {
    hex: '#F43F94',
    text: 'text-fuchsia-300',
    bg: 'bg-fuchsia-500 text-slate-950 hover:bg-fuchsia-400',
    border: 'border-fuchsia-400/45',
    softBg: 'bg-fuchsia-500/12',
  },
  cyan: {
    hex: '#22D3EE',
    text: 'text-cyan-300',
    bg: 'bg-cyan-400 text-slate-950 hover:bg-cyan-300',
    border: 'border-cyan-400/45',
    softBg: 'bg-cyan-400/12',
  },
  gold: {
    hex: '#FBBF24',
    text: 'text-amber-300',
    bg: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
    border: 'border-amber-400/45',
    softBg: 'bg-amber-400/12',
  },
  emerald: {
    hex: '#34D399',
    text: 'text-emerald-300',
    bg: 'bg-emerald-400 text-slate-950 hover:bg-emerald-300',
    border: 'border-emerald-400/45',
    softBg: 'bg-emerald-400/12',
  },
  violet: {
    hex: '#A78BFA',
    text: 'text-violet-300',
    bg: 'bg-violet-400 text-slate-950 hover:bg-violet-300',
    border: 'border-violet-400/45',
    softBg: 'bg-violet-400/12',
  },
  crimson: {
    hex: '#FB7185',
    text: 'text-rose-300',
    bg: 'bg-rose-400 text-slate-950 hover:bg-rose-300',
    border: 'border-rose-400/45',
    softBg: 'bg-rose-400/12',
  },
};

const GENRE_TERMINOLOGY: Record<GameGenre, ClubRoleTerminology> = {
  'tactical-shooter': {
    playerRoomTitle: 'Operator Armory & Locker',
    playerRoomSubtitle: 'Register your fragging role, link external clip VODs, and apply for active scrim slots.',
    managerRoomTitle: 'Tactical Command Office',
    managerRoomSubtitle: 'Scout ranked operators, issue tryout contracts, and lock your 5-man breach roster.',
    sponsorRoomTitle: 'Hardware & Commercial Suite',
    sponsorRoomSubtitle: 'Activate brand banners, fund scrim prize pools, and negotiate jersey sleeves.',
    analystRoomTitle: 'VOD & Utility Lab',
    analystRoomSubtitle: 'Publish external smoke lineups, crosshair codes, and pro controller/DPI profiles.',
    positions: ['IGL', 'Entry Fragger', 'Sniper / AWP', 'Controller', 'Site Anchor'],
    statLabels: ['AIM', 'HS%', 'UTIL', 'CLUTCH'],
    formationName: '5-Operator Execute',
    atmosphereTag: 'Tactical Ops & Armory',
  },
  'football-sports': {
    playerRoomTitle: 'Pro Club Locker Room',
    playerRoomSubtitle: 'Showcase matchday cards, attach external highlight reels, and apply for starting XI trials.',
    managerRoomTitle: 'Gaffer Tactics & Transfers',
    managerRoomSubtitle: 'Scout free agents, sign transfer contracts, and set your floodlit matchday formation.',
    sponsorRoomTitle: 'Stadium VIP Sponsor Box',
    sponsorRoomSubtitle: 'Close kit & stadium title deals that live-fund club treasury and matchday banners.',
    analystRoomTitle: 'Matchday Film & Set-Piece Room',
    analystRoomSubtitle: 'Share external skill move timings, pressing traps, and custom controller mappings.',
    positions: ['ST', 'CAM', 'RW', 'CM', 'CB', 'GK'],
    statLabels: ['PAC', 'SHO', 'PAS', 'DRI'],
    formationName: '4-3-3 High Press',
    atmosphereTag: 'Floodlit Stadium & Tunnel',
  },
  'battle-royale': {
    playerRoomTitle: 'Drop Squad Ready Bay',
    playerRoomSubtitle: 'Register drop roles, link external 20-bomb clips, and queue for tournament squads.',
    managerRoomTitle: 'Drop Coordinator HQ',
    managerRoomSubtitle: 'Recruit aggressive fraggers, assign POI rotations, and finalize tournament rosters.',
    sponsorRoomTitle: 'Tournament Backer Lounge',
    sponsorRoomSubtitle: 'Underwrite custom lobby prize pools and live-activate club drop banners.',
    analystRoomTitle: 'Zone Rotation & Loadout Desk',
    analystRoomSubtitle: 'Distribute external gunsmith blueprints, sensitivity tables, and zone-pull VODs.',
    positions: ['IGL Rotator', 'Fragger', 'Recon', 'Support Anchor'],
    statLabels: ['K/D', 'DMG', 'ROT', 'WIN%'],
    formationName: '4-Stack Zone Split',
    atmosphereTag: 'Midnight Drop Hangar',
  },
  moba: {
    playerRoomTitle: 'Lane Roster & Draft Bay',
    playerRoomSubtitle: 'Publish champion pool stats, external replay links, and apply for competitive lane tryouts.',
    managerRoomTitle: 'Head Coach Draft Office',
    managerRoomSubtitle: 'Recruit high-MMR laners, assign starting lane slots, and sign split contracts.',
    sponsorRoomTitle: 'Coliseum Partner Lounge',
    sponsorRoomSubtitle: 'Sponsor split tournaments, fund coaching budgets, and display club banners.',
    analystRoomTitle: 'Draft Macro & Jungle Lab',
    analystRoomSubtitle: 'Share external wave-management guides, draft sheets, and hotkey profiles.',
    positions: ['Top / Offlane', 'Jungle', 'Mid Carry', 'Bot Marksman', 'Support'],
    statLabels: ['CS/M', 'KDA', 'OBJ', 'VIS'],
    formationName: '5-Lane Crystal Draft',
    atmosphereTag: 'Holomap Coliseum Chamber',
  },
  'strategy-rpg': {
    playerRoomTitle: 'Warband Roster Hall',
    playerRoomSubtitle: 'Register guild class & gear score, link raid logs via HTTPS, and request raid spots.',
    managerRoomTitle: 'Grand War-Table Command',
    managerRoomSubtitle: 'Recruit alliance officers, structure raid compositions, and manage guild treasury.',
    sponsorRoomTitle: 'Patron & Guild Treasury Vault',
    sponsorRoomSubtitle: 'Fund seasonal world-first races and activate guild crest sponsorships.',
    analystRoomTitle: 'Buildcraft & Raid Strat Desk',
    analystRoomSubtitle: 'Publish external build planners, boss timeline sheets, and macro keybind setups.',
    positions: ['Raid Leader', 'Main Tank', 'Burst DPS', 'Healer', 'Siege Tactician'],
    statLabels: ['DPS', 'SURV', 'APM', 'MACRO'],
    formationName: 'Citadel Siege Wing',
    atmosphereTag: 'Obsidian Citadel War Room',
  },
  'street-racing': {
    playerRoomTitle: 'Bay 7 Driver Paddock',
    playerRoomSubtitle: 'Register telemetry times, link external drift/lap VODs, and apply for syndicate runs.',
    managerRoomTitle: 'Crew Chief Garage Office',
    managerRoomSubtitle: 'Recruit midnight drivers, slot cars for touge runs, and issue syndicate retainers.',
    sponsorRoomTitle: 'Livery & Tuning VIP Box',
    sponsorRoomSubtitle: 'Close livery and parts-house deals that boost crew garage funds and banners.',
    analystRoomTitle: 'Telemetry & Suspension Lab',
    analystRoomSubtitle: 'Share external wheel/controller force-feedback profiles and gear-ratio calculators.',
    positions: ['Touge Lead', 'Drift Specialist', 'Expressway Ace', 'Tuner Engineer'],
    statLabels: ['SPD', 'GRIP', 'DRFT', 'LAP'],
    formationName: '4-Car Touge Convoy',
    atmosphereTag: 'Neon Midnight Paddock',
  },
  survival: {
    playerRoomTitle: 'Outpost Survivor Roster',
    playerRoomSubtitle: 'Log wipe survival hours, link base-tour clips via HTTPS, and join organized wipe clans.',
    managerRoomTitle: 'Wipe Command & Logistics',
    managerRoomSubtitle: 'Recruit builders and PvP roams, assign base roles, and lock wipe-day rosters.',
    sponsorRoomTitle: 'Server & Event Partner Suite',
    sponsorRoomSubtitle: 'Sponsor wipe tournaments and fund community raid events with live club banners.',
    analystRoomTitle: 'Base Blueprint & Raid Lab',
    analystRoomSubtitle: 'Share external base-design links, raid-cost calculators, and PvP recoil guides.',
    positions: ['Raid Lead', 'PvP Roamer', 'Base Architect', 'Electrician / Farm'],
    statLabels: ['PVP', 'RAID', 'BLD', 'SURV'],
    formationName: 'Compound Defense Grid',
    atmosphereTag: 'Fortified Outpost Bunker',
  },
  fighting: {
    playerRoomTitle: 'Midnight Dojo Fighter Roster',
    playerRoomSubtitle: 'List main fighters, link external tournament sets, and challenge for dojo team spots.',
    managerRoomTitle: 'Dojo Promoter Office',
    managerRoomSubtitle: 'Sign tournament killers, arrange 5v5 exhibition lineups, and manage travel stipends.',
    sponsorRoomTitle: 'Fight Night VIP Lounge',
    sponsorRoomSubtitle: 'Fund FT10 money matches and activate main-stage fight banners.',
    analystRoomTitle: 'Frame-Data & Combo Lab',
    analystRoomSubtitle: 'Publish external frame-trap breakdowns, leverless/pad layouts, and matchup VODs.',
    positions: ['Point', 'Rushdown', 'Zoner', 'Grappler', 'Anchor'],
    statLabels: ['NEUT', 'EXEC', 'DEF', 'CLUTCH'],
    formationName: '3-Fighter Dojo Team',
    atmosphereTag: 'Underground Neon Fight Hall',
  },
};

const GENRE_BACKDROPS: Record<GameGenre, { hero: string; secondary: string; defaultAccent: AccentKey }> = {
  'tactical-shooter': {
    hero: SCENE_ASSETS.tacticalBunker,
    secondary: SCENE_ASSETS.veloxArena,
    defaultAccent: 'cyan',
  },
  'football-sports': {
    hero: SCENE_ASSETS.stadiumVip,
    secondary: SCENE_ASSETS.strikerPitch,
    defaultAccent: 'emerald',
  },
  'battle-royale': {
    hero: SCENE_ASSETS.neonSyndicate,
    secondary: SCENE_ASSETS.tacticalBunker,
    defaultAccent: 'magenta',
  },
  moba: {
    hero: SCENE_ASSETS.mobaArcane,
    secondary: SCENE_ASSETS.warRoomCitadel,
    defaultAccent: 'violet',
  },
  'strategy-rpg': {
    hero: SCENE_ASSETS.warRoomCitadel,
    secondary: SCENE_ASSETS.mobaArcane,
    defaultAccent: 'gold',
  },
  'street-racing': {
    hero: SCENE_ASSETS.nightGarage,
    secondary: SCENE_ASSETS.neonSyndicate,
    defaultAccent: 'magenta',
  },
  survival: {
    hero: SCENE_ASSETS.tacticalBunker,
    secondary: SCENE_ASSETS.warRoomCitadel,
    defaultAccent: 'gold',
  },
  fighting: {
    hero: SCENE_ASSETS.fightingRing,
    secondary: SCENE_ASSETS.neonSyndicate,
    defaultAccent: 'crimson',
  },
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function inferGenreFromGameTitle(gameTitle: string): GameGenre {
  const lower = gameTitle.toLowerCase();
  if (/(soccer|football|striker|league fc|kick|nba|hoops|pitch|goal|hockey)/.test(lower)) {
    return 'football-sports';
  }
  if (/(race|racing|drift|motor|rally|horizon|speed|syndicate|apex|track|gt|kart)/.test(lower)) {
    return 'street-racing';
  }
  if (/(moba|dota|legends|rift|smite|lane|nexus|arena of)/.test(lower)) {
    return 'moba';
  }
  if (/(royale|warzone|pubg|fortnite|drop|battlegrounds)/.test(lower)) {
    return 'battle-royale';
  }
  if (/(fight|kombat|tekken|street fighter|brawl|dojo|boxing|ufc|guilty)/.test(lower)) {
    return 'fighting';
  }
  if (/(rust|dayz|ark|survival|craft|tarkov|extract|dune|wasteland|stalker)/.test(lower)) {
    return 'survival';
  }
  if (/(craft|empire|civ|chess|guild|rpg|raid|elden|diablo|crown|chronicles|tactics|war)/.test(lower)) {
    return 'strategy-rpg';
  }
  return 'tactical-shooter';
}

export function generateBespokeClubTheme(
  gameTitle: string,
  genre: GameGenre,
  preferredAccent?: AccentKey
): ClubTheme {
  const base = GENRE_BACKDROPS[genre];
  const accentKeys: AccentKey[] = ['magenta', 'cyan', 'gold', 'emerald', 'violet', 'crimson'];
  const accentKey: AccentKey =
    preferredAccent ??
    (gameTitle.trim().length > 0
      ? base.defaultAccent
      : accentKeys[hashString(gameTitle || genre) % accentKeys.length]);
  const tokens = ACCENT_TOKENS[accentKey];
  const baseTerms = GENRE_TERMINOLOGY[genre];

  return {
    accentKey,
    accentHex: tokens.hex,
    accentTextClass: tokens.text,
    accentBgClass: tokens.bg,
    accentBorderClass: tokens.border,
    accentSoftBgClass: tokens.softBg,
    heroBackdrop: base.hero,
    secondaryBackdrop: base.secondary,
    terminology: {
      ...baseTerms,
      atmosphereTag: `${gameTitle.trim() || GENRE_LABELS[genre]} · ${baseTerms.atmosphereTag}`,
    },
  };
}

export function filterClubsCatalog(
  clubs: GameClub[],
  rawQuery: string,
  genreFilter: 'all' | GameGenre
): GameClub[] {
  const q = rawQuery.trim().toLowerCase();
  return clubs.filter((club) => {
    const matchesGenre = genreFilter === 'all' || club.genre === genreFilter;
    if (!matchesGenre) return false;
    if (!q) return true;
    return (
      club.name.toLowerCase().includes(q) ||
      club.gameTitle.toLowerCase().includes(q) ||
      club.tag.toLowerCase().includes(q) ||
      GENRE_LABELS[club.genre].toLowerCase().includes(q) ||
      club.region.toLowerCase().includes(q)
    );
  });
}

export function createGroupConversation(params: {
  id: string;
  title: string;
  kind: ChatKind;
  subtitle: string;
  gameTitle?: string;
  accentKey: AccentKey;
  memberIds: string[];
  peerWalletAddress?: string;
  linkedClubId?: string;
  linkedEscrowId?: string;
  welcomeMessage: string;
}): ChatConversation {
  return {
    id: params.id,
    kind: params.kind,
    title: params.title.trim(),
    subtitle: params.subtitle.trim(),
    gameTitle: params.gameTitle,
    accentKey: params.accentKey,
    pinned: false,
    unreadCount: 0,
    presence: 'online',
    memberIds: Array.from(new Set(params.memberIds)),
    peerWalletAddress: params.peerWalletAddress,
    p2pState: 'direct-webrtc',
    keyVerified: false,
    linkedClubId: params.linkedClubId,
    linkedEscrowId: params.linkedEscrowId,
    messages: [
      {
        id: `msg-sys-${params.id}`,
        senderId: 'system',
        senderHandle: 'AIGameria E2EE',
        text: params.welcomeMessage,
        timestamp: 'Just now',
        status: 'read',
        isSystem: true,
        p2pVerified: true,
      },
    ],
  };
}

export function addMembersToConversation(
  conversation: ChatConversation,
  newMembers: Array<{ id: string; handle: string; role: ClubRole }>
): ChatConversation {
  const existingSet = new Set(conversation.memberIds);
  const added = newMembers.filter((m) => !existingSet.has(m.id));
  if (added.length === 0) return conversation;

  const addedSummary = added.map((m) => `@${m.handle} (${m.role})`).join(', ');
  const sysMsg: ChatMessage = {
    id: `msg-add-${Date.now()}-${added.length}`,
    senderId: 'system',
    senderHandle: 'AIGameria OS',
    text: `Added ${addedSummary} to ${conversation.title}.`,
    timestamp: 'Just now',
    status: 'read',
    isSystem: true,
  };

  return {
    ...conversation,
    memberIds: [...conversation.memberIds, ...added.map((m) => m.id)],
    messages: [...conversation.messages, sysMsg],
  };
}

export function appendChatMessage(
  conversation: ChatConversation,
  message: ChatMessage,
  incrementUnread: boolean
): ChatConversation {
  return {
    ...conversation,
    unreadCount: incrementUnread ? conversation.unreadCount + 1 : 0,
    messages: [...conversation.messages, message],
  };
}

export function togglePinConversation(conversation: ChatConversation): ChatConversation {
  return {
    ...conversation,
    pinned: !conversation.pinned,
  };
}

export function getTotalUnreadCount(conversations: ChatConversation[]): number {
  return conversations.reduce((sum, c) => sum + c.unreadCount, 0);
}

export function buildNotification(params: {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  targetTab: HubTab;
  targetId?: string;
}): AppNotification {
  return {
    id: params.id,
    category: params.category,
    title: params.title,
    body: params.body,
    timestamp: 'Just now',
    read: false,
    targetTab: params.targetTab,
    targetId: params.targetId,
  };
}

export function calculateHeatScore(
  likes: number,
  dislikes: number,
  stakedPoolRep: number,
  visibilityBoosted = false
): number {
  const netVotes = likes * 2 - dislikes * 1.5;
  const stakeWeight = Math.round(stakedPoolRep * 0.12);
  const boostBonus = visibilityBoosted ? 140 : 0;
  return Math.max(0, Math.round(netVotes + stakeWeight + boostBonus));
}

export function applyVoteToPost(
  post: FeedPost,
  direction: Exclude<VoteDirection, null>
): FeedPost {
  let likes = post.likes;
  let dislikes = post.dislikes;
  let nextVote: VoteDirection = direction;

  if (post.userVote === direction) {
    if (direction === 'up') likes = Math.max(0, likes - 1);
    if (direction === 'down') dislikes = Math.max(0, dislikes - 1);
    nextVote = null;
  } else {
    if (post.userVote === 'up') likes = Math.max(0, likes - 1);
    if (post.userVote === 'down') dislikes = Math.max(0, dislikes - 1);
    if (direction === 'up') likes += 1;
    if (direction === 'down') dislikes += 1;
  }

  return {
    ...post,
    likes,
    dislikes,
    userVote: nextVote,
  };
}

export function filterInstantSearch(items: SavedGuideItem[], rawQuery: string): SavedGuideItem[] {
  const normalized = rawQuery.trim().toLowerCase();
  if (normalized.length < 2) {
    return [];
  }

  const scored = items
    .map((item) => {
      const titleLower = item.title.toLowerCase();
      const gameLower = item.game.toLowerCase();
      const categoryLower = item.category.toLowerCase();
      const tagsLower = item.tags.map((t) => t.toLowerCase());
      const summaryLower = item.summary.toLowerCase();

      let score = 0;
      if (titleLower.includes(normalized)) score += 6;
      if (gameLower.includes(normalized)) score += 4;
      if (tagsLower.some((tag) => tag.includes(normalized))) score += 4;
      if (categoryLower.includes(normalized)) score += 3;
      if (summaryLower.includes(normalized)) score += 1;

      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.item);
}

export function validateExternalHttpsUrl(rawUrl: string): { valid: boolean; reason?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'External link URL is required.' };
  }
  if (/^(data:|blob:|file:|javascript:)/i.test(trimmed)) {
    return {
      valid: false,
      reason: 'File uploads and embedded data URIs are blocked. Use an external HTTPS URL.',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        reason: 'Only secure external https:// links are allowed (zero local media storage).',
      };
    }
    if (!parsed.hostname.includes('.')) {
      return {
        valid: false,
        reason: 'Enter a valid external domain (e.g. https://cdn.example.com/...).',
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Enter a valid external HTTPS URL.' };
  }
}

export function validateWalletAddress(rawAddress: string): {
  valid: boolean;
  format?: 'EVM' | 'Solana';
  reason?: string;
} {
  const trimmed = rawAddress.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Enter a wallet address to connect.' };
  }
  if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
    return { valid: true, format: 'EVM' };
  }
  if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) {
    return { valid: true, format: 'Solana' };
  }
  return {
    valid: false,
    reason: 'Use a valid EVM (0x... 42 chars) or Solana Base58 (32–44 chars) wallet address.',
  };
}

export function evaluateCrewProgress(
  referrals: number,
  squadMatches: number,
  milestones: CrewMilestone[]
): {
  crewLevel: number;
  xpCurrent: number;
  xpNextLevel: number;
  unlockedKeys: Set<CrewMilestone['perkKey']>;
  nextMilestone: CrewMilestone | null;
} {
  const totalXp = referrals * 250 + squadMatches * 45;
  const crewLevel = Math.max(1, Math.floor(totalXp / 300) + 1);
  const xpCurrent = totalXp % 300;
  const xpNextLevel = 300;

  const unlockedKeys = new Set<CrewMilestone['perkKey']>();
  for (const m of milestones) {
    if (referrals >= m.requiredReferrals) {
      unlockedKeys.add(m.perkKey);
    }
  }

  const nextMilestone = milestones.find((m) => referrals < m.requiredReferrals) ?? null;

  return {
    crewLevel,
    xpCurrent,
    xpNextLevel,
    unlockedKeys,
    nextMilestone,
  };
}

export function calculateStakePayout(
  stakedRep: number,
  multiplier: number
): { stakerReturn: number; stakerProfit: number; creatorReward: number } {
  const stakerReturn = Math.round(stakedRep * multiplier);
  const stakerProfit = Math.max(0, stakerReturn - stakedRep);
  const creatorReward = Math.round(stakedRep * 0.25);
  return { stakerReturn, stakerProfit, creatorReward };
}

export type EscrowAction =
  | 'release_handover'
  | 'confirm_settle'
  | 'complete_rental'
  | 'raise_dispute'
  | 'resolve_refund';

export function getEscrowStepIndex(status: EscrowStatus): number {
  switch (status) {
    case 'locked':
      return 1;
    case 'handover_ready':
    case 'rental_active':
      return 2;
    case 'disputed':
      return 3;
    case 'settled':
      return 4;
  }
}

export function transitionEscrowContract(
  contract: EscrowContract,
  action: EscrowAction
): { contract: EscrowContract; usdcRefundDelta: number; repBonusDelta: number } {
  if (action === 'release_handover' && contract.status === 'locked') {
    const nextStatus = contract.tradeMode === 'Timed Rental' ? 'rental_active' : 'handover_ready';
    return {
      contract: {
        ...contract,
        status: nextStatus,
        rentalElapsedPct: nextStatus === 'rental_active' ? 15 : contract.rentalElapsedPct,
      },
      usdcRefundDelta: 0,
      repBonusDelta: 0,
    };
  }

  if (action === 'confirm_settle' && contract.status === 'handover_ready') {
    return {
      contract: { ...contract, status: 'settled' },
      usdcRefundDelta: 0,
      repBonusDelta: 45,
    };
  }

  if (action === 'complete_rental' && contract.status === 'rental_active') {
    return {
      contract: { ...contract, status: 'settled', rentalElapsedPct: 100 },
      usdcRefundDelta: 0,
      repBonusDelta: 45,
    };
  }

  if (
    action === 'raise_dispute' &&
    (contract.status === 'locked' ||
      contract.status === 'handover_ready' ||
      contract.status === 'rental_active')
  ) {
    return {
      contract: { ...contract, status: 'disputed' },
      usdcRefundDelta: 0,
      repBonusDelta: 0,
    };
  }

  if (action === 'resolve_refund' && contract.status === 'disputed') {
    return {
      contract: { ...contract, status: 'settled' },
      usdcRefundDelta: contract.amountUsdc,
      repBonusDelta: 0,
    };
  }

  return { contract, usdcRefundDelta: 0, repBonusDelta: 0 };
}

export function canAffordHire(treasuryUsdc: number, salaryUsdc: number): boolean {
  return treasuryUsdc >= salaryUsdc && salaryUsdc >= 0;
}

export function getClubWorldArchetype(genre: GameGenre): ClubWorldArchetype {
  switch (genre) {
    case 'football-sports':
      return 'sports';
    case 'tactical-shooter':
    case 'battle-royale':
      return 'shooter';
    case 'strategy-rpg':
    case 'moba':
    case 'survival':
      return 'strategy';
    case 'street-racing':
    case 'fighting':
      return 'racing';
  }
}

export function toggleMeetupRsvp(meetups: CrewMeetup[], meetupId: string): CrewMeetup[] {
  return meetups.map((m) => {
    if (m.id !== meetupId) return m;
    if (m.rsvped) {
      return { ...m, rsvped: false, attendees: Math.max(1, m.attendees - 1) };
    }
    if (m.attendees >= m.capacity) return m;
    return { ...m, rsvped: true, attendees: m.attendees + 1 };
  });
}

/**
 * Instant Omni-Search (>= 2 chars) spanning Clubs, Wallet Peers/Friends, and Stores.
 */
export function filterOmniSearch(
  rawQuery: string,
  clubs: GameClub[],
  peers: DirectoryMember[],
  stores: StorefrontItem[]
): OmniSearchResults {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) {
    return { clubs: [], peers: [], stores: [] };
  }

  const matchedClubs = clubs
    .filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q) ||
        c.gameTitle.toLowerCase().includes(q) ||
        GENRE_LABELS[c.genre].toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    )
    .slice(0, 4);

  const matchedPeers = peers
    .filter(
      (p) =>
        p.id !== 'me' &&
        (p.handle.toLowerCase().includes(q) ||
          p.displayName.toLowerCase().includes(q) ||
          p.walletAddress.toLowerCase().includes(q) ||
          p.primaryGame.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q))
    )
    .slice(0, 4);

  const matchedStores = stores
    .filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.game.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        (s.clubName?.toLowerCase().includes(q) ?? false) ||
        s.description.toLowerCase().includes(q)
    )
    .slice(0, 4);

  return {
    clubs: matchedClubs,
    peers: matchedPeers,
    stores: matchedStores,
  };
}

/**
 * Multi-Wallet Identity Manager pure transitions
 */
export function addManagedWallet(
  wallet: WalletState,
  payload: { label: string; provider: WalletProvider; address: string; initialUsdc?: number }
): { ok: boolean; error?: string; next?: WalletState } {
  const check = validateWalletAddress(payload.address);
  if (!check.valid || !check.format) {
    return { ok: false, error: check.reason || 'Invalid wallet address.' };
  }
  const normalizedAddr = payload.address.trim();
  const duplicate = wallet.wallets.find(
    (w) => w.address.toLowerCase() === normalizedAddr.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, error: `Wallet already saved as "${duplicate.label}".` };
  }

  const newEntry: ManagedWallet = {
    id: `w-${Date.now()}-${wallet.wallets.length + 1}`,
    label: payload.label.trim() || `${payload.provider} #${wallet.wallets.length + 1}`,
    provider: payload.provider,
    address: normalizedAddr,
    format: check.format,
    usdcBalance: payload.initialUsdc ?? 250,
    addedAgo: 'Just now',
  };

  return {
    ok: true,
    next: {
      ...wallet,
      connected: true,
      activeWalletId: newEntry.id,
      provider: newEntry.provider,
      address: newEntry.address,
      usdcBalance: newEntry.usdcBalance,
      wallets: [newEntry, ...wallet.wallets],
    },
  };
}

export function switchActiveWallet(wallet: WalletState, walletId: string): WalletState {
  const target = wallet.wallets.find((w) => w.id === walletId);
  if (!target) return wallet;

  // Persist current active wallet balance back into list before switching
  const syncedWallets = wallet.wallets.map((w) =>
    w.id === wallet.activeWalletId ? { ...w, usdcBalance: wallet.usdcBalance } : w
  );
  const refreshedTarget = syncedWallets.find((w) => w.id === walletId) ?? target;

  return {
    ...wallet,
    connected: true,
    activeWalletId: refreshedTarget.id,
    provider: refreshedTarget.provider,
    address: refreshedTarget.address,
    usdcBalance: refreshedTarget.usdcBalance,
    wallets: syncedWallets,
  };
}

export function renameManagedWallet(
  wallet: WalletState,
  walletId: string,
  newLabel: string
): WalletState {
  const trimmed = newLabel.trim();
  if (!trimmed) return wallet;
  return {
    ...wallet,
    wallets: wallet.wallets.map((w) => (w.id === walletId ? { ...w, label: trimmed } : w)),
  };
}

export function removeManagedWallet(
  wallet: WalletState,
  walletId: string
): { ok: boolean; error?: string; next?: WalletState } {
  if (wallet.wallets.length <= 1) {
    return { ok: false, error: 'Keep at least one primary identity wallet connected.' };
  }
  const remaining = wallet.wallets.filter((w) => w.id !== walletId);
  const nextActive =
    wallet.activeWalletId === walletId
      ? remaining[0]
      : remaining.find((w) => w.id === wallet.activeWalletId) ?? remaining[0];

  return {
    ok: true,
    next: {
      ...wallet,
      activeWalletId: nextActive.id,
      provider: nextActive.provider,
      address: nextActive.address,
      usdcBalance: nextActive.usdcBalance,
      wallets: remaining,
    },
  };
}

/**
 * Strategy World Territory War Table pure reducer
 */
export function deployTerritoryGarrison(
  sectors: TerritorySector[],
  sectorId: string
): TerritorySector[] {
  return sectors.map((sector) => {
    if (sector.id !== sectorId) return sector;
    const nextControl = Math.min(100, sector.controlPct + 6);
    return {
      ...sector,
      controlPct: nextControl,
      garrisons: sector.garrisons + 1,
      dailyRepYield: sector.dailyRepYield + 35,
      status: nextControl >= 75 ? 'Fortified' : 'Contested',
    };
  });
}

/**
 * Street Racing World Garage Bay Staging pure reducer
 */
export function toggleGarageStage(cars: GarageBayCar[], carId: string): GarageBayCar[] {
  return cars.map((car) =>
    car.id === carId ? { ...car, stagedForRun: !car.stagedForRun } : car
  );
}

/**
 * 1-Tap Role Assign / Atomic Swap inside a Club's 3D Roles & Tactical Roster Zone
 */
export function swapOrAssignPlayerRole(
  club: GameClub,
  playerId: string,
  targetRoleCode: string
): GameClub {
  const player = club.roster.find((p) => p.id === playerId);
  if (!player || player.position === targetRoleCode) return club;

  const previousRole = player.position;
  const currentHolder = club.roster.find(
    (p) => p.id !== playerId && p.position === targetRoleCode
  );

  const updatedRoster = club.roster.map((p) => {
    if (p.id === playerId) return { ...p, position: targetRoleCode };
    if (currentHolder && p.id === currentHolder.id) {
      return { ...p, position: previousRole };
    }
    return p;
  });

  return {
    ...club,
    roster: updatedRoster,
  };
}

/**
 * Visually add a new player into a Club's roster
 */
export function addClubRosterMember(
  club: GameClub,
  handle: string,
  roleCode: string
): GameClub {
  const cleanHandle = handle.trim().replace(/^@/, '');
  if (!cleanHandle) return club;
  const exists = club.roster.some(
    (p) => p.handle.toLowerCase() === cleanHandle.toLowerCase()
  );
  if (exists) return club;

  return {
    ...club,
    memberCount: club.memberCount + 1,
    roster: [
      ...club.roster,
      {
        id: `${club.id}-p-${Date.now()}-${club.roster.length + 1}`,
        handle: cleanHandle,
        position: roleCode,
        ovr: 88,
        region: club.region,
        salaryUsdc: 220,
        status: 'signed',
        availableForTryout: false,
        highlightUrl: 'https://cdn.aigameria-clips.example/roster-reel',
        stats: [88, 86, 87, 89],
      },
    ],
  };
}

/**
 * Appoint or swap a Command Staff visual avatar seat (Manager, Assistant Coach, Chief Scout, Team Captain)
 */
export function appointCommandStaffSeat(
  club: GameClub,
  seatId: CommandStaffSeatId,
  holderHandle: string
): GameClub {
  const clean = holderHandle.trim().replace(/^@/, '');
  if (!clean) return club;
  return {
    ...club,
    commandStaff: club.commandStaff.map((seat) =>
      seat.seatId === seatId ? { ...seat, holderHandle: clean } : seat
    ),
  };
}

/**
 * 1-Tap Join / Leave Club Events & Cups (Tournament, Tryout, Ranked Scrim, Heist)
 */
export function toggleJoinClubEvent(club: GameClub, eventId: string): GameClub {
  return {
    ...club,
    events: club.events.map((ev) => {
      if (ev.id !== eventId) return ev;
      if (ev.joined) {
        return { ...ev, joined: false, spotsFilled: Math.max(1, ev.spotsFilled - 1) };
      }
      if (ev.spotsFilled >= ev.spotsTotal) return ev;
      return { ...ev, joined: true, spotsFilled: ev.spotsFilled + 1 };
    }),
  };
}

export function launchClubEvent(
  club: GameClub,
  payload: {
    title: string;
    kind: ClubEventItem['kind'];
    prizeLabel: string;
    spotsTotal: number;
    startsIn: string;
  }
): GameClub {
  const newEv: ClubEventItem = {
    id: `ev-${Date.now()}`,
    title: payload.title.trim(),
    kind: payload.kind,
    prizeLabel: payload.prizeLabel.trim() || '500 REP',
    spotsFilled: 1,
    spotsTotal: Math.max(2, payload.spotsTotal),
    startsIn: payload.startsIn.trim() || 'In 15m',
    joined: true,
    backdrop: club.theme.heroBackdrop,
  };
  return {
    ...club,
    events: [newEv, ...club.events],
  };
}
