import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AigameriaHostPreview } from './components/AigameriaHostPreview';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { ChatHubView } from './components/ChatHubView';
import { EscrowFlowDrawer } from './components/EscrowFlowDrawer';
import { FloatingCommsDrawer } from './components/FloatingCommsDrawer';
import { LoadingGate } from './components/LoadingGate';
import { MarketStoreHubView } from './components/MarketStoreHubView';
import {
  NotificationCenterDrawer,
  NotificationToastStack,
} from './components/NotificationSystem';
import { OmniSearchBar } from './components/OmniSearchBar';
import { ProfileWalletView } from './components/ProfileWalletView';
import { TopNav } from './components/TopNav';
import { UniversalClubsView } from './components/UniversalClubsView';
import { ASSETS, CREW_MILESTONES } from './data/worldData';
import {
  addWalletApi,
  ApiError,
  appointClubStaffApi,
  createClubApi,
  createGroupApi,
  createPredictionApi,
  deleteStorefrontApi,
  depositWalletApi,
  fetchClubs,
  fetchMe,
  fetchNotifications,
  fetchPeersAndGroups,
  fetchPredictions,
  fetchStores,
  markNotificationsReadApi,
  mutateClubEventsApi,
  mutateClubRosterApi,
  mutateClubSponsorsApi,
  mutatePredictionStakeApi,
  publishMarketListingApi,
  publishStorefrontApi,
  removeWalletApi,
  renameWalletApi,
  setActiveWalletApi,
  SignalingSocketClient,
  startEscrowApi,
  trackStorefrontClickApi,
  transitionEscrowApi,
  updateGroupMembersApi,
  updateMe,
  type GroupChannelMetadata,
  type SignalingStatus,
} from './services/apiClient';
import type {
  AccentKey,
  AppNotification,
  ChatConversation,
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
  HubTab,
  MarketListing,
  NotificationCategory,
  SponsorDeal,
  StorefrontItem,
  UserProfileState,
  VoiceParticipant,
  VoteDirection,
  WalletProvider,
  WalletState,
} from './types/hub';
import {
  appendChatMessage,
  buildNotification,
  evaluateCrewProgress,
  getTotalUnreadCount,
  inferGenreFromGameTitle,
  type EscrowAction,
} from './utils/hubLogic';
import { deriveSafetyFingerprint, shortenWalletAddress } from './utils/p2pCrypto';

function nowTimeLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

const EMPTY_PROFILE: UserProfileState = {
  handle: 'Player',
  displayName: 'Player',
  activeRole: 'Player',
  region: 'EU-West',
  highlightUrl: '',
  availableForTryout: false,
  referrals: 0,
  squadMatches: 0,
  inviteCode: '',
};

const EMPTY_WALLET: WalletState = {
  connected: false,
  provider: 'MetaMask',
  address: '',
  activeWalletId: '',
  wallets: [],
  usdcBalance: 0,
  availableRep: 0,
  stakedRep: 0,
  lifetimeRepEarned: 0,
};

