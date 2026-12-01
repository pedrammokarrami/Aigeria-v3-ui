export type HubTab = 'clubs' | 'comms' | 'stores' | 'vault';

export type CoreClubBaseKey =
  | 'football'
  | 'basketball'
  | 'shooter'
  | 'strategy'
  | 'coop'
  | 'stories-rpg'
  | 'open-world'
  | 'racing';

export type GameGenre =
  | 'tactical-shooter'
  | 'football-sports'
  | 'battle-royale'
  | 'moba'
  | 'strategy-rpg'
  | 'street-racing'
  | 'survival'
  | 'fighting';

export type ClubRole = 'Player' | 'Manager' | 'Sponsor' | 'Analyst';
export type ClubRoleRoomId = 'player' | 'manager' | 'sponsor' | 'analyst';
export type ClubZoneId = 'roles' | 'staff' | 'events' | 'sponsors';

export type AccentKey = 'magenta' | 'cyan' | 'gold' | 'emerald' | 'violet' | 'crimson';

export type ClubWorldArchetype = 'sports' | 'shooter' | 'strategy' | 'racing';

export interface VoiceParticipant {
  peerId: string;
  handle: string;
  walletAddress: string;
  roomId: string;
  speaking: boolean;
  muted: boolean;
}

export interface ClubRoleTileSpec {
  code: string;
  label: string;
  backdrop: string;
}

export type CommandStaffSeatId = 'manager' | 'assistant' | 'coach' | 'scout' | 'captain';

export interface CommandStaffSeat {
  seatId: CommandStaffSeatId;
  title: string;
  holderHandle: string | null;
}

export interface ClubEventItem {
  id: string;
  title: string;
  kind: 'Tournament' | 'Tryout' | 'Ranked Scrim' | 'Heist';
  prizeLabel: string;
  spotsFilled: number;
  spotsTotal: number;
  startsIn: string;
  joined: boolean;
  backdrop: string;
}

export interface CrewMeetup {
  id: string;
  clubId: string;
  title: string;
  locationLabel: string;
  timeLabel: string;
  gameTitle: string;
  hostHandle: string;
  attendees: number;
  capacity: number;
  rsvped: boolean;
  highlightNote: string;
}

export interface TerritorySector {
  id: string;
  clubId: string;
  name: string;
  code: string;
  controlPct: number;
  siegeTimerLabel: string;
  dailyRepYield: number;
  garrisons: number;
  status: 'Fortified' | 'Contested' | 'Siege Imminent';
}

export interface GarageBayCar {
  id: string;
  clubId: string;
  chassisName: string;
  driverHandle: string;
  specClass: string;
  bestLap: string;
  powerHp: number;
  gripRating: number;
  driftRating: number;
  stagedForRun: boolean;
  telemetryNote: string;
}

export interface OperatorLoadoutSlot {
  id: string;
  clubId: string;
  slotIndex: number;
  role: string;
  operatorHandle: string;
  primaryWeapon: string;
  utilityKit: string;
  pingMs: number;
  voiceReady: boolean;
}

export type VoteDirection = 'up' | 'down' | null;

export interface MediaReference {
  provider: 'YouTube CDN' | 'Cloudflare Stream' | 'Twitch VOD CDN' | 'External Telemetry CDN';
  embedUrl: string;
  externalLink: string;
  previewImage: string;
  durationLabel: string;
  resolution: string;
  storageNotice: 'External URL Reference Only';
}

export interface ControllerStep {
  id: string;
  timestampMs: number;
  timingLabel: string;
  inputs: string[];
  action: string;
  windowNote: string;
}

export interface TacticalVector {
  id: string;
  phase: 1 | 2 | 3;
  label: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  curve?: { x: number; y: number };
  role: 'entry' | 'support' | 'flank' | 'utility';
}

export interface TacticalMapPayload {
  mapName: string;
  mode: string;
  arenaType: 'tactical-grid' | 'pitch' | 'street-circuit';
  zones: Array<{ id: string; label: string; x: number; y: number; w: number; h: number }>;
  vectors: TacticalVector[];
  summary: string;
}

export interface SavedGuideItem {
  id: string;
  clubId?: string;
  genre: GameGenre;
  title: string;
  game: string;
  category: 'Tactical Playbook' | 'Skill Sequence' | 'Map Lineup' | 'Controller Setup';
  creatorHandle: string;
  creatorRank: string;
  updatedAgo: string;
  difficulty: 'Standard' | 'Advanced' | 'Pro-Tier';
  priceUsd?: number;
  summary: string;
  tags: string[];
  media: MediaReference;
  controllerSequence?: ControllerStep[];
  tacticalMap?: TacticalMapPayload;
}

