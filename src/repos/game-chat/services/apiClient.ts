import type {
  AccentKey,
  AppNotification,
  ChatKind,
  ClubEventItem,
  ClubRole,
  CommandStaffSeatId,
  CoreClubBaseKey,
  DirectoryMember,
  EscrowContract,
  FeedPost,
  GameClub,
  GameGenre,
  MarketAssetCategory,
  MarketListing,
  SponsorDeal,
  StorefrontItem,
  TradeMode,
  UserProfileState,
  VoiceParticipant,
  VoteDirection,
  WalletProvider,
  WalletState,
} from '../types/hub';
import type { EscrowAction } from '../utils/hubLogic';

export interface GroupChannelMetadata {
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
  createdAt?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

// Session Bearer token held strictly in JS module memory (never localStorage/sessionStorage)
let sessionTokenMemory: string | null = null;

export function setSessionToken(token: string | null) {
  sessionTokenMemory = token;
}

export function getApiBaseUrl(): string {
  return API_BASE;
}

export function getSignalingWebSocketUrl(): string {
  if (API_BASE) {
    return `${API_BASE.replace(/^http/i, 'ws')}/api/signaling`;
  }
  if (typeof window !== 'undefined') {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/api/signaling`;
  }
  return 'ws://localhost:3000/api/signaling';
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (sessionTokenMemory) {
    headers.set('Authorization', `Bearer ${sessionTokenMemory}`);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError('Backend API unreachable. Check your connection and retry.', 0);
  }

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text) {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!res.ok) {
    const msg =
      typeof parsed.error === 'string' && parsed.error
        ? parsed.error
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }

  return parsed as unknown as T;
}

// =========================================================================
// 1. AUTH & MULTI-WALLET IDENTITY
// =========================================================================

export async function fetchMe(): Promise<{
  sessionToken?: string;
  profile: UserProfileState;
  wallet: WalletState;
  sponsorDeals: SponsorDeal[];
}> {
  const data = await requestJson<{
    sessionToken?: string;
    profile: UserProfileState;
    wallet: WalletState;
    sponsorDeals: SponsorDeal[];
  }>('/api/me');
  if (data.sessionToken) {
    setSessionToken(data.sessionToken);
  }
  return data;
}

export async function updateMe(payload: {
  activeRole?: ClubRole;
  handle?: string;
  region?: string;
  incrementReferral?: boolean;
}): Promise<{
  profile: UserProfileState;
  wallet: WalletState;
  notifications?: AppNotification[];
}> {
  return requestJson('/api/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function addWalletApi(payload: {
  label: string;
  provider: WalletProvider;
  address: string;
}): Promise<{ wallet: WalletState; notifications?: AppNotification[] }> {
  return requestJson('/api/wallets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function setActiveWalletApi(walletId: string): Promise<{ wallet: WalletState }> {
  return requestJson('/api/wallets/active', {
    method: 'PATCH',
    body: JSON.stringify({ walletId }),
  });
}

export async function renameWalletApi(
  walletId: string,
  label: string
): Promise<{ wallet: WalletState }> {
  return requestJson(`/api/wallets/${encodeURIComponent(walletId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ label }),
  });
}

export async function removeWalletApi(walletId: string): Promise<{ wallet: WalletState }> {
  return requestJson(`/api/wallets/${encodeURIComponent(walletId)}`, {
    method: 'DELETE',
  });
}

