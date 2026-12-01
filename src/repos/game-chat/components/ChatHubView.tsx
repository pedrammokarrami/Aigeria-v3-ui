import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Compass,
  Copy,
  Fingerprint,
  KeyRound,
  Lock,
  MessageSquare,
  Pin,
  PinOff,
  Plus,
  Radio,
  Search,
  Send,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type { SignalingStatus } from '../services/apiClient';
import type {
  AccentKey,
  ChatConversation,
  ChatKind,
  DirectoryMember,
} from '../types/hub';
import {
  ACCENT_TOKENS,
  getPortraitForHandle,
  validateWalletAddress,
} from '../utils/hubLogic';
import {
  deriveSafetyFingerprint,
  LocalP2PE2EESession,
  shortenWalletAddress,
} from '../utils/p2pCrypto';
import { ApiErrorBanner, SpatialEmptyCard, SpatialLoadingSkeleton } from './AsyncStateViews';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface ChatHubViewProps {
  conversations: ChatConversation[];
  activeChatId: string;
  activeWalletAddress: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  signalingStatus: SignalingStatus;
  onSendRtcSignal?: (
    type: 'rtc:offer' | 'rtc:answer' | 'rtc:ice',
    targetWallet: string,
    payload: unknown
  ) => void;
  onSelectChat: (chatId: string) => void;
  directory: DirectoryMember[];
  onSendMessage: (
    chatId: string,
    text: string,
    meta?: { cipherPreview?: string; transport?: string }
  ) => void;
  onTogglePin: (chatId: string) => void;
  onToggleVerifyKey: (chatId: string) => void;
  onAcceptActionCard: (chatId: string, messageId: string) => void;
  onCreateGroup: (payload: {
    title: string;
    kind: ChatKind;
    gameTitle: string;
    accentKey: AccentKey;
    memberIds: string[];
  }) => Promise<{ ok: boolean; error?: string }> | void;
  onAddMembers: (chatId: string, memberIds: string[]) => void;
  onStartDirectByWalletOrPeer: (payload: {
    peerId?: string;
    handle: string;
    walletAddress: string;
    role?: DirectoryMember['role'];
    game?: string;
  }) => void;
  onJumpToClub: (clubId: string) => void;
  onJumpToEscrow: (escrowId: string) => void;
}

const KIND_FILTERS: Array<{
  id: 'all' | ChatKind;
  label: string;
  photoSrc: string;
  tone: Photo3DTone;
}> = [
  { id: 'all', label: 'All', photoSrc: ASSETS.neonSyndicate, tone: 'cyan' },
  { id: 'direct', label: 'Direct', photoSrc: ASSETS.tacticalBunker, tone: 'emerald' },
  { id: 'club-supergroup', label: 'Clubs', photoSrc: ASSETS.strikerPitch, tone: 'magenta' },
  { id: 'squad-lobby', label: 'Squads', photoSrc: ASSETS.veloxArena, tone: 'gold' },
  { id: 'escrow-deal', label: 'Escrow', photoSrc: ASSETS.warRoomCitadel, tone: 'emerald' },
];

const GROUP_KIND_SPECS: Array<{
  kind: ChatKind;
  label: string;
  photoSrc: string;
  tone: Photo3DTone;
}> = [
  { kind: 'squad-lobby', label: 'Squad', photoSrc: ASSETS.veloxArena, tone: 'cyan' },
  { kind: 'club-supergroup', label: 'Club', photoSrc: ASSETS.strikerPitch, tone: 'magenta' },
  { kind: 'escrow-deal', label: 'Escrow', photoSrc: ASSETS.warRoomCitadel, tone: 'emerald' },
];

