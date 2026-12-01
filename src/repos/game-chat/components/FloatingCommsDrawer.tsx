import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Expand,
  Lock,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type { ChatConversation, DirectoryMember } from '../types/hub';
import { getPortraitForHandle } from '../utils/hubLogic';
import { LocalP2PE2EESession } from '../utils/p2pCrypto';
import { Photo3DButton } from './Photo3DButton';

interface FloatingCommsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversations: ChatConversation[];
  activeChatId: string;
  directory: DirectoryMember[];
  unreadCount: number;
  onSelectChat: (chatId: string) => void;
  onStartDirectWithPeer: (peer: DirectoryMember) => void;
  onSendMessage: (
    chatId: string,
    text: string,
    meta?: { cipherPreview?: string; transport?: string }
  ) => void;
  onAcceptActionCard: (chatId: string, messageId: string) => void;
  onOpenFullChats: () => void;
}

export function FloatingCommsDrawer({
  open,
  onOpenChange,
  conversations,
  activeChatId,
  directory,
  unreadCount,
  onSelectChat,
  onStartDirectWithPeer,
  onSendMessage,
  onAcceptActionCard,
  onOpenFullChats,
}: FloatingCommsDrawerProps) {
  const [draft, setDraft] = useState('');
  const feedRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<LocalP2PE2EESession | null>(null);

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) ?? conversations[0] ?? null,
    [conversations, activeChatId]
  );

  const peers = useMemo(() => directory.filter((m) => m.id !== 'me'), [directory]);

  useEffect(() => {
    if (!open) return;
    const session = new LocalP2PE2EESession();
    sessionRef.current = session;
    session.init().catch(() => {});

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      session.close();
      sessionRef.current = null;
    };
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [open, activeChat?.id, activeChat?.messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat) return;
    const text = draft.trim();
    if (!text) return;
    setDraft('');

    let cipherPreview: string | undefined;
    let transport: string | undefined;
    if (sessionRef.current) {
      const env = await sessionRef.current.sendEncrypted(text);
      cipherPreview = env.cipherPreview;
      transport = env.transport;
    }
    onSendMessage(activeChat.id, text, { cipherPreview, transport });
  };

  return (
    <>
      {/* Floating 3D Photo-Backed Smartphone Comms Trigger (desktop bottom-right; mobile uses 4-tab bottom dock) */}
      <div className="hidden lg:block fixed bottom-6 right-5 z-40">
        <Photo3DButton
          photoSrc={ASSETS.neonSyndicate}
          tone="cyan"
          active={open || unreadCount > 0}
          scrim="medium"
          onClick={() => onOpenChange(!open)}
          aria-label={open ? 'Close Quick Comms Drawer' : 'Open Quick P2P Comms Drawer'}
          className="h-13 rounded-2xl px-3.5 text-xs font-bold text-white"
        >
          <span className="apple-3d-orb relative flex h-8 w-8 items-center justify-center rounded-xl">
            <MessageSquare className="h-4 w-4 text-cyan-300" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-fuchsia-500 px-1 font-mono text-[10px] font-bold text-slate-950 tabular-nums">
                {unreadCount}
              </span>
            )}
          </span>
          <span className="hidden sm:inline">Comms</span>
        </Photo3DButton>
      </div>

      {/* Slide-Up Scanline Glass In-Game Smartphone Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="floating-comms-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => onOpenChange(false)}
            className="fixed inset-0 z-50 flex items-end justify-end bg-black/60 p-3 backdrop-blur-xs sm:p-5"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="In-Game Smartphone P2P Comms"
              initial={{ opacity: 0, y: 28, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="scanline-glass flex h-[min(78dvh,600px)] w-full max-w-[390px] flex-col overflow-hidden rounded-[28px] border border-white/16 bg-[#070B15]/96 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            >
              {/* Smartphone Top Notch / Header */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-emerald-300">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    <span>E2EE P2P · Zero Server Log</span>
                  </p>
                  <h2 className="truncate font-display text-sm font-bold text-white">
                    {activeChat?.title ?? 'Quick Comms'}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Photo3DButton
                    photoSrc={ASSETS.tacticalBunker}
                    tone="cyan"
                    scrim="deep"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenFullChats();
                    }}
                    aria-label="Expand to full Comms screen"
                    className="h-8 w-8 rounded-xl text-white"
                  >
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                  </Photo3DButton>
                  <Photo3DButton
                    photoSrc={ASSETS.fightingRing}
                    tone="neutral"
                    scrim="deep"
                    onClick={() => onOpenChange(false)}
                    aria-label="Close Quick Comms"
                    className="h-8 w-8 rounded-xl text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </Photo3DButton>
                </div>
              </div>

              {/* Real Photographic Portrait Friend Strip (Zero Letter Circles) */}
              <div className="flex items-center gap-2 overflow-x-auto border-b border-white/8 px-3.5 py-2.5">
                {peers.slice(0, 5).map((peer) => {
                  const portrait = peer.avatarUrl ?? getPortraitForHandle(peer.handle);
                  const onlineDot =
                    peer.presence === 'online'
                      ? 'bg-emerald-400'
                      : peer.presence === 'in-game'
                      ? 'bg-cyan-400'
                      : 'bg-slate-500';
                  return (
                    <Photo3DButton
                      key={peer.id}
                      photoSrc={portrait}
                      tone="cyan"
                      scrim="light"
                      onClick={() => onStartDirectWithPeer(peer)}
                      aria-label={`Chat with ${peer.handle}`}
                      className="h-14 w-14 shrink-0 rounded-2xl p-1 text-white"
                    >
                      <div className="relative flex h-full w-full flex-col items-center justify-end pb-0.5">
                        <span
                          aria-label={peer.presence}
                          className={`absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#070B15] ${onlineDot}`}
                        />
                        <span className="max-w-[46px] truncate rounded bg-black/65 px-1 font-mono text-[9px] font-bold text-white">
                          {peer.handle}
                        </span>
                      </div>
                    </Photo3DButton>
                  );
                })}
                <Photo3DButton
                  photoSrc={ASSETS.neonSyndicate}
                  tone="magenta"
                  active
                  scrim="medium"
                  onClick={() => {
                    onOpenChange(false);
                    onOpenFullChats();
                  }}
                  aria-label="Find peer by 0x address"
                  className="h-14 w-14 shrink-0 rounded-2xl text-white"
                >
                  <div className="flex flex-col items-center justify-center gap-0.5">
                    <Plus className="h-4 w-4 text-fuchsia-200" aria-hidden="true" />
                    <span className="font-mono text-[9px] font-bold">0x...</span>
                  </div>
                </Photo3DButton>
              </div>

              {/* Photo-3D Thread Switcher */}
              <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/8 px-3.5 py-2">
                {conversations.slice(0, 4).map((c) => {
                  const isCurrent = c.id === activeChat?.id;
                  return (
                    <Photo3DButton
                      key={c.id}
                      photoSrc={
                        c.kind === 'escrow-deal'
                          ? ASSETS.plasmaCarbine
                          : c.kind === 'club-supergroup'
                          ? ASSETS.stadiumVip
                          : ASSETS.tacticalBunker
                      }
                      tone="cyan"
                      active={isCurrent}
                      scrim="deep"
                      onClick={() => onSelectChat(c.id)}
                      className="h-8 shrink-0 rounded-xl px-2.5 text-[11px] font-bold text-white whitespace-nowrap"
                    >
                      <span>{c.title}</span>
                    </Photo3DButton>
                  );
                })}
              </div>

              {/* Messages Feed with Real Portraits */}
              <div ref={feedRef} className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
                {activeChat?.messages.map((msg) => {
                  if (msg.isSystem) {
                    return (
                      <div key={msg.id} className="text-center">
                        <span className="inline-block rounded-lg border border-white/8 bg-white/5 px-2.5 py-1 text-[10px] text-slate-400">
                          {msg.text}
                        </span>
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
                          className="h-7 w-7 shrink-0 rounded-full border border-white/25 object-cover"
                        />
                      )}
                      <div
                        className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                          msg.isMe
                            ? 'rounded-br-sm border border-fuchsia-400/35 bg-fuchsia-500/18 text-white'
                            : 'rounded-bl-sm border border-white/10 bg-[#10182B] text-slate-100'
                        }`}
                      >
                        {!msg.isMe && (
                          <p className="mb-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                            @{msg.senderHandle}
                          </p>
                        )}
                        <p>{msg.text}</p>

                        {msg.actionCard && (
                          <div className="mt-2 rounded-xl border border-white/12 bg-[#070B15]/90 p-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                              <span className="font-bold text-amber-300">{msg.actionCard.title}</span>
                              <span className="text-emerald-300">{msg.actionCard.amountLabel}</span>
                            </div>
                            <Photo3DButton
                              photoSrc={msg.actionCard.accepted ? ASSETS.stadiumVip : ASSETS.plasmaCarbine}
                              tone={msg.actionCard.accepted ? 'emerald' : 'cyan'}
                              active={!msg.actionCard.accepted}
                              disabled={msg.actionCard.accepted}
                              onClick={() => onAcceptActionCard(activeChat.id, msg.id)}
                              className="h-9 w-full rounded-xl px-2.5 text-[11px] font-bold text-white"
                            >
                              {msg.actionCard.accepted ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                                  <span>Signed</span>
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
                                  <span>✓ Approve</span>
                                </>
                              )}
                            </Photo3DButton>
                          </div>
                        )}

                        <div className="mt-1 flex items-center justify-end gap-1.5 font-mono text-[9px] text-slate-400">
                          {msg.encryptedCipherPreview && (
                            <span className="truncate max-w-[110px] text-fuchsia-300/80">
                              {msg.encryptedCipherPreview}
                            </span>
                          )}
                          <span>{msg.timestamp}</span>
                          {msg.isMe && (
                            <CheckCheck className="h-3 w-3 text-cyan-300" aria-hidden="true" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-white/10 bg-[#050811] p-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Encrypt P2P message..."
                  aria-label="Quick P2P message"
                  className="h-10 flex-1 rounded-xl border border-white/12 bg-white/6 px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />
                <Photo3DButton
                  type="submit"
                  photoSrc={ASSETS.neonSyndicate}
                  tone="magenta"
                  active
                  aria-label="Send quick P2P message"
                  className="h-10 w-10 shrink-0 rounded-xl text-white"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </form>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