export interface ClubRoleTerminology {
  playerRoomTitle: string;
  playerRoomSubtitle: string;
  managerRoomTitle: string;
  managerRoomSubtitle: string;
  sponsorRoomTitle: string;
  sponsorRoomSubtitle: string;
  analystRoomTitle: string;
  analystRoomSubtitle: string;
  positions: string[];
  statLabels: [string, string, string, string];
  formationName: string;
  atmosphereTag: string;
}

export interface ClubTheme {
  accentKey: AccentKey;
  accentHex: string;
  accentTextClass: string;
  accentBgClass: string;
  accentBorderClass: string;
  accentSoftBgClass: string;
  heroBackdrop: string;
  secondaryBackdrop: string;
  terminology: ClubRoleTerminology;
}

export interface ClubPlayerMember {
  id: string;
  handle: string;
  position: string;
  ovr: number;
  region: string;
  salaryUsdc: number;
  status: 'signed' | 'free_agent' | 'tryout_applied';
  availableForTryout: boolean;
  highlightUrl: string;
  stats: [number, number, number, number];
}

export interface ClubLineupSlot {
  id: string;
  slotLabel: string;
  playerHandle: string;
  x: number;
  y: number;
}

export interface ClubTryoutOpening {
  id: string;
  position: string;
  salaryUsdc: number;
  requirements: string;
  applied: boolean;
}

export interface ClubContractRecord {
  id: string;
  playerHandle: string;
  position: string;
  terms: string;
  signedAgo: string;
}

export interface SponsorDeal {
  id: string;
  clubId: string;
  clubName: string;
  brandName: string;
  tagline: string;
  dealType: 'Club Title Banner' | 'Prize Pool Funding' | 'Matchday Kit Deal';
  amountUsdc: number;
  status: 'Pending Offer' | 'Active' | 'Claimable' | 'Claimed';
  createdAgo: string;
}

export interface GameClub {
  id: string;
  baseKey?: CoreClubBaseKey;
  baseLabel?: string;
  name: string;
  tag: string;
  gameTitle: string;
  genre: GameGenre;
  region: string;
  memberCount: number;
  treasuryUsdc: number;
  prizePoolUsdc: number;
  winRatePct: number;
  rankLabel: string;
  description: string;
  isUserCreated?: boolean;
  chatGroupId: string;
  theme: ClubTheme;
  roleSpecs: ClubRoleTileSpec[];
  commandStaff: CommandStaffSeat[];
  events: ClubEventItem[];
  roster: ClubPlayerMember[];
  freeAgents: ClubPlayerMember[];
  lineupSlots: ClubLineupSlot[];
  tryoutOpenings: ClubTryoutOpening[];
  contracts: ClubContractRecord[];
  activeSponsorBanner: {
    brandName: string;
    tagline: string;
    amountUsdc: number;
  } | null;
}

export type PresenceStatus = 'online' | 'in-game' | 'away';

export interface DirectoryMember {
  id: string;
  handle: string;
  displayName: string;
  walletAddress: string;
  walletFormat: 'EVM' | 'Solana';
  role: ClubRole;
  primaryGame: string;
  presence: PresenceStatus;
  presenceDetail: string;
  repScore: number;
  accentKey: AccentKey;
  avatarUrl?: string;
}

export type ChatKind = 'direct' | 'club-supergroup' | 'squad-lobby' | 'escrow-deal';

export type P2PConnectionState = 'direct-webrtc' | 'e2ee-loopback' | 'handshaking';

export interface ChatActionCard {
  kind: 'escrow' | 'contract';
  title: string;
  subtitle: string;
  amountLabel: string;
  statusLabel: string;
  accepted?: boolean;
  targetEscrowId?: string;
  targetClubId?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderHandle: string;
  senderRole?: ClubRole;
  text: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
  isMe?: boolean;
  isSystem?: boolean;
  encryptedCipherPreview?: string;
  p2pVerified?: boolean;
  actionCard?: ChatActionCard;
}