export async function depositWalletApi(payload: {
  amountUsdc: number;
  bonusRep?: number;
}): Promise<{ wallet: WalletState }> {
  return requestJson('/api/wallets/deposit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// =========================================================================
// 2. 8 CORE CLUB BASES & CLUB INTERIOR
// =========================================================================

export async function fetchClubs(): Promise<{
  clubs: GameClub[];
  sponsorDeals: SponsorDeal[];
}> {
  return requestJson('/api/clubs');
}

export async function createClubApi(payload: {
  name: string;
  tag: string;
  gameTitle: string;
  genre: GameGenre;
  baseKey?: CoreClubBaseKey;
  region: string;
  accentKey: AccentKey;
  description: string;
}): Promise<{
  club: GameClub;
  group: GroupChannelMetadata;
  notifications?: AppNotification[];
}> {
  return requestJson('/api/clubs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function mutateClubRosterApi(
  clubId: string,
  payload:
    | { action: 'swap'; playerId: string; targetRoleCode: string }
    | { action: 'add'; handle: string; roleCode: string }
): Promise<{ club: GameClub; notifications?: AppNotification[] }> {
  return requestJson(`/api/clubs/${encodeURIComponent(clubId)}/roster`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function appointClubStaffApi(
  clubId: string,
  payload: { seatId: CommandStaffSeatId; holderHandle: string }
): Promise<{ club: GameClub; notifications?: AppNotification[] }> {
  return requestJson(`/api/clubs/${encodeURIComponent(clubId)}/staff`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function mutateClubEventsApi(
  clubId: string,
  payload:
    | { action: 'toggle_join'; eventId: string }
    | {
        action: 'launch';
        title: string;
        kind: ClubEventItem['kind'];
        prizeLabel: string;
        spotsTotal: number;
        startsIn: string;
      }
): Promise<{ club: GameClub; notifications?: AppNotification[] }> {
  return requestJson(`/api/clubs/${encodeURIComponent(clubId)}/events`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function mutateClubSponsorsApi(
  clubId: string,
  payload:
    | {
        action: 'propose';
        brandName: string;
        tagline: string;
        dealType: SponsorDeal['dealType'];
        amountUsdc: number;
      }
    | { action: 'sign' | 'claim'; dealId: string }
): Promise<{
  club: GameClub;
  sponsorDeals: SponsorDeal[];
  wallet?: WalletState;
  notifications?: AppNotification[];
}> {
  return requestJson(`/api/clubs/${encodeURIComponent(clubId)}/sponsors`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// =========================================================================
// 3. LIVE VOICE ROOMS & P2P SIGNALING PEER DISCOVERY
// =========================================================================

export async function fetchPeersAndGroups(): Promise<{
  peers: DirectoryMember[];
  groups: GroupChannelMetadata[];
  voiceParticipants: VoiceParticipant[];
}> {
  return requestJson('/api/peers');
}

export async function createGroupApi(payload: {
  title: string;
  kind: ChatKind;
  gameTitle: string;
  accentKey: AccentKey;
  memberIds: string[];
  peerWalletAddress?: string;
}): Promise<{ group: GroupChannelMetadata }> {
  return requestJson('/api/groups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateGroupMembersApi(
  groupId: string,
  payload: { memberIds?: string[]; pinned?: boolean }
): Promise<{ group: GroupChannelMetadata }> {
  return requestJson(`/api/groups/${encodeURIComponent(groupId)}/members`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// =========================================================================
// 4. STORES, SMART ESCROW, REP STAKING & NOTIFICATIONS
// =========================================================================

export async function fetchStores(): Promise<{
  listings: MarketListing[];
  storefrontItems: StorefrontItem[];
  escrows: EscrowContract[];
}> {
  return requestJson('/api/stores');
}

export async function publishStorefrontApi(payload: {
  ownerScope: 'personal' | 'club';
  title: string;
  type: StorefrontItem['type'];
  game: string;
  priceUsd: number;
  externalUrl: string;
  description: string;
}): Promise<{ item: StorefrontItem; notifications?: AppNotification[] }> {
  return requestJson('/api/stores', {
    method: 'POST',
    body: JSON.stringify({ kind: 'storefront', ...payload }),
  });
}

export async function publishMarketListingApi(payload: {
  title: string;
  game: string;
  genre: GameGenre;
  category: MarketAssetCategory;
  tradeMode: TradeMode;
  priceUsdc: number;
  rentalHours?: number;
  handoverTerms: string;
  externalPreviewUrl: string;
}): Promise<{ listing: MarketListing; notifications?: AppNotification[] }> {
  return requestJson('/api/stores', {
    method: 'POST',
    body: JSON.stringify({ kind: 'listing', ...payload }),
  });
}

export async function deleteStorefrontApi(itemId: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/stores/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

export async function trackStorefrontClickApi(itemId: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/stores/${encodeURIComponent(itemId)}/click`, {
    method: 'POST',
  });
}

export async function startEscrowApi(listingId: string): Promise<{
  contract: EscrowContract;
  group: GroupChannelMetadata;
  wallet: WalletState;
  notifications?: AppNotification[];
}> {
  return requestJson('/api/escrow', {
    method: 'POST',
    body: JSON.stringify({ listingId }),
  });
}

export async function transitionEscrowApi(
  contractId: string,
  action: EscrowAction
): Promise<{
  contract: EscrowContract;
  wallet: WalletState;
  notifications?: AppNotification[];
}> {
  return requestJson('/api/escrow', {
    method: 'POST',
    body: JSON.stringify({ contractId, action }),
  });
}

export async function fetchPredictions(): Promise<{ predictions: FeedPost[] }> {
  return requestJson('/api/predictions');
}

export async function createPredictionApi(payload: {
  predictionLabel: string;
  game: string;
  stakeMultiplier: number;
  externalLink?: string;
}): Promise<{ prediction: FeedPost }> {
  return requestJson('/api/predictions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function mutatePredictionStakeApi(
  payload:
    | { postId: string; action?: 'stake'; amount: number }
    | { postId: string; action: 'vote'; direction: Exclude<VoteDirection, null> }
    | { postId: string; action: 'verify' | 'claim' }
): Promise<{
  prediction: FeedPost;
  wallet: WalletState;
  notifications?: AppNotification[];
}> {
  return requestJson('/api/predictions/stake', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchNotifications(): Promise<{ notifications: AppNotification[] }> {
  return requestJson('/api/notifications');
}

export async function markNotificationsReadApi(id?: string): Promise<{
  notifications: AppNotification[];
}> {
  return requestJson('/api/notifications/read', {
    method: 'PATCH',
    body: JSON.stringify(id ? { id } : {}),
  });
}

// =========================================================================
// 5. WEBRTC SIGNALING & LIVE VOICE WEBSOCKET CLIENT (WS /api/signaling)
// =========================================================================

export type SignalingStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface SignalingHandlers {
  onStatus?: (status: SignalingStatus) => void;
  onPeersUpdate?: (peers: DirectoryMember[]) => void;
  onVoiceUpdate?: (participants: VoiceParticipant[]) => void;
  onRtcSignal?: (msg: {
    type: 'rtc:offer' | 'rtc:answer' | 'rtc:ice';
    fromPeerId: string;
    fromHandle: string;
    fromWalletAddress: string;
    payload: unknown;
  }) => void;
}

export class SignalingSocketClient {
  private ws: WebSocket | null = null;
  private handlers: SignalingHandlers;
  private closedByClient = false;
  private reconnectTimer: number | null = null;
  private retryCount = 0;
  private lastAnnouncement: Record<string, unknown> | null = null;

  constructor(handlers: SignalingHandlers) {
    this.handlers = handlers;
  }

  connect() {
    if (typeof window === 'undefined' || typeof window.WebSocket !== 'function') {
      this.handlers.onStatus?.('disconnected');
      return;
    }
    this.closedByClient = false;
    this.handlers.onStatus?.(this.retryCount > 0 ? 'reconnecting' : 'connecting');

    try {
      const ws = new WebSocket(getSignalingWebSocketUrl());
      this.ws = ws;

      ws.onopen = () => {
        this.retryCount = 0;
        this.handlers.onStatus?.('connected');
        if (this.lastAnnouncement) {
          ws.send(JSON.stringify(this.lastAnnouncement));
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
          if (msg.type === 'signaling:ready' || msg.type === 'peers:update') {
            if (Array.isArray(msg.peers)) {
              this.handlers.onPeersUpdate?.(msg.peers as DirectoryMember[]);
            }
          }
          if (msg.type === 'signaling:ready' || msg.type === 'voice:update') {
            if (Array.isArray(msg.voiceParticipants)) {
              this.handlers.onVoiceUpdate?.(msg.voiceParticipants as VoiceParticipant[]);
            }
          }
          if (msg.type === 'rtc:offer' || msg.type === 'rtc:answer' || msg.type === 'rtc:ice') {
            this.handlers.onRtcSignal?.({
              type: msg.type,
              fromPeerId: String(msg.fromPeerId ?? ''),
              fromHandle: String(msg.fromHandle ?? ''),
              fromWalletAddress: String(msg.fromWalletAddress ?? ''),
              payload: msg.payload,
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (this.closedByClient) {
          this.handlers.onStatus?.('disconnected');
          return;
        }
        this.handlers.onStatus?.('reconnecting');
        const delayMs = Math.min(8000, 800 * Math.pow(1.6, this.retryCount));
        this.retryCount += 1;
        this.reconnectTimer = window.setTimeout(() => this.connect(), delayMs);
      };

      ws.onerror = () => {
        // onclose handles reconnect cleanly
      };
    } catch {
      this.handlers.onStatus?.('disconnected');
    }
  }

  announcePeer(payload: {
    handle: string;
    walletAddress: string;
    role: ClubRole;
    primaryGame?: string;
  }) {
    const packet = { type: 'peer:announce', ...payload };
    this.lastAnnouncement = packet;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(packet));
    }
  }

  joinVoiceRoom(roomId: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'voice:join', roomId }));
    }
  }

  leaveVoiceRoom() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'voice:leave' }));
    }
  }

  setVoiceSpeaking(speaking: boolean, muted: boolean) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'voice:speaking', speaking, muted }));
    }
  }

  sendRtcSignal(
    type: 'rtc:offer' | 'rtc:answer' | 'rtc:ice',
    targetWalletAddress: string,
    payload: unknown
  ) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, targetWalletAddress, payload }));
    }
  }

  close() {
    this.closedByClient = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ws = null;
  }
}