function mergeGroupMetadataIntoConversations(
  groups: GroupChannelMetadata[],
  existing: ChatConversation[]
): ChatConversation[] {
  const existingMap = new Map(existing.map((c) => [c.id, c]));
  const merged: ChatConversation[] = groups.map((g) => {
    const prev = existingMap.get(g.id);
    if (prev) {
      return {
        ...prev,
        title: g.title,
        kind: g.kind,
        subtitle: g.subtitle,
        gameTitle: g.gameTitle,
        accentKey: g.accentKey,
        pinned: g.pinned,
        memberIds: g.memberIds,
        peerWalletAddress: g.peerWalletAddress ?? prev.peerWalletAddress,
        linkedClubId: g.linkedClubId ?? prev.linkedClubId,
        linkedEscrowId: g.linkedEscrowId ?? prev.linkedEscrowId,
      };
    }
    return {
      id: g.id,
      title: g.title,
      kind: g.kind,
      subtitle: g.subtitle,
      gameTitle: g.gameTitle,
      accentKey: g.accentKey,
      pinned: g.pinned,
      unreadCount: 0,
      presence: 'online',
      memberIds: g.memberIds,
      isTypingHandle: null,
      peerWalletAddress: g.peerWalletAddress,
      linkedClubId: g.linkedClubId,
      linkedEscrowId: g.linkedEscrowId,
      p2pState: 'direct-webrtc',
      keyVerified: false,
      messages: [
        {
          id: `msg-sys-${g.id}`,
          senderId: 'system',
          senderHandle: 'WebRTC E2EE Protocol',
          text: `P2P channel "${g.title}" ready. Messages encrypt locally via AES-GCM-256 and never touch the server.`,
          timestamp: nowTimeLabel(),
          status: 'read',
          isSystem: true,
          p2pVerified: true,
        },
      ],
    };
  });

  // Preserve any client-only direct P2P conversations not yet registered in groups
  const groupIds = new Set(groups.map((g) => g.id));
  for (const prev of existing) {
    if (!groupIds.has(prev.id)) {
      merged.push(prev);
    }
  }
  return merged;
}

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  // Boot & 4-Tab Spatial OS State (clubs | comms | stores | vault)
  const [isLoading, setIsLoading] = useState(!autostart);
  const [loadProgress, setLoadProgress] = useState(autostart ? 100 : 18);
  const [loadStage, setLoadStage] = useState('Connecting to AIGameria API...');
  const [inHostView, setInHostView] = useState(false);
  const [activeTab, setActiveTab] = useState<HubTab>('clubs');
  const [commsDrawerOpen, setCommsDrawerOpen] = useState(false);
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  // Domain State (100% Hydrated from API — Zero Hardcoded Mock Data)
  const [profile, setProfile] = useState<UserProfileState>(EMPTY_PROFILE);
  const [wallet, setWallet] = useState<WalletState>(EMPTY_WALLET);
  const [clubs, setClubs] = useState<GameClub[]>([]);
  const [sponsorDeals, setSponsorDeals] = useState<SponsorDeal[]>([]);
  const [peers, setPeers] = useState<DirectoryMember[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeChatId, setActiveChatId] = useState<string>('');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [liveToasts, setLiveToasts] = useState<AppNotification[]>([]);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [feedPosts, setFeedPosts] = useState<FeedPost[]>([]);
  const [storefrontItems, setStorefrontItems] = useState<StorefrontItem[]>([]);
  const [marketListings, setMarketListings] = useState<MarketListing[]>([]);
  const [escrows, setEscrows] = useState<EscrowContract[]>([]);
  const [activeEscrowId, setActiveEscrowId] = useState<string | null>(null);

  // Live Signaling & Voice Room State (WS /api/signaling)
  const signalingRef = useRef<SignalingSocketClient | null>(null);
  const [signalingStatus, setSignalingStatus] = useState<SignalingStatus>('connecting');
  const [voiceParticipants, setVoiceParticipants] = useState<VoiceParticipant[]>([]);
  const [activeVoiceRoomId, setActiveVoiceRoomId] = useState<string | null>(null);
  const [voiceMuted, setVoiceMuted] = useState(false);

  // Per-Domain Async Hydration Loading & Error States
  const [loadingMap, setLoadingMap] = useState({
    me: true,
    clubs: true,
    comms: true,
    stores: true,
  });
  const [errorMap, setErrorMap] = useState<{
    me: string | null;
    clubs: string | null;
    comms: string | null;
    stores: string | null;
  }>({
    me: null,
    clubs: null,
    comms: null,
    stores: null,
  });

  const pushToast = useCallback(
    (params: {
      category: NotificationCategory;
      title: string;
      body: string;
      targetTab: HubTab;
      targetId?: string;
    }) => {
      const toast = buildNotification({
        id: `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        ...params,
      });
      setLiveToasts((prev) => [toast, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setLiveToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, 4200);
    },
    []
  );

  const syncServerNotifications = useCallback((serverNotifs?: AppNotification[]) => {
    if (Array.isArray(serverNotifs)) {
      setNotifications(serverNotifs);
    }
  }, []);

  // ===== INITIAL & RETRY HYDRATION FROM BACKEND REST API =====

  const hydrateMe = useCallback(async () => {
    setLoadingMap((prev) => ({ ...prev, me: true }));
    setErrorMap((prev) => ({ ...prev, me: null }));
    try {
      const [meRes, predRes, notifRes] = await Promise.all([
        fetchMe(),
        fetchPredictions(),
        fetchNotifications(),
      ]);
      setProfile(meRes.profile);
      setWallet(meRes.wallet);
      setSponsorDeals(meRes.sponsorDeals);
      setFeedPosts(predRes.predictions);
      setNotifications(notifRes.notifications);
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        me: errorMessage(err, 'Failed to sync Vault & identity from /api/me.'),
      }));
    } finally {
      setLoadingMap((prev) => ({ ...prev, me: false }));
    }
  }, []);

  const hydrateClubs = useCallback(async () => {
    setLoadingMap((prev) => ({ ...prev, clubs: true }));
    setErrorMap((prev) => ({ ...prev, clubs: null }));
    try {
      const res = await fetchClubs();
      setClubs(res.clubs);
      setSponsorDeals(res.sponsorDeals);
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        clubs: errorMessage(err, 'Failed to load clubs from /api/clubs.'),
      }));
    } finally {
      setLoadingMap((prev) => ({ ...prev, clubs: false }));
    }
  }, []);

  const hydrateComms = useCallback(async () => {
    setLoadingMap((prev) => ({ ...prev, comms: true }));
    setErrorMap((prev) => ({ ...prev, comms: null }));
    try {
      const res = await fetchPeersAndGroups();
      setPeers(res.peers);
      setVoiceParticipants(res.voiceParticipants);
      setConversations((prev) => {
        const next = mergeGroupMetadataIntoConversations(res.groups, prev);
        setActiveChatId((curr) => (curr && next.some((c) => c.id === curr) ? curr : next[0]?.id ?? ''));
        return next;
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        comms: errorMessage(err, 'Failed to load P2P peers from /api/peers.'),
      }));
    } finally {
      setLoadingMap((prev) => ({ ...prev, comms: false }));
    }
  }, []);

  const hydrateStores = useCallback(async () => {
    setLoadingMap((prev) => ({ ...prev, stores: true }));
    setErrorMap((prev) => ({ ...prev, stores: null }));
    try {
      const res = await fetchStores();
      setMarketListings(res.listings);
      setStorefrontItems(res.storefrontItems);
      setEscrows(res.escrows);
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        stores: errorMessage(err, 'Failed to load stores from /api/stores.'),
      }));
    } finally {
      setLoadingMap((prev) => ({ ...prev, stores: false }));
    }
  }, []);

  // Run full hydration on mount
  useEffect(() => {
    let active = true;
    const boot = async () => {
      if (!autostart) {
        setLoadProgress(42);
        setLoadStage('Hydrating Vault, Clubs, Stores & P2P Signaling...');
      }
      await Promise.allSettled([hydrateMe(), hydrateClubs(), hydrateComms(), hydrateStores()]);
      if (!active) return;
      setLoadProgress(100);
      setLoadStage('AIGameria Social OS Live');
      if (!autostart) {
        window.setTimeout(() => {
          if (active) setIsLoading(false);
        }, 220);
      }
    };
    boot();
    return () => {
      active = false;
    };
  }, [autostart, hydrateMe, hydrateClubs, hydrateComms, hydrateStores]);

  // ===== REAL WEBSOCKET SIGNALING CONNECTION (WS /api/signaling) =====

  useEffect(() => {
    const client = new SignalingSocketClient({
      onStatus: (status) => setSignalingStatus(status),
      onPeersUpdate: (livePeers) => setPeers(livePeers),
      onVoiceUpdate: (participants) => setVoiceParticipants(participants),
      onRtcSignal: (signal) => {
        pushToast({
          category: 'chat',
          title: `WebRTC ${signal.type.replace('rtc:', '').toUpperCase()}`,
          body: `Received P2P signaling frame from @${signal.fromHandle || 'peer'}.`,
          targetTab: 'comms',
        });
      },
    });
    signalingRef.current = client;
    client.connect();
    return () => {
      client.close();
      signalingRef.current = null;
    };
  }, [pushToast]);

  // Announce active identity over WebRTC signaling whenever wallet or profile changes
  useEffect(() => {
    if (!signalingRef.current) return;
    signalingRef.current.announcePeer({
      handle: profile.handle,
      walletAddress: wallet.address,
      role: profile.activeRole,
      primaryGame: 'AIGameria OS',
    });
  }, [profile.handle, profile.activeRole, wallet.address]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, selectedClubId]);

  // Derived counters & dynamic backdrop
  const unreadChatCount = useMemo(() => getTotalUnreadCount(conversations), [conversations]);
  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const crewProgress = useMemo(
    () => evaluateCrewProgress(profile.referrals, profile.squadMatches, CREW_MILESTONES),
    [profile.referrals, profile.squadMatches]
  );
  const escrowFeeWaived = crewProgress.unlockedKeys.has('escrow_fee_waiver');

  const activeClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) ?? null,
    [clubs, selectedClubId]
  );

  const backdropMeta = useMemo(() => {
    if (activeTab === 'clubs' && activeClub) {
      return {
        src: activeClub.theme.heroBackdrop,
        accentHex: activeClub.theme.accentHex,
        key: `club-${activeClub.id}`,
      };
    }
    if (activeTab === 'comms') {
      return { src: ASSETS.neonSyndicate, accentHex: '#22D3EE', key: 'tab-comms' };
    }
    if (activeTab === 'stores') {
      return { src: ASSETS.nightGarage, accentHex: '#FBBF24', key: 'tab-stores' };
    }
    if (activeTab === 'vault') {
      return { src: ASSETS.warRoomCitadel, accentHex: '#F43F94', key: 'tab-vault' };
    }
    return { src: ASSETS.neonSyndicate, accentHex: '#F43F94', key: 'tab-clubs-catalog' };
  }, [activeTab, activeClub]);

  // ===== HANDLERS: LIVE VOICE ROOMS (WS /api/signaling) =====

  const handleToggleVoiceRoom = (roomId: string) => {
    if (!signalingRef.current) return;
    if (activeVoiceRoomId === roomId) {
      signalingRef.current.leaveVoiceRoom();
      setActiveVoiceRoomId(null);
      setVoiceMuted(false);
      return;
    }
    signalingRef.current.joinVoiceRoom(roomId);
    setActiveVoiceRoomId(roomId);
    setVoiceMuted(false);
    pushToast({
      category: 'club',
      title: 'Voice Room Live',
      body: 'Connected via WebRTC signaling channel.',
      targetTab: 'clubs',
    });
  };

  const handleToggleVoiceMute = () => {
    const nextMuted = !voiceMuted;
    setVoiceMuted(nextMuted);
    signalingRef.current?.setVoiceSpeaking(!nextMuted, nextMuted);
  };

  // ===== HANDLERS: UNIVERSAL CLUBS & INTERIOR (REST API) =====

  const handleCreateClub = async (payload: {
    name: string;
    tag: string;
    gameTitle: string;
    genre: GameGenre;
    baseKey?: CoreClubBaseKey;
    region: string;
    accentKey: AccentKey;
    description: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await createClubApi(payload);
      setClubs((prev) => [res.club, ...prev]);
      setConversations((prev) => mergeGroupMetadataIntoConversations([res.group], prev));
      syncServerNotifications(res.notifications);
      setActiveTab('clubs');
      setSelectedClubId(res.club.id);
      pushToast({
        category: 'club',
        title: `Club Launched · [${res.club.tag}] ${res.club.name}`,
        body: `Persisted via API with Roles, Staff, Events & Sponsors.`,
        targetTab: 'clubs',
        targetId: res.club.id,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Could not launch club.') };
    }
  };

  const handleQuickLaunchClub = async (gameTitle: string) => {
    const clean = gameTitle.trim();
    if (clean.length < 2) return;
    const genre = inferGenreFromGameTitle(clean);
    const words = clean.split(/\s+/).filter(Boolean);
    const tagRaw =
      words.length >= 2
        ? words
            .map((w) => w[0])
            .join('')
            .toUpperCase()
        : clean.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
    const tag = tagRaw.length >= 2 ? tagRaw.slice(0, 4) : 'CLUB';

    await handleCreateClub({
      name: `${clean} Club`,
      tag,
      gameTitle: clean,
      genre,
      region: profile.region || 'EU-West',
      accentKey: 'magenta',
      description: `${clean} spatial club`,
    });
  };

  const handleSwapPlayerRole = async (clubId: string, playerId: string, targetRoleCode: string) => {
    try {
      const res = await mutateClubRosterApi(clubId, {
        action: 'swap',
        playerId,
        targetRoleCode,
      });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        clubs: errorMessage(err, 'Failed to swap player role.'),
      }));
    }
  };

  const handleAddRosterMember = async (
    clubId: string,
    handle: string,
    roleCode: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await mutateClubRosterApi(clubId, {
        action: 'add',
        handle,
        roleCode,
      });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: `Roster Added · @${handle.replace(/^@/, '')}`,
        body: `Assigned to ${roleCode} slot.`,
        targetTab: 'clubs',
        targetId: clubId,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to add roster member.') };
    }
  };

  const handleAppointStaff = async (
    clubId: string,
    seatId: CommandStaffSeatId,
    holderHandle: string
  ) => {
    try {
      const res = await appointClubStaffApi(clubId, { seatId, holderHandle });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: `Staff Appointed · @${holderHandle}`,
        body: `Updated Command Staff seat (${seatId}).`,
        targetTab: 'clubs',
        targetId: clubId,
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        clubs: errorMessage(err, 'Failed to appoint command staff.'),
      }));
    }
  };

  const handleToggleJoinEvent = async (clubId: string, eventId: string) => {
    try {
      const res = await mutateClubEventsApi(clubId, { action: 'toggle_join', eventId });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
      syncServerNotifications(res.notifications);
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        clubs: errorMessage(err, 'Failed to update event registration.'),
      }));
    }
  };

  const handleLaunchEvent = async (
    clubId: string,
    payload: {
      title: string;
      kind: ClubEventItem['kind'];
      prizeLabel: string;
      spotsTotal: number;
      startsIn: string;
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await mutateClubEventsApi(clubId, { action: 'launch', ...payload });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: `Event Live · ${payload.title}`,
        body: `${payload.kind} (${payload.prizeLabel}) synced to club.`,
        targetTab: 'clubs',
        targetId: clubId,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to launch event.') };
    }
  };

  const handleProposeSponsor = async (
    clubId: string,
    payload: {
      brandName: string;
      tagline: string;
      dealType: SponsorDeal['dealType'];
      amountUsdc: number;
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await mutateClubSponsorsApi(clubId, { action: 'propose', ...payload });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
      setSponsorDeals(res.sponsorDeals);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: `Sponsor Offer · ${payload.brandName}`,
        body: `$${payload.amountUsdc.toLocaleString()} USDC milestone ready to sign.`,
        targetTab: 'clubs',
        targetId: clubId,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to propose sponsor deal.') };
    }
  };

  const handleSignSponsor = async (clubId: string, dealId: string) => {
    try {
      const res = await mutateClubSponsorsApi(clubId, { action: 'sign', dealId });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
      setSponsorDeals(res.sponsorDeals);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: 'Sponsor Milestone Signed',
        body: 'Deal is now claimable in Vault.',
        targetTab: 'vault',
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        clubs: errorMessage(err, 'Failed to sign sponsor deal.'),
      }));
    }
  };

  const handleClaimSponsorPayout = async (dealId: string) => {
    const deal = sponsorDeals.find((d) => d.id === dealId);
    if (!deal || deal.status !== 'Claimable') return;
    try {
      const res = await mutateClubSponsorsApi(deal.clubId, { action: 'claim', dealId });
      setClubs((prev) => prev.map((c) => (c.id === deal.clubId ? res.club : c)));
      setSponsorDeals(res.sponsorDeals);
      if (res.wallet) setWallet(res.wallet);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: `Claimed $${deal.amountUsdc.toLocaleString()} USDC`,
        body: `${deal.brandName} sponsor payout credited to Vault.`,
        targetTab: 'vault',
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        me: errorMessage(err, 'Failed to claim sponsor payout.'),
      }));
    }
  };

  // ===== HANDLERS: P2P E2EE COMMS (ZERO SERVER MESSAGE STORAGE) =====

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setConversations((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c))
    );
  };

  const handleSendMessage = (
    chatId: string,
    text: string,
    meta?: { cipherPreview?: string; transport?: string }
  ) => {
    // Strictly client-side E2EE delivery — zero message storage on server, zero fake bot replies
    const outgoing = {
      id: `msg-${Date.now()}`,
      senderId: 'me',
      senderHandle: profile.handle,
      senderRole: profile.activeRole,
      text,
      timestamp: nowTimeLabel(),
      status: 'delivered' as const,
      isMe: true,
      p2pVerified: true,
      encryptedCipherPreview: meta?.cipherPreview,
    };

    setConversations((prev) =>
      prev.map((c) => (c.id === chatId ? appendChatMessage(c, outgoing, false) : c))
    );
  };

  const handleTogglePinChat = async (chatId: string) => {
    const target = conversations.find((c) => c.id === chatId);
    if (!target) return;
    const nextPinned = !target.pinned;
    setConversations((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, pinned: nextPinned } : c))
    );
    try {
      await updateGroupMembersApi(chatId, { pinned: nextPinned });
    } catch {
      // Client-only direct threads remain pinned in local session
    }
  };

  const handleToggleVerifyKey = (chatId: string) => {
    const target = conversations.find((c) => c.id === chatId);
    if (!target) return;

    const nextState = !target.keyVerified;
    const fingerprint = deriveSafetyFingerprint(
      wallet.address || profile.handle,
      target.peerWalletAddress ?? target.id
    );
    setConversations((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, keyVerified: nextState } : c))
    );
    pushToast({
      category: 'chat',
      title: nextState
        ? `Key Verified · ${target.title}`
        : `Key Unverified · ${target.title}`,
      body: nextState ? `Fingerprint ${fingerprint} verified.` : 'Cleared local verification.',
      targetTab: 'comms',
      targetId: chatId,
    });
  };

  const handleAcceptActionCard = (chatId: string, messageId: string) => {
    const targetChat = conversations.find((c) => c.id === chatId);
    const targetMsg = targetChat?.messages.find((m) => m.id === messageId);
    if (!targetChat || !targetMsg?.actionCard || targetMsg.actionCard.accepted) return;

    const card = targetMsg.actionCard;
    setConversations((prev) =>
      prev.map((c) =>
        c.id !== chatId
          ? c
          : {
              ...c,
              messages: [
                ...c.messages.map((m) =>
                  m.id === messageId && m.actionCard
                    ? {
                        ...m,
                        actionCard: {
                          ...m.actionCard,
                          accepted: true,
                          statusLabel: 'Signed & Accepted',
                        },
                      }
                    : m
                ),
                {
                  id: `msg-card-ack-${Date.now()}`,
                  senderId: 'system',
                  senderHandle: 'P2P E2EE Protocol',
                  text: `@${profile.handle} signed "${card.title}" (${card.amountLabel}) with ${
                    wallet.address ? shortenWalletAddress(wallet.address) : 'unlinked key'
                  }.`,
                  timestamp: nowTimeLabel(),
                  status: 'read' as const,
                  isSystem: true,
                  p2pVerified: true,
                },
              ],
            }
      )
    );
    if (card.targetEscrowId) {
      setActiveEscrowId(card.targetEscrowId);
    }
  };

  const handleStartDirectByWalletOrPeer = async (payload: {
    peerId?: string;
    handle: string;
    walletAddress: string;
    role?: DirectoryMember['role'];
    game?: string;
    keepInDrawer?: boolean;
  }) => {
    const cleanWallet = payload.walletAddress.trim();
    const existing = conversations.find(
      (c) =>
        c.kind === 'direct' &&
        (c.peerWalletAddress?.toLowerCase() === cleanWallet.toLowerCase() ||
          (payload.peerId && c.memberIds.includes(payload.peerId)))
    );

    if (existing) {
      handleSelectChat(existing.id);
      if (!payload.keepInDrawer) {
        setActiveTab('comms');
        setCommsDrawerOpen(false);
      }
      return;
    }

    const cleanHandle = payload.handle.replace(/^@/, '');
    try {
      const res = await createGroupApi({
        title: `@${cleanHandle}`,
        kind: 'direct',
        gameTitle: payload.game ?? 'Direct Wallet P2P',
        accentKey: 'cyan',
        memberIds: payload.peerId ? ['me', payload.peerId] : ['me'],
        peerWalletAddress: cleanWallet,
      });
      setConversations((prev) => mergeGroupMetadataIntoConversations([res.group], prev));
      setActiveChatId(res.group.id);
      if (!payload.keepInDrawer) {
        setActiveTab('comms');
        setCommsDrawerOpen(false);
      }
      pushToast({
        category: 'chat',
        title: `P2P Opened · @${cleanHandle}`,
        body: `Direct WebRTC E2EE channel ready for ${shortenWalletAddress(cleanWallet)}.`,
        targetTab: 'comms',
        targetId: res.group.id,
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        comms: errorMessage(err, 'Failed to register P2P channel metadata.'),
      }));
    }
  };

  const handleCreateGroup = async (payload: {
    title: string;
    kind: ChatKind;
    gameTitle: string;
    accentKey: AccentKey;
    memberIds: string[];
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await createGroupApi(payload);
      setConversations((prev) => mergeGroupMetadataIntoConversations([res.group], prev));
      setActiveChatId(res.group.id);
      pushToast({
        category: 'chat',
        title: `Group Created · ${res.group.title}`,
        body: 'Metadata synced · Messages stay 100% P2P E2EE.',
        targetTab: 'comms',
        targetId: res.group.id,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Could not create squad channel.') };
    }
  };

  const handleAddMembersToChat = async (chatId: string, memberIds: string[]) => {
    try {
      const res = await updateGroupMembersApi(chatId, { memberIds });
      setConversations((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? {
                ...c,
                memberIds: res.group.memberIds,
              }
            : c
        )
      );
      pushToast({
        category: 'chat',
        title: 'Squad Members Updated',
        body: `${res.group.memberIds.length} peers connected in channel.`,
        targetTab: 'comms',
        targetId: chatId,
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        comms: errorMessage(err, 'Failed to update group members.'),
      }));
    }
  };

  const handleSendRtcSignal = (
    type: 'rtc:offer' | 'rtc:answer' | 'rtc:ice',
    targetWallet: string,
    payload: unknown
  ) => {
    signalingRef.current?.sendRtcSignal(type, targetWallet, payload);
  };

  // ===== HANDLERS: LIVE REP STAKING & PREDICTIONS (REST API) =====

  const handleCreatePrediction = async (payload: {
    predictionLabel: string;
    game: string;
    stakeMultiplier: number;
    externalLink?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await createPredictionApi(payload);
      setFeedPosts((prev) => [res.prediction, ...prev]);
      pushToast({
        category: 'radar_rep',
        title: 'Live Call Published',
        body: `${payload.predictionLabel} (${payload.stakeMultiplier}x REP).`,
        targetTab: 'vault',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to create prediction.') };
    }
  };

  const handleVotePost = async (postId: string, direction: Exclude<VoteDirection, null>) => {
    try {
      const res = await mutatePredictionStakeApi({ postId, action: 'vote', direction });
      setFeedPosts((prev) => prev.map((p) => (p.id === postId ? res.prediction : p)));
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Vote request failed.') }));
    }
  };

  const handleStakeRep = async (
    postId: string,
    amount: number
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await mutatePredictionStakeApi({ postId, action: 'stake', amount });
      setFeedPosts((prev) => prev.map((p) => (p.id === postId ? res.prediction : p)));
      setWallet(res.wallet);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'radar_rep',
        title: `Staked ${amount} REP`,
        body: 'Stake persisted via /api/predictions/stake.',
        targetTab: 'vault',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'REP stake failed.') };
    }
  };

  const handleVerifyPostWin = async (postId: string) => {
    try {
      const res = await mutatePredictionStakeApi({ postId, action: 'verify' });
      setFeedPosts((prev) => prev.map((p) => (p.id === postId ? res.prediction : p)));
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Failed to verify call.') }));
    }
  };

  const handleClaimStake = async (postId: string) => {
    try {
      const res = await mutatePredictionStakeApi({ postId, action: 'claim' });
      setFeedPosts((prev) => prev.map((p) => (p.id === postId ? res.prediction : p)));
      setWallet(res.wallet);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'radar_rep',
        title: 'REP Payout Claimed',
        body: 'Winnings credited to your Vault.',
        targetTab: 'vault',
      });
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Failed to claim REP payout.') }));
    }
  };

  // ===== HANDLERS: STORES & SMART ESCROW (REST API) =====

  const handleAddStorefrontItem = async (
    item: Omit<StorefrontItem, 'id' | 'clicks'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await publishStorefrontApi(item);
      setStorefrontItems((prev) => [res.item, ...prev]);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'escrow',
        title: 'Store Link Live',
        body: `Published "${res.item.title}" via verified HTTPS link.`,
        targetTab: 'stores',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to publish store link.') };
    }
  };

  const handleDeleteStorefrontItem = async (itemId: string) => {
    try {
      await deleteStorefrontApi(itemId);
      setStorefrontItems((prev) => prev.filter((i) => i.id !== itemId));
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        stores: errorMessage(err, 'Failed to delete store item.'),
      }));
    }
  };

  const handleTrackStorefrontClick = (itemId: string) => {
    setStorefrontItems((prev) =>
      prev.map((i) => (i.id === itemId ? { ...i, clicks: i.clicks + 1 } : i))
    );
    trackStorefrontClickApi(itemId).catch(() => {});
  };

  const handleAddMarketListing = async (
    listing: Omit<MarketListing, 'id' | 'verifiedMetadataHash' | 'sellerHandle' | 'sellerRep'>
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await publishMarketListingApi(listing);
      setMarketListings((prev) => [res.listing, ...prev]);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'escrow',
        title: 'Listing Live on Stores',
        body: `"${res.listing.title}" (${res.listing.priceUsdc} USDC) protected by Smart Escrow.`,
        targetTab: 'stores',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to publish listing.') };
    }
  };

  const handleStartEscrow = async (
    listing: MarketListing
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await startEscrowApi(listing.id);
      setWallet(res.wallet);
      setEscrows((prev) => [res.contract, ...prev]);
      setActiveEscrowId(res.contract.id);
      setConversations((prev) => mergeGroupMetadataIntoConversations([res.group], prev));
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'escrow',
        title: `Escrow #${res.contract.id} Locked`,
        body: `Secured ${listing.priceUsdc} USDC for "${listing.title}".`,
        targetTab: 'vault',
        targetId: res.contract.id,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Could not start smart escrow.') };
    }
  };

  const handleEscrowAction = async (contractId: string, action: EscrowAction) => {
    try {
      const res = await transitionEscrowApi(contractId, action);
      setEscrows((prev) => prev.map((c) => (c.id === contractId ? res.contract : c)));
      setWallet(res.wallet);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'escrow',
        title: `Escrow ${contractId} Updated`,
        body: `Advanced to ${res.contract.status.replace('_', ' ')}.`,
        targetTab: 'vault',
        targetId: contractId,
      });
    } catch (err) {
      setErrorMap((prev) => ({
        ...prev,
        stores: errorMessage(err, 'Failed to update escrow state.'),
      }));
    }
  };

  // ===== HANDLERS: VAULT & MULTI-WALLET IDENTITY (REST API) =====

  const handleSelectRole = async (role: ClubRole) => {
    try {
      const res = await updateMe({ activeRole: role });
      setProfile(res.profile);
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Failed to update role.') }));
    }
  };

  const handleRecruitReferral = async () => {
    try {
      const res = await updateMe({ incrementReferral: true });
      setProfile(res.profile);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'club',
        title: 'Crew Referral Logged',
        body: `Total crew referrals: ${res.profile.referrals}.`,
        targetTab: 'vault',
      });
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Failed to log referral.') }));
    }
  };

  const handleAddWallet = async (payload: {
    label: string;
    provider: WalletProvider;
    address: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await addWalletApi(payload);
      setWallet(res.wallet);
      syncServerNotifications(res.notifications);
      pushToast({
        category: 'escrow',
        title: `Wallet Linked · ${payload.label || payload.provider}`,
        body: `Active identity: ${shortenWalletAddress(payload.address)}.`,
        targetTab: 'vault',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Could not link wallet.') };
    }
  };

  const handleSwitchWallet = async (walletId: string) => {
    const target = wallet.wallets.find((w) => w.id === walletId);
    if (!target || target.id === wallet.activeWalletId) return;
    try {
      const res = await setActiveWalletApi(walletId);
      setWallet(res.wallet);
      pushToast({
        category: 'escrow',
        title: `Switched Identity · ${target.label}`,
        body: `Active wallet: ${shortenWalletAddress(target.address)}.`,
        targetTab: 'vault',
      });
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Failed to switch wallet.') }));
    }
  };

  const handleRenameWallet = async (walletId: string, label: string) => {
    try {
      const res = await renameWalletApi(walletId, label);
      setWallet(res.wallet);
    } catch (err) {
      setErrorMap((prev) => ({ ...prev, me: errorMessage(err, 'Failed to rename wallet.') }));
    }
  };

  const handleRemoveWallet = async (walletId: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await removeWalletApi(walletId);
      setWallet(res.wallet);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Failed to remove wallet.') };
    }
  };

  const handleTopUpDemoUsdc = async (
    amount: number
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await depositWalletApi({ amountUsdc: amount, bonusRep: 100 });
      setWallet(res.wallet);
      pushToast({
        category: 'escrow',
        title: `Deposited $${amount.toLocaleString()} USDC`,
        body: '+100 REP credited to Vault.',
        targetTab: 'vault',
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: errorMessage(err, 'Deposit failed.') };
    }
  };

  const handleActivateNotification = (notif: AppNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    markNotificationsReadApi(notif.id).catch(() => {});
    setLiveToasts((prev) => prev.filter((t) => t.id !== notif.id));
    setNotifDrawerOpen(false);
    setActiveTab(notif.targetTab);

    if (notif.targetTab === 'clubs' && notif.targetId) {
      setSelectedClubId(notif.targetId);
    } else if (notif.targetTab === 'comms' && notif.targetId) {
      handleSelectChat(notif.targetId);
    } else if (notif.targetTab === 'vault' && notif.targetId?.startsWith('ESC-')) {
      setActiveEscrowId(notif.targetId);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      const res = await markNotificationsReadApi();
      setNotifications(res.notifications);
    } catch {
      // ignore transient error
    }
  };

  const activeEscrowContract = useMemo(
    () => escrows.find((e) => e.id === activeEscrowId) ?? null,
    [escrows, activeEscrowId]
  );

  if (inHostView) {
    return (
      <AigameriaHostPreview
        totalClubs={clubs.length}
        unreadChats={unreadChatCount}
        onEnterSocial={(tab) => {
          if (tab) setActiveTab(tab);
          setInHostView(false);
        }}
      />
    );
  }

  return (
    <div className="relative min-h-[100dvh] bg-[#06080E] text-slate-100">
      <LoadingGate visible={isLoading} progress={loadProgress} stageLabel={loadStage} />

      <AmbientBackdrop
        backdropSrc={backdropMeta.src}
        accentHex={backdropMeta.accentHex}
        sceneKey={backdropMeta.key}
      />

      <div className="relative z-10 flex min-h-[100dvh] flex-col">
        <TopNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            if (tab === 'clubs') {
              setSelectedClubId(null);
            }
            if (tab === 'comms') {
              setCommsDrawerOpen(false);
            }
          }}
          onReturnToHost={() => setInHostView(true)}
          unreadChatCount={unreadChatCount}
          unreadNotifCount={unreadNotifCount}
          availableRep={wallet.availableRep}
          onOpenNotifications={() => setNotifDrawerOpen(true)}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 pb-24 pt-4 sm:px-6 sm:pt-6 lg:pb-12">
          {/* Instant Omni-Search (>=2 chars) + 1-Tap Launch Any Game Club */}
          <OmniSearchBar
            clubs={clubs}
            peers={peers}
            stores={storefrontItems}
            onSelectClub={(clubId) => {
              setActiveTab('clubs');
              setSelectedClubId(clubId);
            }}
            onStartP2PWithPeer={(peer) => {
              handleStartDirectByWalletOrPeer({
                peerId: peer.id,
                handle: peer.handle,
                walletAddress: peer.walletAddress,
                role: peer.role,
                game: peer.primaryGame,
              });
            }}
            onSelectStoreItem={(item) => {
              handleTrackStorefrontClick(item.id);
              setActiveTab('stores');
            }}
            onQuickLaunchClub={handleQuickLaunchClub}
          />

          <motion.div
            key={`${activeTab}-${activeTab === 'clubs' ? (selectedClubId ?? 'catalog') : 'main'}`}
            initial={{ opacity: 0, y: 8, scale: 0.995 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'clubs' && (
              <UniversalClubsView
                clubs={clubs}
                sponsorDeals={sponsorDeals}
                loading={loadingMap.clubs}
                error={errorMap.clubs}
                onRetry={hydrateClubs}
                selectedClubId={selectedClubId}
                onSelectClub={setSelectedClubId}
                directory={peers}
                voiceParticipants={voiceParticipants}
                activeVoiceRoomId={activeVoiceRoomId}
                voiceMuted={voiceMuted}
                onToggleVoiceRoom={handleToggleVoiceRoom}
                onToggleVoiceMute={handleToggleVoiceMute}
                onCreateClub={handleCreateClub}
                onOpenClubChat={(chatGroupId) => {
                  handleSelectChat(chatGroupId);
                  setActiveTab('comms');
                }}
                onSwapPlayerRole={handleSwapPlayerRole}
                onAddRosterMember={handleAddRosterMember}
                onAppointStaff={handleAppointStaff}
                onToggleJoinEvent={handleToggleJoinEvent}
                onLaunchEvent={handleLaunchEvent}
                onProposeSponsor={handleProposeSponsor}
                onSignSponsor={handleSignSponsor}
              />
            )}

            {activeTab === 'comms' && (
              <ChatHubView
                conversations={conversations}
                activeChatId={activeChatId}
                activeWalletAddress={wallet.address}
                loading={loadingMap.comms}
                error={errorMap.comms}
                onRetry={hydrateComms}
                signalingStatus={signalingStatus}
                onSendRtcSignal={handleSendRtcSignal}
                onSelectChat={handleSelectChat}
                directory={peers}
                onSendMessage={handleSendMessage}
                onTogglePin={handleTogglePinChat}
                onToggleVerifyKey={handleToggleVerifyKey}
                onAcceptActionCard={handleAcceptActionCard}
                onCreateGroup={handleCreateGroup}
                onAddMembers={handleAddMembersToChat}
                onStartDirectByWalletOrPeer={handleStartDirectByWalletOrPeer}
                onJumpToClub={(clubId) => {
                  setSelectedClubId(clubId);
                  setActiveTab('clubs');
                }}
                onJumpToEscrow={(escrowId) => {
                  setActiveEscrowId(escrowId);
                }}
              />
            )}

            {activeTab === 'stores' && (
              <MarketStoreHubView
                listings={marketListings}
                storefrontItems={storefrontItems}
                loading={loadingMap.stores}
                error={errorMap.stores}
                onRetry={hydrateStores}
                walletConnected={wallet.connected}
                usdcBalance={wallet.usdcBalance}
                escrowFeeWaived={escrowFeeWaived}
                activeEscrowCount={escrows.filter((e) => e.status !== 'settled').length}
                onAddListing={handleAddMarketListing}
                onStartEscrow={handleStartEscrow}
                onAddStorefrontItem={handleAddStorefrontItem}
                onDeleteStorefrontItem={handleDeleteStorefrontItem}
                onTrackStorefrontClick={handleTrackStorefrontClick}
                onOpenWallet={() => setActiveTab('vault')}
              />
            )}

            {activeTab === 'vault' && (
              <ProfileWalletView
                profile={profile}
                loading={loadingMap.me}
                error={errorMap.me}
                onRetry={hydrateMe}
                onSelectRole={handleSelectRole}
                onRecruitReferral={handleRecruitReferral}
                wallet={wallet}
                escrows={escrows}
                sponsorDeals={sponsorDeals}
                posts={feedPosts}
                unreadNotifCount={unreadNotifCount}
                onOpenNotifications={() => setNotifDrawerOpen(true)}
                onClaimSponsorPayout={handleClaimSponsorPayout}
                onAddWallet={handleAddWallet}
                onSwitchWallet={handleSwitchWallet}
                onRenameWallet={handleRenameWallet}
                onRemoveWallet={handleRemoveWallet}
                onTopUpDemoUsdc={handleTopUpDemoUsdc}
                onOpenEscrowDrawer={(id) => setActiveEscrowId(id)}
                onCreatePrediction={handleCreatePrediction}
                onVotePost={handleVotePost}
                onStakeRep={handleStakeRep}
                onVerifyPostWin={handleVerifyPostWin}
                onClaimStake={handleClaimStake}
              />
            )}
          </motion.div>
        </main>
      </div>

      {/* Floating 3D Smartphone P2P Comms Drawer (accessible from any non-Comms screen) */}
      {activeTab !== 'comms' && (
        <FloatingCommsDrawer
          open={commsDrawerOpen}
          onOpenChange={setCommsDrawerOpen}
          conversations={conversations}
          activeChatId={activeChatId}
          directory={peers}
          unreadCount={unreadChatCount}
          onSelectChat={handleSelectChat}
          onStartDirectWithPeer={(peer) => {
            handleStartDirectByWalletOrPeer({
              peerId: peer.id,
              handle: peer.handle,
              walletAddress: peer.walletAddress,
              role: peer.role,
              game: peer.primaryGame,
              keepInDrawer: true,
            });
          }}
          onSendMessage={handleSendMessage}
          onAcceptActionCard={handleAcceptActionCard}
          onOpenFullChats={() => {
            setCommsDrawerOpen(false);
            setActiveTab('comms');
          }}
        />
      )}

      {/* Global Interactive Drawers & Live Toasts */}
      <NotificationToastStack
        toasts={liveToasts}
        onDismiss={(id) => setLiveToasts((prev) => prev.filter((t) => t.id !== id))}
        onActivate={handleActivateNotification}
      />

      <NotificationCenterDrawer
        open={notifDrawerOpen}
        notifications={notifications}
        onClose={() => setNotifDrawerOpen(false)}
        onMarkAllRead={handleMarkAllNotificationsRead}
        onActivateNotification={handleActivateNotification}
      />

      <EscrowFlowDrawer
        contract={activeEscrowContract}
        onClose={() => setActiveEscrowId(null)}
        onEscrowAction={handleEscrowAction}
        onOpenWallet={() => setActiveTab('vault')}
      />
    </div>
  );
}
