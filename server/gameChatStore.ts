import fs from 'fs';
import path from 'path';
import type {
  AppNotification,
  ChatKind,
  ClubRole,
  DirectoryMember,
  EscrowContract,
  FeedPost,
  GameClub,
  MarketListing,
  SponsorDeal,
  StorefrontItem,
  UserProfileState,
  WalletState,
  AccentKey,
} from '../src/repos/game-chat/types/hub';

/**
 * Group channel metadata only — NEVER stores chat messages on the server.
 * All chat messages travel end-to-end encrypted point-to-point (WebRTC / WebCrypto).
 */
export interface ServerGroupMetadata {
  id: string;
  kind: ChatKind;
  title: string;
  subtitle: string;
  gameTitle?: string;
  accentKey: AccentKey;
  pinned: boolean;
  memberIds: string[];
  peerWalletAddress?: string;
  linkedClubId?: string;
  linkedEscrowId?: string;
  createdAt: string;
}

export interface ServerDatabaseSchema {
  profile: UserProfileState;
  wallet: WalletState;
  clubs: GameClub[];
  sponsorDeals: SponsorDeal[];
  groups: ServerGroupMetadata[];
  registeredPeers: DirectoryMember[];
  storefrontItems: StorefrontItem[];
  marketListings: MarketListing[];
  escrows: EscrowContract[];
  predictions: FeedPost[];
  notifications: AppNotification[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'aigameria-db.json');

// Strict path confinement check
if (!DB_FILE.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid database file path outside data directory.');
}

export function createEmptyDatabase(): ServerDatabaseSchema {
  return {
    profile: {
      handle: 'PlayerOne',
      displayName: 'Self-Custodial Identity',
      activeRole: 'Player' as ClubRole,
      region: 'Global',
      highlightUrl: '',
      availableForTryout: false,
      referrals: 0,
      squadMatches: 0,
      inviteCode: 'AIG-LINK',
    },
    wallet: {
      connected: false,
      activeWalletId: '',
      wallets: [],
      provider: 'MetaMask',
      address: '',
      usdcBalance: 0,
      availableRep: 0,
      stakedRep: 0,
      lifetimeRepEarned: 0,
    },
    clubs: [],
    sponsorDeals: [],
    groups: [],
    registeredPeers: [],
    storefrontItems: [],
    marketListings: [],
    escrows: [],
    predictions: [],
    notifications: [],
  };
}

let cachedDb: ServerDatabaseSchema | null = null;

export function loadDb(): ServerDatabaseSchema {
  if (cachedDb) return cachedDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ServerDatabaseSchema>;
      const base = createEmptyDatabase();
      cachedDb = {
        ...base,
        ...parsed,
        profile: { ...base.profile, ...(parsed.profile ?? {}) },
        wallet: { ...base.wallet, ...(parsed.wallet ?? {}) },
        clubs: Array.isArray(parsed.clubs) ? parsed.clubs : [],
        sponsorDeals: Array.isArray(parsed.sponsorDeals) ? parsed.sponsorDeals : [],
        groups: Array.isArray(parsed.groups) ? parsed.groups : [],
        registeredPeers: Array.isArray(parsed.registeredPeers) ? parsed.registeredPeers : [],
        storefrontItems: Array.isArray(parsed.storefrontItems) ? parsed.storefrontItems : [],
        marketListings: Array.isArray(parsed.marketListings) ? parsed.marketListings : [],
        escrows: Array.isArray(parsed.escrows) ? parsed.escrows : [],
        predictions: Array.isArray(parsed.predictions) ? parsed.predictions : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      };
      return cachedDb;
    }
  } catch {
    // Fall back to clean empty schema if DB file is corrupted or absent
  }
  cachedDb = createEmptyDatabase();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(next: ServerDatabaseSchema): void {
  cachedDb = next;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}