export interface ChatConversation {
  id: string;
  kind: ChatKind;
  title: string;
  subtitle: string;
  gameTitle?: string;
  accentKey: AccentKey;
  pinned: boolean;
  unreadCount: number;
  presence: PresenceStatus;
  memberIds: string[];
  peerWalletAddress?: string;
  p2pState?: P2PConnectionState;
  keyVerified?: boolean;
  messages: ChatMessage[];
  isTypingHandle?: string | null;
  linkedClubId?: string;
  linkedEscrowId?: string;
}

export type NotificationCategory = 'chat' | 'club' | 'escrow' | 'radar_rep';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  targetTab: HubTab;
  targetId?: string;
}

export interface RadarPing {
  id: string;
  game: string;
  genre: GameGenre;
  squadName: string;
  hostHandle: string;
  region: 'NA-East' | 'EU-West' | 'NA-West' | 'Asia-Pac';
  pingMs: number;
  playStyle: 'Aggressive' | 'Tactical' | 'Objective' | 'Chill Competitive';
  voiceStatus: 'Open Voice' | 'Callouts Only' | 'Ping Only';
  slotsFilled: number;
  slotsTotal: number;
  neededRole: string;
  rankRequirement: string;
  expiresInSec: number;
  radarAngleDeg: number;
  radarRadiusPct: number;
  joined: boolean;
}

export interface FeedPost {
  id: string;
  game: string;
  genre: GameGenre;
  authorHandle: string;
  authorRole: ClubRole;
  createdAgo: string;
  headline: string;
  body: string;
  linkedGuideId?: string;
  externalMedia: MediaReference;
  likes: number;
  dislikes: number;
  userVote: VoteDirection;
  stakedPoolRep: number;
  userStakedRep: number;
  predictionLabel: string;
  stakeMultiplier: number;
  outcome: 'open' | 'verified_win';
  claimedByUser: boolean;
}

export interface CrewMilestone {
  level: number;
  title: string;
  requiredReferrals: number;
  perkKey: 'vip_room' | 'visibility_boost' | 'tournament_host' | 'escrow_fee_waiver';
  perkSummary: string;
}

export interface StorefrontItem {
  id: string;
  ownerScope: 'personal' | 'club';
  clubName?: string;
  title: string;
  type: 'Digital Guide' | '1-on-1 Coaching' | 'Controller Setup' | 'External Affiliate';
  game: string;
  priceUsd: number;
  externalUrl: string;
  coverImageUrl: string;
  description: string;
  clicks: number;
  isUserCreated?: boolean;
}

export type MarketAssetCategory = 'Account' | 'Skin' | 'Weapon' | 'Bundle';
export type TradeMode = 'Sale' | 'Timed Rental';

export interface MarketListing {
  id: string;
  title: string;
  game: string;
  genre: GameGenre;
  category: MarketAssetCategory;
  tradeMode: TradeMode;
  sellerHandle: string;
  sellerRep: number;
  priceUsdc: number;
  rentalHours?: number;
  handoverTerms: string;
  externalPreviewUrl: string;
  previewImage: string;
  verifiedMetadataHash: string;
  specs: string[];
  isUserListed?: boolean;
}

export type EscrowStatus = 'locked' | 'handover_ready' | 'rental_active' | 'settled' | 'disputed';

export interface EscrowContract {
  id: string;
  listingId: string;
  title: string;
  game: string;
  category: MarketAssetCategory;
  tradeMode: TradeMode;
  counterpartyHandle: string;
  amountUsdc: number;
  status: EscrowStatus;
  handoverTerms: string;
  handoverToken: string;
  rentalDurationHours?: number;
  rentalElapsedPct?: number;
  createdAtLabel: string;
}

export type WalletProvider = 'Phantom Vault' | 'MetaMask' | 'Rabby' | 'AIGameria Passkey';

export interface ManagedWallet {
  id: string;
  label: string;
  provider: WalletProvider;
  address: string;
  format: 'EVM' | 'Solana';
  usdcBalance: number;
  addedAgo: string;
}

export interface WalletState {
  connected: boolean;
  activeWalletId: string;
  wallets: ManagedWallet[];
  provider: WalletProvider;
  address: string;
  usdcBalance: number;
  availableRep: number;
  stakedRep: number;
  lifetimeRepEarned: number;
}

export interface UserProfileState {
  handle: string;
  displayName: string;
  activeRole: ClubRole;
  region: string;
  highlightUrl: string;
  availableForTryout: boolean;
  referrals: number;
  squadMatches: number;
  inviteCode: string;
}

export interface OmniSearchResults {
  clubs: GameClub[];
  peers: DirectoryMember[];
  stores: StorefrontItem[];
}