export function ChatHubView({
  conversations,
  activeChatId,
  activeWalletAddress,
  loading = false,
  error = null,
  onRetry,
  signalingStatus,
  onSendRtcSignal,
  onSelectChat,
  directory,
  onSendMessage,
  onTogglePin,
  onToggleVerifyKey,
  onAcceptActionCard,
  onCreateGroup,
  onAddMembers,
  onStartDirectByWalletOrPeer,
  onJumpToClub,
  onJumpToEscrow,
}: ChatHubViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | ChatKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftText, setDraftText] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(false);

  // Live P2P WebRTC + WebCrypto Session
  const p2pSessionRef = useRef<LocalP2PE2EESession | null>(null);
  const [p2pTransportLabel, setP2pTransportLabel] = useState<string>('E2EE · P2P Direct');
  const [manualOfferSdp, setManualOfferSdp] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Modals / Mode Panels
  const [showNewGroupModal, setShowNewGroupModal] = useState(false);
  const [showAddMembersModal, setShowAddMembersModal] = useState(false);
  const [showFindPeerModal, setShowFindPeerModal] = useState(false);
  const [showSafetyModal, setShowSafetyModal] = useState(false);

  // New group state
  const [groupTitle, setGroupTitle] = useState('');
  const [groupKind, setGroupKind] = useState<ChatKind>('squad-lobby');
  const [groupGame, setGroupGame] = useState('');
  const [groupAccent, setGroupAccent] = useState<AccentKey>('magenta');
  const [selectedNewMemberIds, setSelectedNewMemberIds] = useState<string[]>([]);
  const [groupError, setGroupError] = useState<string | null>(null);
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Add members state
  const [pendingAddIds, setPendingAddIds] = useState<string[]>([]);
  const [addMemberFilter, setAddMemberFilter] = useState('');

  // Find Friend by Handle / Wallet Address state
  const [peerSearchInput, setPeerSearchInput] = useState('');
  const [peerError, setPeerError] = useState<string | null>(null);

  const messagesFeedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const session = new LocalP2PE2EESession();
    p2pSessionRef.current = session;
    let active = true;
    session.init().then((res) => {
      if (!active) return;
      setP2pTransportLabel(
        res.transport === 'webrtc-datachannel'
          ? 'E2EE · P2P Direct'
          : 'E2EE · P2P Direct'
      );
    });
    return () => {
      active = false;
      session.close();
    };
  }, []);

  useEffect(() => {
    const anyModalOpen =
      showNewGroupModal || showAddMembersModal || showFindPeerModal || showSafetyModal;
    if (!anyModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNewGroupModal(false);
        setShowAddMembersModal(false);
        setShowFindPeerModal(false);
        setShowSafetyModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNewGroupModal, showAddMembersModal, showFindPeerModal, showSafetyModal]);

  const safeGroupAccent: AccentKey = groupAccent in ACCENT_TOKENS ? groupAccent : 'magenta';

  const memberById = useMemo(() => {
    const map = new Map<string, DirectoryMember>();
    for (const m of directory) map.set(m.id, m);
    return map;
  }, [directory]);

  const getChatAvatar = (chat: ChatConversation): string => {
    const otherId = chat.memberIds.find((id) => id !== 'me');
    const other = otherId ? memberById.get(otherId) : undefined;
    if (other) return other.avatarUrl ?? getPortraitForHandle(other.handle);
    if (chat.kind === 'direct') return getPortraitForHandle(chat.title);
    if (chat.kind === 'escrow-deal') return ASSETS.warRoomCitadel;
    if (chat.kind === 'club-supergroup') return ASSETS.strikerPitch;
    return ASSETS.veloxArena;
  };

  const sortedFilteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations
      .filter((c) => {
        const k = kindFilter === 'all' || c.kind === kindFilter;
        if (!k) return false;
        if (!q) return true;
        const lastMsg = c.messages[c.messages.length - 1]?.text.toLowerCase() ?? '';
        return (
          c.title.toLowerCase().includes(q) ||
          c.subtitle.toLowerCase().includes(q) ||
          (c.gameTitle?.toLowerCase().includes(q) ?? false) ||
          (c.peerWalletAddress?.toLowerCase().includes(q) ?? false) ||
          lastMsg.includes(q)
        );
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [conversations, kindFilter, searchQuery]);

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) ?? conversations[0] ?? null,
    [conversations, activeChatId]
  );

  const activePeerWallet = useMemo(() => {
    if (!activeChat) return '';
    if (activeChat.peerWalletAddress) return activeChat.peerWalletAddress;
    const otherId = activeChat.memberIds.find((id) => id !== 'me');
    const other = otherId ? memberById.get(otherId) : undefined;
    return other?.walletAddress ?? '';
  }, [activeChat, memberById]);

  const safetyFingerprint = useMemo(
    () =>
      deriveSafetyFingerprint(
        activeWalletAddress || 'unlinked-local',
        activePeerWallet || activeChat?.id || 'pending-peer'
      ),
    [activeWalletAddress, activePeerWallet, activeChat?.id]
  );

  useEffect(() => {
    if (messagesFeedRef.current) {
      messagesFeedRef.current.scrollTop = messagesFeedRef.current.scrollHeight;
    }
  }, [activeChat?.id, activeChat?.messages.length, activeChat?.isTypingHandle]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat) return;
    const trimmed = draftText.trim();
    if (!trimmed) return;
    setDraftText('');

    let cipherPreview: string | undefined;
    let transport: string | undefined;
    if (p2pSessionRef.current) {
      const envelope = await p2pSessionRef.current.sendEncrypted(trimmed);
      cipherPreview = envelope.cipherPreview;
      transport = envelope.transport;
    }
    onSendMessage(activeChat.id, trimmed, { cipherPreview, transport });
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (groupTitle.trim().length < 2) {
      setGroupError('Enter a squad name (2+ chars).');
      return;
    }
    setCreatingGroup(true);
    const res = await onCreateGroup({
      title: groupTitle.trim(),
      kind: groupKind,
      gameTitle: groupGame.trim() || 'Multi-Genre',
      accentKey: safeGroupAccent,
      memberIds: ['me', ...selectedNewMemberIds],
    });
    setCreatingGroup(false);
    if (res && !res.ok) {
      setGroupError(res.error ?? 'Could not create squad channel.');
      return;
    }
    setGroupTitle('');
    setSelectedNewMemberIds([]);
    setGroupError(null);
    setShowNewGroupModal(false);
    setMobileShowThread(true);
  };

  const handleConfirmAddMembers = () => {
    if (!activeChat || pendingAddIds.length === 0) return;
    onAddMembers(activeChat.id, pendingAddIds);
    setPendingAddIds([]);
    setAddMemberFilter('');
    setShowAddMembersModal(false);
  };

  const addableMembers = useMemo(() => {
    if (!activeChat) return [];
    const current = new Set(activeChat.memberIds);
    const q = addMemberFilter.trim().toLowerCase();
    return directory.filter((m) => {
      if (current.has(m.id)) return false;
      if (!q) return true;
      return (
        m.handle.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q) ||
        m.walletAddress.toLowerCase().includes(q)
      );
    });
  }, [activeChat, directory, addMemberFilter]);

  const matchingDirectoryPeers = useMemo(() => {
    const q = peerSearchInput.trim().toLowerCase();
    return directory.filter((m) => {
      if (m.id === 'me') return false;
      if (!q) return true;
      return (
        m.handle.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q) ||
        m.walletAddress.toLowerCase().includes(q) ||
        m.primaryGame.toLowerCase().includes(q)
      );
    });
  }, [directory, peerSearchInput]);

  const handleStartDirectByAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = peerSearchInput.trim();
    if (!raw) {
      setPeerError('Enter @handle or 0x... / Solana wallet.');
      return;
    }
    const found = directory.find(
      (m) =>
        m.id !== 'me' &&
        (m.handle.toLowerCase() === raw.replace(/^@/, '').toLowerCase() ||
          m.walletAddress.toLowerCase() === raw.toLowerCase())
    );
    if (found) {
      onStartDirectByWalletOrPeer({
        peerId: found.id,
        handle: found.handle,
        walletAddress: found.walletAddress,
        role: found.role,
        game: found.primaryGame,
      });
      setPeerSearchInput('');
      setPeerError(null);
      setShowFindPeerModal(false);
      setMobileShowThread(true);
      return;
    }

    const walletCheck = validateWalletAddress(raw);
    if (!walletCheck.valid) {
      setPeerError('Paste a valid EVM (0x...) or Solana wallet address.');
      return;
    }
    onStartDirectByWalletOrPeer({
      handle: `Peer_${raw.slice(0, 6)}`,
      walletAddress: raw,
      role: 'Player',
      game: 'Direct Wallet P2P',
    });
    setPeerSearchInput('');
    setPeerError(null);
    setShowFindPeerModal(false);
    setMobileShowThread(true);
  };

  const handleGenerateManualSdp = async () => {
    if (!p2pSessionRef.current) return;
    const token = await p2pSessionRef.current.createManualOfferSdp();
    setManualOfferSdp(token);
    if (activePeerWallet && onSendRtcSignal) {
      onSendRtcSignal('rtc:offer', activePeerWallet, { sdp: token });
    }
  };

  const handleCopySafety = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(safetyFingerprint).catch(() => {});
    }
    setCopiedKey(true);
    window.setTimeout(() => setCopiedKey(false), 1800);
  };

  const livePeers = useMemo(() => directory.filter((m) => m.id !== 'me'), [directory]);

  if (loading && conversations.length === 0 && !error) {
    return <SpatialLoadingSkeleton cards={3} />;
  }

  return (
    <div className="space-y-4">
      {error && onRetry && <ApiErrorBanner message={error} onRetry={onRetry} />}

      {/* 3D PHOTO ACTION TILES: P2P CHATS · FIND 0x... · + SQUAD */}
      <section
        aria-label="Comms 3D Action Tiles"
        className="grid grid-cols-3 gap-2.5 sm:gap-3.5"
      >
        <Photo3DButton
          photoSrc={ASSETS.tacticalBunker}
          tone="cyan"
          active={!showFindPeerModal && !showNewGroupModal}
          scrim="light"
          onClick={() => {
            setShowFindPeerModal(false);
            setShowNewGroupModal(false);
            setMobileShowThread(false);
          }}
          className="anim-left min-h-[64px] rounded-2xl px-3 py-2.5 text-white"
        >
          <span className="flex w-full items-center justify-center gap-2.5 sm:justify-start">
            <span className="apple-3d-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <MessageSquare className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-left">
              <span className="block font-display text-xs font-bold sm:text-sm">P2P Chats</span>
              <span className="flex items-center gap-1 font-mono text-[10px] text-emerald-300 tabular-nums">
                <Radio className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                <span>
                  {signalingStatus === 'connected'
                    ? `${conversations.length} · WS Live`
                    : `${signalingStatus}`}
                </span>
              </span>
            </span>
          </span>
        </Photo3DButton>

        <Photo3DButton
          photoSrc={ASSETS.neonSyndicate}
          tone="emerald"
          active={showFindPeerModal}
          scrim="light"
          onClick={() => {
            setPeerError(null);
            setShowFindPeerModal(true);
          }}
          className="anim-top min-h-[64px] rounded-2xl px-3 py-2.5 text-white"
        >
          <span className="flex w-full items-center justify-center gap-2.5 sm:justify-start">
            <span className="apple-3d-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Wallet className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-left">
              <span className="block font-display text-xs font-bold sm:text-sm">Find 0x...</span>
              <span className="block font-mono text-[10px] text-cyan-200">Wallet P2P</span>
            </span>
          </span>
        </Photo3DButton>

        <Photo3DButton
          photoSrc={ASSETS.veloxArena}
          tone="magenta"
          active={showNewGroupModal}
          scrim="light"
          onClick={() => {
            setGroupAccent('magenta');
            setShowNewGroupModal(true);
          }}
          className="anim-right min-h-[64px] rounded-2xl px-3 py-2.5 text-white"
        >
          <span className="flex w-full items-center justify-center gap-2.5 sm:justify-start">
            <span className="apple-3d-orb flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Plus className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
            </span>
            <span className="min-w-0 text-left">
              <span className="block font-display text-xs font-bold sm:text-sm">+ Squad</span>
              <span className="block font-mono text-[10px] text-fuchsia-200">E2EE Group</span>
            </span>
          </span>
        </Photo3DButton>
      </section>

      {/* REAL PORTRAIT FRIEND STRIP (LIVE WS PEERS — ZERO MOCK USERS) */}
      <section
        aria-label="Online Portrait Friends Strip"
        className="flex items-center gap-2.5 overflow-x-auto pb-1"
      >
        {livePeers.map((peer, idx) => {
          const portrait = peer.avatarUrl ?? getPortraitForHandle(peer.handle);
          const dotColor =
            peer.presence === 'online'
              ? 'bg-emerald-400'
              : peer.presence === 'in-game'
              ? 'bg-cyan-400'
              : 'bg-amber-400';
          return (
            <Photo3DButton
              key={peer.id}
              photoSrc={ASSETS.tacticalBunker}
              tone="cyan"
              scrim="deep"
              style={{ animationDelay: `${idx * 40}ms` }}
              onClick={() => {
                onStartDirectByWalletOrPeer({
                  peerId: peer.id,
                  handle: peer.handle,
                  walletAddress: peer.walletAddress,
                  role: peer.role,
                  game: peer.primaryGame,
                });
                setMobileShowThread(true);
              }}
              className="anim-left min-h-[66px] shrink-0 rounded-2xl px-3 py-2 text-left text-white"
            >
              <span className="flex items-center gap-2.5">
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white/30 shadow-md">
                  <img
                    src={portrait}
                    alt={peer.handle}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <span
                    aria-label={`${peer.handle} is ${peer.presence}`}
                    className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#070B15] ${dotColor}`}
                  />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block max-w-[92px] truncate font-display text-xs font-bold text-white">
                    @{peer.handle}
                  </span>
                  <span className="block font-mono text-[10px] text-cyan-200">
                    {peer.walletAddress ? shortenWalletAddress(peer.walletAddress) : 'WS Peer'}
                  </span>
                </span>
              </span>
            </Photo3DButton>
          );
        })}

        <Photo3DButton
          photoSrc={ASSETS.neonSyndicate}
          tone="magenta"
          active
          scrim="medium"
          onClick={() => {
            setPeerError(null);
            setShowFindPeerModal(true);
          }}
          className="min-h-[66px] shrink-0 rounded-2xl px-3.5 text-white"
        >
          <span className="apple-3d-orb flex h-9 w-9 items-center justify-center rounded-full">
            <Plus className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
          </span>
          <span className="font-mono text-xs font-bold">0x...</span>
        </Photo3DButton>

        {livePeers.length === 0 && (
          <p className="font-mono text-[11px] text-slate-400 whitespace-nowrap px-2">
            0 online peers · Dial any 0x... / SOL wallet via WebRTC signaling
          </p>
        )}
      </section>

      {/* SCANLINE GLASS IN-GAME SMARTPHONE COMMUNICATOR */}
      <div className="scanline-glass grid h-[calc(100dvh-318px)] min-h-[490px] grid-cols-1 overflow-hidden rounded-3xl border border-white/15 bg-[#070B16]/97 shadow-2xl lg:grid-cols-12">
        {/* LEFT RAIL: ENCRYPTED THREADS */}
        <aside
          aria-label="P2P Conversations List"
          className={`h-full min-h-0 flex-col overflow-hidden border-r border-white/10 lg:col-span-4 ${
            mobileShowThread ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Search + Photo-Backed Filter Strip */}
          <div className="space-y-2.5 border-b border-white/10 p-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search @handle or 0x..."
                aria-label="Search conversations"
                className="h-10 w-full rounded-xl border border-white/12 bg-[#05080F] pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {KIND_FILTERS.map((f) => (
                <Photo3DButton
                  key={f.id}
                  photoSrc={f.photoSrc}
                  tone={f.tone}
                  active={kindFilter === f.id}
                  scrim="light"
                  onClick={() => setKindFilter(f.id)}
                  className="min-h-[36px] shrink-0 rounded-xl px-2.5 text-[11px] font-bold text-white whitespace-nowrap"
                >
                  <span>{f.label}</span>
                </Photo3DButton>
              ))}
            </div>
          </div>

          {/* Portrait Conversation Rows */}
          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {sortedFilteredChats.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No encrypted threads found.
              </div>
            ) : (
              sortedFilteredChats.map((chat, idx) => {
                const isSelected = activeChat?.id === chat.id;
                const lastMsg = chat.messages[chat.messages.length - 1];
                const avatarImg = getChatAvatar(chat);
                return (
                  <Photo3DButton
                    key={chat.id}
                    photoSrc={avatarImg}
                    tone={isSelected ? 'cyan' : 'neutral'}
                    active={isSelected}
                    scrim="deep"
                    style={{ animationDelay: `${Math.min(idx * 35, 180)}ms` }}
                    onClick={() => {
                      onSelectChat(chat.id);
                      setMobileShowThread(true);
                    }}
                    className="anim-left min-h-[72px] w-full rounded-2xl px-3 py-2.5 text-left"
                  >
                    <span className="flex w-full items-center gap-3">
                      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-white/30">
                        <img
                          src={avatarImg}
                          alt={chat.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <span
                          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#070B16] ${
                            chat.presence === 'online'
                              ? 'bg-emerald-400'
                              : chat.presence === 'in-game'
                              ? 'bg-cyan-400'
                              : 'bg-amber-400'
                          }`}
                        />
                      </span>

                      <span className="min-w-0 flex-1 text-left">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate font-display text-sm font-bold text-white">
                            {chat.title}
                          </span>
                          <span className="font-mono text-[10px] text-slate-300 shrink-0 tabular-nums">
                            {lastMsg?.timestamp ?? ''}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-slate-300">
                          {chat.isTypingHandle
                            ? `${chat.isTypingHandle} encrypting...`
                            : lastMsg
                            ? `${lastMsg.isMe ? 'You: ' : ''}${lastMsg.text}`
                            : chat.subtitle}
                        </span>
                        <span className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] text-emerald-300">
                          <span className="inline-flex items-center gap-1">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>E2EE · P2P</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            {chat.pinned && (
                              <Pin className="h-3 w-3 text-amber-300" aria-label="Pinned" />
                            )}
                            {chat.unreadCount > 0 && (
                              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-fuchsia-400 px-1 text-[9px] font-extrabold text-slate-950 tabular-nums">
                                {chat.unreadCount}
                              </span>
                            )}
                          </span>
                        </span>
                      </span>
                    </span>
                  </Photo3DButton>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: ACTIVE ENCRYPTED THREAD */}
        <section
          aria-label="Active P2P Conversation Thread"
          className={`h-full min-h-0 flex-col overflow-hidden lg:col-span-8 ${
            mobileShowThread ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {activeChat ? (
            <>
              {/* Smartphone Header with Portrait + Photo-3D Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 bg-[#0A1020] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone="neutral"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Back to chat list"
                    className="h-9 w-9 shrink-0 rounded-xl text-white lg:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </Photo3DButton>

                  <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-cyan-300/60">
                    <img
                      src={getChatAvatar(activeChat)}
                      alt={activeChat.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-[#0A1020] bg-emerald-400" />
                  </span>

                  <div className="min-w-0">
                    <h2 className="truncate font-display text-sm font-bold text-white sm:text-base">
                      {activeChat.title}
                    </h2>
                    <p className="truncate font-mono text-[10px] text-emerald-300">
                      {p2pTransportLabel} ·{' '}
                      {activePeerWallet ? shortenWalletAddress(activePeerWallet) : 'Group E2EE'}
                    </p>
                  </div>
                </div>

                {/* Photo-Backed 3D Action Controls */}
                <div className="flex items-center gap-1.5">
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone={activeChat.keyVerified ? 'emerald' : 'cyan'}
                    active={Boolean(activeChat.keyVerified)}
                    onClick={() => setShowSafetyModal(true)}
                    aria-label="Verify P2P E2EE Safety Key"
                    className="min-h-[38px] rounded-xl px-2.5 text-white whitespace-nowrap"
                  >
                    <Fingerprint className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                    <span className="hidden font-mono text-[11px] font-bold sm:inline">
                      {activeChat.keyVerified ? 'E2EE ✓' : 'Key'}
                    </span>
                  </Photo3DButton>

                  {activeChat.linkedClubId && (
                    <Photo3DButton
                      photoSrc={ASSETS.strikerPitch}
                      tone="magenta"
                      onClick={() => onJumpToClub(activeChat.linkedClubId!)}
                      aria-label="Open linked Club"
                      className="min-h-[38px] rounded-xl px-2.5 text-white whitespace-nowrap"
                    >
                      <Compass className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                      <span className="hidden font-display text-[11px] font-bold sm:inline">
                        Club
                      </span>
                    </Photo3DButton>
                  )}

                  {activeChat.linkedEscrowId && (
                    <Photo3DButton
                      photoSrc={ASSETS.warRoomCitadel}
                      tone="emerald"
                      active
                      onClick={() => onJumpToEscrow(activeChat.linkedEscrowId!)}
                      aria-label="Open Smart Escrow"
                      className="min-h-[38px] rounded-xl px-2.5 text-white whitespace-nowrap"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      <span className="font-display text-[11px] font-bold">Escrow</span>
                    </Photo3DButton>
                  )}

                  {activeChat.kind !== 'direct' && (
                    <Photo3DButton
                      photoSrc={ASSETS.veloxArena}
                      tone="cyan"
                      onClick={() => {
                        setPendingAddIds([]);
                        setAddMemberFilter('');
                        setShowAddMembersModal(true);
                      }}
                      aria-label="Add members to squad"
                      className="h-[38px] w-[38px] rounded-xl text-white"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    </Photo3DButton>
                  )}

                  <Photo3DButton
                    photoSrc={ASSETS.stadiumVip}
                    tone="gold"
                    active={activeChat.pinned}
                    onClick={() => onTogglePin(activeChat.id)}
                    aria-label={activeChat.pinned ? 'Unpin conversation' : 'Pin conversation'}
                    className="h-[38px] w-[38px] rounded-xl text-white"
                  >
                    {activeChat.pinned ? (
                      <PinOff className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    ) : (
                      <Pin className="h-3.5 w-3.5 text-slate-200" aria-hidden="true" />
                    )}
                  </Photo3DButton>
                </div>
              </div>

              {/* Messages Feed */}
              <div ref={messagesFeedRef} className="flex-1 space-y-3 overflow-y-auto p-3.5 sm:p-4">
                {activeChat.messages.map((msg) => {
                  if (msg.isSystem) {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-center font-mono text-[10px] text-slate-300">
                          {msg.text}
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 ${msg.isMe ? 'justify-end' : 'justify-start'}`}
                    >
                      {!msg.isMe && (
                        <img
                          src={getPortraitForHandle(msg.senderHandle)}
                          alt={msg.senderHandle}
                          referrerPolicy="no-referrer"
                          className="h-8 w-8 shrink-0 rounded-full border border-white/25 object-cover"
                        />
                      )}
                      <div
                        className={`max-w-[82%] space-y-2 rounded-2xl px-3.5 py-2.5 sm:max-w-[72%] ${
                          msg.isMe
                            ? 'rounded-br-sm border border-fuchsia-400/50 bg-[#281034] text-white shadow-[0_6px_20px_rgba(244,63,148,0.18)]'
                            : 'rounded-bl-sm border border-white/12 bg-[#111829] text-slate-100'
                        }`}
                      >
                        {!msg.isMe && (
                          <p className="font-mono text-[11px] font-semibold text-cyan-300">
                            @{msg.senderHandle}
                          </p>
                        )}
                        <p className="text-sm leading-relaxed">{msg.text}</p>

                        {/* IN-CHAT CONTRACT / ESCROW APPROVAL CARD WITH 3D PHOTO ✓ */}
                        {msg.actionCard && (
                          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#060A14] p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                              <span className="font-bold text-amber-300">
                                {msg.actionCard.kind === 'escrow' ? 'Smart Escrow' : 'Club Offer'}
                              </span>
                              <span className="text-emerald-300">{msg.actionCard.amountLabel}</span>
                            </div>
                            <p className="font-display text-sm font-bold text-white">
                              {msg.actionCard.title}
                            </p>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="font-mono text-[10px] text-slate-400">
                                {msg.actionCard.accepted ? 'Signed ✓' : msg.actionCard.statusLabel}
                              </span>
                              {msg.actionCard.kind === 'escrow' && msg.actionCard.targetEscrowId ? (
                                <Photo3DButton
                                  photoSrc={ASSETS.warRoomCitadel}
                                  tone="emerald"
                                  active
                                  onClick={() => onJumpToEscrow(msg.actionCard!.targetEscrowId!)}
                                  className="min-h-[38px] rounded-xl px-3 text-xs font-bold text-white whitespace-nowrap"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                                  <span>Escrow</span>
                                </Photo3DButton>
                              ) : (
                                <Photo3DButton
                                  photoSrc={ASSETS.strikerPitch}
                                  tone={msg.actionCard.accepted ? 'emerald' : 'cyan'}
                                  active
                                  disabled={msg.actionCard.accepted}
                                  onClick={() => onAcceptActionCard(activeChat.id, msg.id)}
                                  aria-label={
                                    msg.actionCard.accepted
                                      ? 'Contract signed'
                                      : `Approve ${msg.actionCard.title}`
                                  }
                                  className="min-h-[38px] rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
                                >
                                  <Check className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                                  <span>{msg.actionCard.accepted ? 'Signed' : '✓'}</span>
                                </Photo3DButton>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-3 font-mono text-[10px] text-slate-400 tabular-nums">
                          <span className="inline-flex items-center gap-1 text-emerald-300/85">
                            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>E2EE</span>
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            <span>{msg.timestamp}</span>
                            {msg.isMe && (
                              <span aria-label={`Message ${msg.status}`}>
                                {msg.status === 'read' ? (
                                  <CheckCheck className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                                ) : (
                                  <Check className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                )}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Instant P2P Message Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-white/10 bg-[#0A1020] p-3"
              >
                <input
                  type="text"
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder={`P2P E2EE message to ${activeChat.title}...`}
                  aria-label={`Message ${activeChat.title}`}
                  className="h-11 flex-1 rounded-xl border border-white/14 bg-[#050811] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                />
                <Photo3DButton
                  type="submit"
                  photoSrc={ASSETS.neonSyndicate}
                  tone="magenta"
                  active
                  aria-label="Send encrypted message"
                  className="h-11 min-w-[52px] rounded-2xl px-4 text-white whitespace-nowrap"
                >
                  <Send className="h-4 w-4 text-fuchsia-200" aria-hidden="true" />
                  <span className="hidden font-display text-xs font-bold sm:inline">Send</span>
                </Photo3DButton>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-5">
              <div className="w-full max-w-lg">
                <SpatialEmptyCard
                  title="Zero-Server P2P Comms"
                  subtitle="Dial any 0x... EVM or Solana wallet address or launch an E2EE squad channel. Messages encrypt locally via AES-GCM-256 and never hit server storage."
                  photoSrc={ASSETS.tacticalBunker}
                  tone="cyan"
                  icon={<Lock className="h-6 w-6 text-cyan-300" aria-hidden="true" />}
                  actionLabel="Dial 0x... Peer"
                  onAction={() => {
                    setPeerError(null);
                    setShowFindPeerModal(true);
                  }}
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* MODAL: SAFETY KEY FINGERPRINT */}
      <AnimatePresence>
        {showSafetyModal && activeChat && (
          <motion.div
            key="safety-key-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowSafetyModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="safety-key-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-emerald-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                  <h2 id="safety-key-title" className="font-display text-lg font-bold text-white">
                    E2EE · P2P Key
                  </h2>
                </div>
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="neutral"
                  onClick={() => setShowSafetyModal(false)}
                  aria-label="Close Safety Key modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              <div className="rounded-2xl border border-emerald-400/25 bg-[#050811] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-slate-400">ECDH P-256</span>
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone="cyan"
                    onClick={handleCopySafety}
                    className="min-h-[34px] rounded-xl px-2.5 text-[11px] font-bold text-white"
                  >
                    <Copy className="h-3 w-3 text-cyan-300" aria-hidden="true" />
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </Photo3DButton>
                </div>
                <p className="font-mono text-lg font-bold tracking-wider text-emerald-300 tabular-nums">
                  {safetyFingerprint}
                </p>
                <p className="font-mono text-[11px] text-slate-400">
                  {activeWalletAddress ? shortenWalletAddress(activeWalletAddress) : 'Unlinked'} ↔{' '}
                  {activePeerWallet ? shortenWalletAddress(activePeerWallet) : activeChat.title}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2">
                <Photo3DButton
                  photoSrc={ASSETS.veloxArena}
                  tone="cyan"
                  onClick={handleGenerateManualSdp}
                  className="min-h-[42px] rounded-2xl px-3 text-xs font-bold text-white"
                >
                  <span>WebRTC SDP</span>
                </Photo3DButton>
                <Photo3DButton
                  photoSrc={ASSETS.strikerPitch}
                  tone="emerald"
                  active
                  onClick={() => {
                    onToggleVerifyKey(activeChat.id);
                    setShowSafetyModal(false);
                  }}
                  className="min-h-[42px] rounded-2xl px-4 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <span>{activeChat.keyVerified ? 'Verified ✓' : 'Verify Key'}</span>
                </Photo3DButton>
              </div>

              {manualOfferSdp && (
                <p className="break-all rounded-xl bg-black/60 p-2.5 font-mono text-[10px] text-slate-300">
                  {manualOfferSdp}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: WALLET / HANDLE FRIEND DISCOVERY (0x...) */}
      <AnimatePresence>
        {showFindPeerModal && (
          <motion.div
            key="find-peer-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowFindPeerModal(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="find-peer-title"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[86dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-cyan-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 id="find-peer-title" className="font-display text-lg font-bold text-white">
                  Find Peer · 0x... / SOL
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="neutral"
                  onClick={() => setShowFindPeerModal(false)}
                  aria-label="Close Find Peer modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              <form onSubmit={handleStartDirectByAddress} noValidate className="flex gap-2">
                <input
                  type="text"
                  value={peerSearchInput}
                  onChange={(e) => {
                    setPeerSearchInput(e.target.value);
                    setPeerError(null);
                  }}
                  placeholder="@handle or 0x... wallet"
                  aria-label="Peer handle or wallet address"
                  className="h-11 flex-1 rounded-xl border border-white/14 bg-[#050811] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
                <Photo3DButton
                  type="submit"
                  photoSrc={ASSETS.tacticalBunker}
                  tone="cyan"
                  active
                  className="h-11 rounded-2xl px-4 text-xs font-bold text-white whitespace-nowrap"
                >
                  <Lock className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  <span>P2P</span>
                </Photo3DButton>
              </form>

              {peerError && (
                <p role="alert" className="text-xs font-medium text-rose-400">
                  {peerError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {matchingDirectoryPeers.map((peer) => {
                  const portrait = peer.avatarUrl ?? getPortraitForHandle(peer.handle);
                  return (
                    <Photo3DButton
                      key={peer.id}
                      photoSrc={ASSETS.tacticalBunker}
                      tone="emerald"
                      scrim="deep"
                      onClick={() => {
                        onStartDirectByWalletOrPeer({
                          peerId: peer.id,
                          handle: peer.handle,
                          walletAddress: peer.walletAddress,
                          role: peer.role,
                          game: peer.primaryGame,
                        });
                        setShowFindPeerModal(false);
                        setMobileShowThread(true);
                      }}
                      className="min-h-[64px] w-full rounded-2xl p-3 text-left text-white"
                    >
                      <span className="flex w-full items-center gap-2.5">
                        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/30">
                          <img
                            src={portrait}
                            alt={peer.handle}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border border-[#080D1A] bg-emerald-400" />
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block truncate font-display text-xs font-bold">
                            @{peer.handle}
                          </span>
                          <span className="block truncate font-mono text-[10px] text-cyan-200">
                            {shortenWalletAddress(peer.walletAddress)}
                          </span>
                        </span>
                      </span>
                    </Photo3DButton>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: NEW SQUAD / GROUP */}
      <AnimatePresence>
        {showNewGroupModal && (
          <motion.div
            key="new-group-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowNewGroupModal(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="new-group-title"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-fuchsia-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 id="new-group-title" className="font-display text-lg font-bold text-white">
                  + E2EE Squad
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.neonSyndicate}
                  tone="neutral"
                  onClick={() => setShowNewGroupModal(false)}
                  aria-label="Close New Squad modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              <form onSubmit={handleCreateGroupSubmit} noValidate className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {GROUP_KIND_SPECS.map((k) => (
                    <Photo3DButton
                      key={k.kind}
                      photoSrc={k.photoSrc}
                      tone={k.tone}
                      active={groupKind === k.kind}
                      onClick={() => setGroupKind(k.kind)}
                      className="min-h-[44px] rounded-2xl px-2 text-xs font-bold text-white"
                    >
                      <span>{k.label}</span>
                    </Photo3DButton>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    value={groupTitle}
                    onChange={(e) => {
                      setGroupTitle(e.target.value);
                      setGroupError(null);
                    }}
                    placeholder="Squad name..."
                    aria-label="Squad name"
                    className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={groupGame}
                    onChange={(e) => setGroupGame(e.target.value)}
                    placeholder="Game..."
                    aria-label="Game title"
                    className="h-11 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-sm text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {directory
                    .filter((m) => m.id !== 'me')
                    .map((peer) => {
                      const picked = selectedNewMemberIds.includes(peer.id);
                      const portrait = peer.avatarUrl ?? getPortraitForHandle(peer.handle);
                      return (
                        <Photo3DButton
                          key={peer.id}
                          photoSrc={ASSETS.tacticalBunker}
                          tone="cyan"
                          active={picked}
                          scrim="deep"
                          onClick={() =>
                            setSelectedNewMemberIds((prev) =>
                              picked ? prev.filter((id) => id !== peer.id) : [...prev, peer.id]
                            )
                          }
                          className="min-h-[48px] rounded-2xl px-2.5 py-1.5 text-left text-white"
                        >
                          <span className="flex w-full items-center gap-2">
                            <img
                              src={portrait}
                              alt={peer.handle}
                              referrerPolicy="no-referrer"
                              className="h-7 w-7 shrink-0 rounded-full border border-white/25 object-cover"
                            />
                            <span className="truncate font-display text-xs font-bold">
                              @{peer.handle}
                            </span>
                          </span>
                        </Photo3DButton>
                      );
                    })}
                </div>

                {groupError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {groupError}
                  </p>
                )}

                <Photo3DButton
                  type="submit"
                  photoSrc={ASSETS.neonSyndicate}
                  tone="magenta"
                  active
                  disabled={creatingGroup}
                  className="min-h-[48px] w-full rounded-2xl text-white"
                >
                  <Users className="h-4 w-4 text-fuchsia-200" aria-hidden="true" />
                  <span className="font-display text-sm font-bold">
                    {creatingGroup ? 'Creating...' : 'Create Squad'}
                  </span>
                </Photo3DButton>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: ADD MEMBERS */}
      <AnimatePresence>
        {showAddMembersModal && activeChat && (
          <motion.div
            key="add-members-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAddMembersModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-members-title"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-cyan-400/35 bg-[#080D1A] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 id="add-members-title" className="font-display text-lg font-bold text-white">
                  + Add Peers
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="neutral"
                  onClick={() => setShowAddMembersModal(false)}
                  aria-label="Close Add Peers modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              <input
                type="search"
                value={addMemberFilter}
                onChange={(e) => setAddMemberFilter(e.target.value)}
                placeholder="Filter handle or 0x..."
                aria-label="Filter peers"
                className="h-10 w-full rounded-xl border border-white/14 bg-[#050811] px-3 text-xs text-white focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                {addableMembers.map((peer) => {
                  const picked = pendingAddIds.includes(peer.id);
                  const portrait = peer.avatarUrl ?? getPortraitForHandle(peer.handle);
                  return (
                    <Photo3DButton
                      key={peer.id}
                      photoSrc={ASSETS.tacticalBunker}
                      tone="cyan"
                      active={picked}
                      scrim="deep"
                      onClick={() =>
                        setPendingAddIds((prev) =>
                          picked ? prev.filter((id) => id !== peer.id) : [...prev, peer.id]
                        )
                      }
                      className="min-h-[48px] rounded-2xl px-2.5 text-left text-white"
                    >
                      <span className="flex w-full items-center gap-2">
                        <img
                          src={portrait}
                          alt={peer.handle}
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 shrink-0 rounded-full object-cover"
                        />
                        <span className="truncate font-display text-xs font-bold">
                          @{peer.handle}
                        </span>
                      </span>
                    </Photo3DButton>
                  );
                })}
              </div>

              <Photo3DButton
                photoSrc={ASSETS.veloxArena}
                tone="cyan"
                active
                disabled={pendingAddIds.length === 0}
                onClick={handleConfirmAddMembers}
                className="min-h-[46px] w-full rounded-2xl text-white"
              >
                <UserPlus className="h-4 w-4 text-cyan-200" aria-hidden="true" />
                <span className="font-display text-sm font-bold">
                  Add ({pendingAddIds.length})
                </span>
              </Photo3DButton>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
