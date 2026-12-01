import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Edit3,
  Fingerprint,
  Flame,
  Plus,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS, CREW_MILESTONES } from '../data/worldData';
import type {
  ClubRole,
  EscrowContract,
  FeedPost,
  SponsorDeal,
  UserProfileState,
  VoteDirection,
  WalletProvider,
  WalletState,
} from '../types/hub';
import {
  evaluateCrewProgress,
  getEscrowStepIndex,
  getPortraitForHandle,
} from '../utils/hubLogic';
import {
  deriveSafetyFingerprint,
  generateDeterministicQrMatrix,
  shortenWalletAddress,
} from '../utils/p2pCrypto';
import { ApiErrorBanner, SpatialEmptyCard, SpatialLoadingSkeleton } from './AsyncStateViews';
import { Photo3DButton, type Photo3DTone } from './Photo3DButton';

interface ProfileWalletViewProps {
  profile: UserProfileState;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onSelectRole: (role: ClubRole) => Promise<void> | void;
  onRecruitReferral: () => Promise<void> | void;
  wallet: WalletState;
  escrows: EscrowContract[];
  sponsorDeals: SponsorDeal[];
  posts: FeedPost[];
  unreadNotifCount: number;
  onOpenNotifications: () => void;
  onClaimSponsorPayout: (dealId: string) => Promise<void> | void;
  onAddWallet: (payload: {
    label: string;
    provider: WalletProvider;
    address: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSwitchWallet: (walletId: string) => Promise<void> | void;
  onRenameWallet: (walletId: string, label: string) => Promise<void> | void;
  onRemoveWallet: (walletId: string) => Promise<{ ok: boolean; error?: string }>;
  onTopUpDemoUsdc: (amount: number) => Promise<{ ok: boolean; error?: string }>;
  onOpenEscrowDrawer: (contractId: string) => void;
  onCreatePrediction: (payload: {
    predictionLabel: string;
    game: string;
    stakeMultiplier: number;
    externalLink?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onVotePost: (postId: string, direction: Exclude<VoteDirection, null>) => Promise<void> | void;
  onStakeRep: (postId: string, amount: number) => Promise<{ ok: boolean; error?: string }>;
  onVerifyPostWin: (postId: string) => Promise<void> | void;
  onClaimStake: (postId: string) => Promise<void> | void;
}

const ROLE_TILES: Array<{ role: ClubRole; photo: string; tone: Photo3DTone }> = [
  { role: 'Player', photo: ASSETS.veloxArena, tone: 'magenta' },
  { role: 'Manager', photo: ASSETS.stadiumVip, tone: 'cyan' },
  { role: 'Sponsor', photo: ASSETS.vanguardBundle, tone: 'gold' },
  { role: 'Analyst', photo: ASSETS.analystDesk, tone: 'violet' },
];

const PROVIDER_TILES: Array<{ provider: WalletProvider; photo: string; tone: Photo3DTone }> = [
  { provider: 'MetaMask', photo: ASSETS.vanguardBundle, tone: 'gold' },
  { provider: 'Phantom Vault', photo: ASSETS.mobaArcane, tone: 'violet' },
  { provider: 'Rabby', photo: ASSETS.tacticalBunker, tone: 'cyan' },
  { provider: 'AIGameria Passkey', photo: ASSETS.neonSyndicate, tone: 'magenta' },
];

export function ProfileWalletView({
  profile,
  loading = false,
  error = null,
  onRetry,
  onSelectRole,
  onRecruitReferral,
  wallet,
  escrows,
  sponsorDeals,
  posts,
  onClaimSponsorPayout,
  onAddWallet,
  onSwitchWallet,
  onRenameWallet,
  onRemoveWallet,
  onTopUpDemoUsdc,
  onOpenEscrowDrawer,
  onCreatePrediction,
  onVotePost,
  onStakeRep,
  onVerifyPostWin,
  onClaimStake,
}: ProfileWalletViewProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newProvider, setNewProvider] = useState<WalletProvider>('Phantom Vault');
  const [newAddress, setNewAddress] = useState('');
  const [walletError, setWalletError] = useState<string | null>(null);
  const [submittingWallet, setSubmittingWallet] = useState(false);

  const [showPredModal, setShowPredModal] = useState(false);
  const [predLabel, setPredLabel] = useState('');
  const [predGame, setPredGame] = useState('Velox Arena');
  const [predMult, setPredMult] = useState('1.8');
  const [predUrl, setPredUrl] = useState('');
  const [predError, setPredError] = useState<string | null>(null);
  const [submittingPred, setSubmittingPred] = useState(false);

  const [stakeError, setStakeError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [editingWalletId, setEditingWalletId] = useState<string | null>(null);
  const [editLabelDraft, setEditLabelDraft] = useState('');
  const [copiedType, setCopiedType] = useState<'address' | 'invite' | null>(null);

  const repSectionRef = useRef<HTMLElement>(null);
  const escrowSectionRef = useRef<HTMLElement>(null);

  const crewProgress = evaluateCrewProgress(
    profile.referrals,
    profile.squadMatches,
    CREW_MILESTONES
  );
  const escrowFeeWaived = crewProgress.unlockedKeys.has('escrow_fee_waiver');
  const claimableDeals = sponsorDeals.filter((d) => d.status === 'Claimable');
  const activeWalletObj =
    wallet.wallets.find((w) => w.id === wallet.activeWalletId) ?? wallet.wallets[0] ?? null;
  const activeEscrows = escrows.filter((e) => e.status !== 'settled');

  const qrMatrix = useMemo(
    () => (wallet.address ? generateDeterministicQrMatrix(wallet.address, 15) : []),
    [wallet.address]
  );
  const identityFingerprint = useMemo(
    () =>
      wallet.address
        ? deriveSafetyFingerprint(wallet.address, 'aigameria-identity-root')
        : 'Unlinked',
    [wallet.address]
  );

  useEffect(() => {
    if (!showAddModal && !showPredModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddModal(false);
        setShowPredModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddModal, showPredModal]);

  const handleCopy = (value: string, type: 'address' | 'invite') => {
    if (!value) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 1800);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingWallet(true);
    const res = await onAddWallet({
      label: newLabel.trim() || `${newProvider} Vault`,
      provider: newProvider,
      address: newAddress.trim(),
    });
    setSubmittingWallet(false);
    if (!res.ok) {
      setWalletError(res.error || 'Could not add wallet.');
      return;
    }
    setNewLabel('');
    setNewAddress('');
    setWalletError(null);
    setShowAddModal(false);
  };

  const handleCreatePredSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (predLabel.trim().length < 4) {
      setPredError('Enter a prediction call (4+ chars).');
      return;
    }
    setSubmittingPred(true);
    const res = await onCreatePrediction({
      predictionLabel: predLabel.trim(),
      game: predGame.trim() || 'Velox Arena',
      stakeMultiplier: Number(predMult) || 1.8,
      externalLink: predUrl.trim() || undefined,
    });
    setSubmittingPred(false);
    if (!res.ok) {
      setPredError(res.error || 'Could not create prediction call.');
      return;
    }
    setPredLabel('');
    setPredUrl('');
    setPredError(null);
    setShowPredModal(false);
  };

  const handleDepositClick = async () => {
    setActionBanner(null);
    const res = await onTopUpDemoUsdc(150);
    if (!res.ok) {
      setActionBanner(res.error || 'Link a self-custodial wallet first to credit USDC.');
      setShowAddModal(true);
    }
  };

  if (loading) {
    return <SpatialLoadingSkeleton cards={4} />;
  }

  return (
    <div className="space-y-6">
      {error && onRetry && <ApiErrorBanner message={error} onRetry={onRetry} />}

      {actionBanner && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/12 px-4 py-2.5 text-xs text-amber-100"
        >
          <span>{actionBanner}</span>
          <Photo3DButton
            photoSrc={ASSETS.tacticalBunker}
            tone="neutral"
            onClick={() => setActionBanner(null)}
            aria-label="Dismiss banner"
            className="h-7 w-7 rounded-lg text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Photo3DButton>
        </div>
      )}

      {/* Top Identity Strip with Real Studio Portrait + Photo-3D Role Tiles */}
      <section className="anim-top glass-panel flex flex-col gap-4 rounded-[28px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border-2 border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.28)]">
            <img
              src={getPortraitForHandle(profile.handle)}
              alt={profile.handle}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <span
              aria-label={wallet.connected ? 'Wallet Connected' : 'Wallet Unlinked'}
              className={`absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-[#090D18] ${
                wallet.connected ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
          </div>
          <div className="space-y-0.5">
            <p className="font-mono text-[11px] font-semibold text-fuchsia-300">
              @{profile.handle} · Lv.{crewProgress.crewLevel} · {profile.region}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white">Vault</h1>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          {ROLE_TILES.map((rt) => (
            <Photo3DButton
              key={rt.role}
              photoSrc={rt.photo}
              tone={rt.tone}
              active={profile.activeRole === rt.role}
              scrim="deep"
              onClick={() => onSelectRole(rt.role)}
              className="h-10 rounded-xl px-2 sm:px-3 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap"
            >
              <span>{rt.role}</span>
            </Photo3DButton>
          ))}
        </div>
      </section>

      {/* 4 PHOTO-BACKED 3D BALANCE ACTION TILES (+USDC, ◈ REP, Crew Referrals, Escrow) */}
      <section aria-label="Vault Quick Actions" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Photo3DButton
          photoSrc={ASSETS.stadiumVip}
          tone="emerald"
          active
          scrim="medium"
          onClick={handleDepositClick}
          className="anim-left h-[112px] rounded-[24px] p-4 text-left text-white"
        >
          <div className="flex h-full w-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="apple-3d-orb flex h-9 w-9 items-center justify-center rounded-xl">
                <Plus className="h-4 w-4 text-emerald-300" aria-hidden="true" />
              </span>
              <span className="rounded-lg bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                {wallet.connected ? '+150 USDC' : 'Link Wallet'}
              </span>
            </div>
            <div>
              <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
                ${wallet.usdcBalance.toFixed(0)}
              </p>
              <p className="mt-1 truncate font-mono text-[10px] text-emerald-200">+USDC Vault</p>
            </div>
          </div>
        </Photo3DButton>

        <Photo3DButton
          photoSrc={ASSETS.mobaArcane}
          tone="gold"
          active
          scrim="medium"
          onClick={() => repSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          style={{ animationDelay: '45ms' }}
          className="anim-left h-[112px] rounded-[24px] p-4 text-left text-white"
        >
          <div className="flex h-full w-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="apple-3d-orb flex h-9 w-9 items-center justify-center rounded-xl">
                <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
              </span>
              <span className="rounded-lg bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 tabular-nums">
                {wallet.stakedRep} Staked
              </span>
            </div>
            <div>
              <p className="font-mono text-xl sm:text-2xl font-bold text-amber-300 tabular-nums leading-none">
                ◈ {wallet.availableRep}
              </p>
              <p className="mt-1 font-mono text-[10px] text-amber-100/90">REP Staking</p>
            </div>
          </div>
        </Photo3DButton>

        <Photo3DButton
          photoSrc={ASSETS.nightGarage}
          tone="magenta"
          active
          scrim="medium"
          onClick={() => onRecruitReferral()}
          style={{ animationDelay: '90ms' }}
          className="anim-left h-[112px] rounded-[24px] p-4 text-left text-white"
        >
          <div className="flex h-full w-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="apple-3d-orb flex h-9 w-9 items-center justify-center rounded-xl">
                <Users className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
              </span>
              <span className="rounded-lg bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-fuchsia-200">
                +25 REP
              </span>
            </div>
            <div>
              <p className="font-mono text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
                {profile.referrals}
              </p>
              <p className="mt-1 font-mono text-[10px] text-fuchsia-200">Crew Referrals</p>
            </div>
          </div>
        </Photo3DButton>

        <Photo3DButton
          photoSrc={ASSETS.tacticalBunker}
          tone="cyan"
          active={activeEscrows.length > 0}
          scrim="medium"
          onClick={() => {
            if (activeEscrows[0]) onOpenEscrowDrawer(activeEscrows[0].id);
            else escrowSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          style={{ animationDelay: '135ms' }}
          className="anim-left h-[112px] rounded-[24px] p-4 text-left text-white"
        >
          <div className="flex h-full w-full flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="apple-3d-orb flex h-9 w-9 items-center justify-center rounded-xl">
                <ShieldCheck className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              </span>
              <span className="rounded-lg bg-black/55 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                {escrowFeeWaived ? '0% Fee' : 'Shield'}
              </span>
            </div>
            <div>
              <p className="font-mono text-xl sm:text-2xl font-bold text-cyan-300 tabular-nums leading-none">
                {activeEscrows.length} Live
              </p>
              <p className="mt-1 font-mono text-[10px] text-cyan-100/90">Smart Escrows</p>
            </div>
          </div>
        </Photo3DButton>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (5 cols): Active QR Identity + Multi-Wallet Switcher + Sponsor Payouts */}
        <div className="space-y-5 lg:col-span-5">
          {/* Active Identity Token + Crisp Vector SVG QR (or Unlinked Empty State) */}
          {wallet.connected && activeWalletObj && wallet.address ? (
            <section
              aria-label="Cryptographic Wallet Identity Token"
              className="glass-panel rounded-[26px] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-mono text-[11px] font-semibold text-cyan-300">
                    {activeWalletObj.format} · {wallet.provider}
                  </p>
                  <h2 className="truncate font-display text-lg font-bold text-white">
                    {activeWalletObj.label}
                  </h2>
                  <p className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
                    <Fingerprint className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{identityFingerprint}</span>
                  </p>
                </div>

                <div
                  aria-label="Wallet Identity QR Code"
                  className="shrink-0 rounded-2xl border border-cyan-400/40 bg-white p-2 shadow-lg"
                >
                  <svg viewBox="0 0 15 15" className="h-18 w-18" shapeRendering="crispEdges">
                    <rect width="15" height="15" fill="#ffffff" />
                    {qrMatrix.map((row, rIdx) =>
                      row.map((filled, cIdx) =>
                        filled ? (
                          <rect
                            key={`${rIdx}-${cIdx}`}
                            x={cIdx}
                            y={rIdx}
                            width="1"
                            height="1"
                            fill="#090d16"
                          />
                        ) : null
                      )
                    )}
                  </svg>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#050811] px-3 py-2.5">
                <p className="break-all font-mono text-[11px] text-slate-200">{wallet.address}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="cyan"
                  active={copiedType === 'address'}
                  scrim="deep"
                  onClick={() => handleCopy(wallet.address, 'address')}
                  className="h-11 rounded-2xl px-3 text-xs font-bold text-white"
                >
                  {copiedType === 'address' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                      <span>Copy 0x</span>
                    </>
                  )}
                </Photo3DButton>

                <Photo3DButton
                  photoSrc={ASSETS.neonSyndicate}
                  tone="magenta"
                  active={copiedType === 'invite'}
                  scrim="deep"
                  onClick={() => handleCopy(profile.inviteCode, 'invite')}
                  className="h-11 rounded-2xl px-3 text-xs font-bold text-white"
                >
                  {copiedType === 'invite' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
                      <span>{profile.inviteCode}</span>
                    </>
                  )}
                </Photo3DButton>
              </div>
            </section>
          ) : (
            <SpatialEmptyCard
              title="Link Self-Custodial Wallet"
              subtitle="Connect an EVM (0x...) or Solana address via POST /api/wallets to activate your cryptographic QR identity, P2P discovery & Smart Escrow."
              photoSrc={ASSETS.mobaArcane}
              tone="cyan"
              icon={<Wallet className="h-6 w-6 text-cyan-300" aria-hidden="true" />}
              actionLabel="+ Link Wallet"
              onAction={() => {
                setWalletError(null);
                setShowAddModal(true);
              }}
            />
          )}

          {/* 3D Photo-Backed Multi-Wallet Switcher / Adder */}
          <section
            aria-label="Multi-Wallet Manager"
            className="glass-panel rounded-[26px] p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Wallets ({wallet.wallets.length})
                </h2>
              </div>

              <Photo3DButton
                photoSrc={ASSETS.mobaArcane}
                tone="cyan"
                active
                scrim="medium"
                onClick={() => {
                  setWalletError(null);
                  setShowAddModal(true);
                }}
                className="h-10 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
                <span>+ Wallet</span>
              </Photo3DButton>
            </div>

            {walletError && !showAddModal && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {walletError}
              </p>
            )}

            {wallet.wallets.length === 0 ? (
              <p className="rounded-2xl border border-white/8 bg-[#060912] p-4 text-xs text-slate-400">
                No wallets linked yet. Tap <span className="font-semibold text-cyan-300">+ Wallet</span> to add an EVM or Solana identity.
              </p>
            ) : (
              <div className="space-y-2.5">
                {wallet.wallets.map((item) => {
                  const isActive = item.id === wallet.activeWalletId;
                  const isEditing = editingWalletId === item.id;
                  const cardPhoto = item.format === 'Solana' ? ASSETS.mobaArcane : ASSETS.vanguardBundle;

                  return (
                    <div
                      key={item.id}
                      className={`relative overflow-hidden rounded-2xl border p-3.5 transition-all ${
                        isActive
                          ? 'border-cyan-400/55 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                          : 'border-white/10'
                      }`}
                    >
                      <div className="pointer-events-none absolute inset-0 overflow-hidden">
                        <img
                          src={cardPhoto}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="gif-motion-bg h-full w-full object-cover opacity-28"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[#060912]/94 via-[#060912]/84 to-[#060912]/65" />
                      </div>

                      <div className="relative z-10 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editLabelDraft}
                                  onChange={(e) => setEditLabelDraft(e.target.value)}
                                  aria-label="Edit wallet label"
                                  className="h-8 flex-1 rounded-lg border border-cyan-400/40 bg-[#050811] px-2 text-xs text-white focus:outline-none"
                                />
                                <Photo3DButton
                                  photoSrc={ASSETS.tacticalBunker}
                                  tone="cyan"
                                  active
                                  onClick={() => {
                                    onRenameWallet(item.id, editLabelDraft);
                                    setEditingWalletId(null);
                                  }}
                                  className="h-8 rounded-lg px-2.5 text-[11px] font-bold text-white"
                                >
                                  <span>Save</span>
                                </Photo3DButton>
                              </div>
                            ) : (
                              <p className="truncate font-display text-sm font-bold text-white">
                                {item.label}
                              </p>
                            )}
                            <p className="mt-0.5 font-mono text-[11px] text-slate-300">
                              {item.format} · {shortenWalletAddress(item.address)}
                            </p>
                          </div>

                          <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums shrink-0">
                            ${(isActive ? wallet.usdcBalance : item.usdcBalance).toFixed(0)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Active</span>
                            </span>
                          ) : (
                            <Photo3DButton
                              photoSrc={cardPhoto}
                              tone="cyan"
                              scrim="deep"
                              onClick={() => onSwitchWallet(item.id)}
                              className="h-8 rounded-xl px-3 text-[11px] font-bold text-white"
                            >
                              <span>Switch</span>
                            </Photo3DButton>
                          )}

                          <div className="flex items-center gap-1.5">
                            <Photo3DButton
                              photoSrc={ASSETS.analystDesk}
                              tone="neutral"
                              scrim="deep"
                              aria-label={`Rename ${item.label}`}
                              onClick={() => {
                                setEditingWalletId(item.id);
                                setEditLabelDraft(item.label);
                              }}
                              className="h-8 w-8 rounded-xl text-slate-200"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Photo3DButton>
                            {wallet.wallets.length > 1 && (
                              <Photo3DButton
                                photoSrc={ASSETS.fightingRing}
                                tone="magenta"
                                scrim="deep"
                                aria-label={`Remove ${item.label}`}
                                onClick={async () => {
                                  const res = await onRemoveWallet(item.id);
                                  if (!res.ok) setWalletError(res.error ?? null);
                                  else setWalletError(null);
                                }}
                                className="h-8 w-8 rounded-xl text-rose-200"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </Photo3DButton>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Sponsor Payout Claims */}
          <section
            aria-label="Sponsor Deal Payouts"
            className="glass-panel rounded-[26px] border border-amber-400/25 p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">Sponsors</h2>
              </div>
              <span className="font-mono text-xs text-amber-300 tabular-nums">
                {claimableDeals.length} ready
              </span>
            </div>

            {sponsorDeals.length === 0 ? (
              <p className="rounded-2xl border border-white/8 bg-[#060912] p-4 text-xs text-slate-400">
                No signed sponsor milestones yet. Negotiate &amp; sign deals inside any Club&apos;s <span className="font-semibold text-amber-300">Sponsors</span> zone.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sponsorDeals.map((deal) => (
                  <div
                    key={deal.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#060912] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold text-white">
                        {deal.brandName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {deal.clubName} · ${deal.amountUsdc.toLocaleString()}
                      </p>
                    </div>

                    {deal.status === 'Claimable' ? (
                      <Photo3DButton
                        photoSrc={ASSETS.vanguardBundle}
                        tone="gold"
                        active
                        onClick={() => onClaimSponsorPayout(deal.id)}
                        className="h-10 shrink-0 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
                      >
                        <Coins className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                        <span>Claim</span>
                      </Photo3DButton>
                    ) : (
                      <span className="font-mono text-[11px] font-semibold text-emerald-300 shrink-0">
                        {deal.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (7 cols): Photo-Backed REP Staking + Smart Escrow Ledger + Crew Unlocks */}
        <div className="space-y-5 lg:col-span-7">
          {/* PHOTO-BACKED REP STAKING PREDICTION CARDS */}
          <section
            ref={repSectionRef}
            aria-label="Live REP Staking"
            className="glass-panel rounded-[26px] border border-amber-400/25 p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">REP Staking</h2>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                  ◈ {wallet.availableRep}
                </span>
                <Photo3DButton
                  photoSrc={ASSETS.mobaArcane}
                  tone="gold"
                  active
                  onClick={() => {
                    setPredError(null);
                    setShowPredModal(true);
                  }}
                  className="h-9 rounded-xl px-3 text-xs font-bold text-white whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                  <span>+ Call</span>
                </Photo3DButton>
              </div>
            </div>

            {stakeError && (
              <p role="alert" className="text-xs font-medium text-rose-400">
                {stakeError}
              </p>
            )}

            {posts.length === 0 ? (
              <p className="rounded-2xl border border-white/8 bg-[#060912] p-4 text-xs text-slate-400">
                No live prediction calls yet. Tap <span className="font-semibold text-amber-300">+ Call</span> to open a match prediction pool via API.
              </p>
            ) : (
              <div className="space-y-3">
                {posts.map((post, idx) => (
                  <article
                    key={post.id}
                    style={{ animationDelay: `${idx * 45}ms` }}
                    className="anim-left relative overflow-hidden rounded-[22px] border border-white/14 bg-[#060912]"
                  >
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      <img
                        src={post.externalMedia.previewImage}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="gif-motion-bg h-full w-full object-cover opacity-40"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#050810]/94 via-[#050810]/78 to-[#050810]/55" />
                    </div>

                    <div className="relative z-10 flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={getPortraitForHandle(post.authorHandle)}
                          alt={post.authorHandle}
                          referrerPolicy="no-referrer"
                          className="h-11 w-11 shrink-0 rounded-2xl border border-white/25 object-cover"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                            {post.game} · {post.stakeMultiplier}x · {post.stakedPoolRep} REP
                          </p>
                          <h3 className="truncate font-display text-sm font-bold text-white sm:text-base">
                            {post.predictionLabel}
                          </h3>
                          <p className="font-mono text-[11px] text-slate-300">
                            @{post.authorHandle}
                            {post.userStakedRep > 0 ? ` · ${post.userStakedRep} Staked` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Photo3DButton
                          photoSrc={post.externalMedia.previewImage}
                          tone="cyan"
                          active={post.userVote === 'up'}
                          scrim="deep"
                          onClick={() => onVotePost(post.id, 'up')}
                          aria-label={`Upvote ${post.predictionLabel}`}
                          className="h-10 rounded-xl px-3 font-mono text-xs font-bold text-white tabular-nums"
                        >
                          <ThumbsUp className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                          <span>{post.likes}</span>
                        </Photo3DButton>

                        {post.outcome === 'verified_win' &&
                        post.userStakedRep > 0 &&
                        !post.claimedByUser ? (
                          <Photo3DButton
                            photoSrc={ASSETS.stadiumVip}
                            tone="emerald"
                            active
                            onClick={() => onClaimStake(post.id)}
                            className="h-10 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
                          >
                            <span>+{Math.round(post.userStakedRep * post.stakeMultiplier)} REP</span>
                          </Photo3DButton>
                        ) : post.claimedByUser ? (
                          <span className="font-mono text-xs font-bold text-emerald-300 px-2">
                            Claimed
                          </span>
                        ) : (
                          <>
                            <Photo3DButton
                              photoSrc={ASSETS.mobaArcane}
                              tone="gold"
                              active
                              onClick={async () => {
                                const res = await onStakeRep(post.id, 50);
                                setStakeError(res.ok ? null : res.error ?? 'Unable to stake REP.');
                              }}
                              className="h-10 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
                            >
                              <span>Stake 50</span>
                            </Photo3DButton>
                            {post.userStakedRep > 0 && (
                              <Photo3DButton
                                photoSrc={ASSETS.stadiumVip}
                                tone="emerald"
                                scrim="medium"
                                onClick={() => onVerifyPostWin(post.id)}
                                className="h-10 rounded-xl px-3 text-xs font-bold text-emerald-200 whitespace-nowrap"
                              >
                                <span>Verify Win</span>
                              </Photo3DButton>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* SMART ESCROW CONTRACTS */}
          <section
            ref={escrowSectionRef}
            aria-label="Smart Escrow Contracts"
            className="glass-panel rounded-[26px] p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-white">
                  Escrows ({escrows.length})
                </h2>
              </div>
              <span className="font-mono text-[11px] text-slate-400">4-Step Shield</span>
            </div>

            {escrows.length === 0 ? (
              <p className="rounded-2xl border border-white/8 bg-[#060912] p-4 text-xs text-slate-400">
                No active Smart Escrow contracts yet. Initiate a Rent or Buy flow from <span className="font-semibold text-cyan-300">Stores</span>.
              </p>
            ) : (
              <div className="space-y-2.5">
                {escrows.map((contract) => {
                  const stepIdx = getEscrowStepIndex(contract.status);
                  const isSettled = contract.status === 'settled';
                  return (
                    <article
                      key={contract.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#060912] p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={getPortraitForHandle(contract.counterpartyHandle)}
                          alt={contract.counterpartyHandle}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 shrink-0 rounded-xl border border-white/20 object-cover"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-mono text-[11px] text-cyan-300 tabular-nums">
                            {contract.id} · Step {stepIdx}/4 · {contract.amountUsdc} USDC
                          </p>
                          <h3 className="truncate font-display text-sm font-bold text-white">
                            {contract.title}
                          </h3>
                        </div>
                      </div>

                      <Photo3DButton
                        photoSrc={isSettled ? ASSETS.stadiumVip : ASSETS.plasmaCarbine}
                        tone={isSettled ? 'emerald' : 'magenta'}
                        active={!isSettled}
                        onClick={() => onOpenEscrowDrawer(contract.id)}
                        className="h-10 shrink-0 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
                      >
                        {isSettled ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                            <span>Receipt</span>
                          </>
                        ) : (
                          <>
                            <span>Step {stepIdx}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </Photo3DButton>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* CREW REFERRAL UNLOCKS */}
          <section
            aria-label="Crew Progression Unlocks"
            className="glass-panel rounded-[26px] p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">
                Crew Perks ({profile.referrals})
              </h2>
              <Photo3DButton
                photoSrc={ASSETS.nightGarage}
                tone="magenta"
                active
                onClick={() => onRecruitReferral()}
                className="h-10 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
              >
                <UserPlus className="h-3.5 w-3.5 text-fuchsia-200" aria-hidden="true" />
                <span>+1 Referral</span>
              </Photo3DButton>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CREW_MILESTONES.map((m) => {
                const unlocked = crewProgress.unlockedKeys.has(m.perkKey);
                return (
                  <div
                    key={m.perkKey}
                    className={`rounded-2xl border p-3 ${
                      unlocked
                        ? 'border-emerald-400/35 bg-emerald-400/8'
                        : 'border-white/8 bg-[#060910]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                      <span className={unlocked ? 'font-bold text-emerald-300' : 'text-slate-400'}>
                        {unlocked ? 'Unlocked' : `${m.requiredReferrals} Crew`}
                      </span>
                      <span className="text-slate-500">Lv.{m.level}</span>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-white">{m.title}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* PHOTO-3D ADD WALLET MODAL */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            key="add-wallet-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowAddModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-wallet-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[28px] border border-white/15 bg-[#0A0F1A] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 id="add-wallet-title" className="font-display text-lg font-bold text-white">
                  + Link Wallet Identity
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="neutral"
                  scrim="deep"
                  onClick={() => setShowAddModal(false)}
                  aria-label="Close Add Wallet modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              <form onSubmit={handleAddSubmit} noValidate className="space-y-3.5">
                <input
                  id="new-wallet-label"
                  type="text"
                  aria-label="Wallet Label"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label · e.g. Tournament Vault"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#060910] px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-2">
                  {PROVIDER_TILES.map((p) => (
                    <Photo3DButton
                      key={p.provider}
                      photoSrc={p.photo}
                      tone={p.tone}
                      active={newProvider === p.provider}
                      scrim="deep"
                      onClick={() => setNewProvider(p.provider)}
                      className="h-11 rounded-xl px-2.5 text-xs font-bold text-white"
                    >
                      <span>{p.provider}</span>
                    </Photo3DButton>
                  ))}
                </div>

                <input
                  id="new-wallet-addr"
                  type="text"
                  aria-label="Wallet Address"
                  value={newAddress}
                  onChange={(e) => {
                    setNewAddress(e.target.value);
                    setWalletError(null);
                  }}
                  placeholder="0x... (EVM) or Solana Base58"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#060910] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                />

                {walletError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {walletError}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <Photo3DButton
                    photoSrc={ASSETS.fightingRing}
                    tone="neutral"
                    scrim="deep"
                    onClick={() => setShowAddModal(false)}
                    className="h-11 rounded-2xl text-xs font-bold text-slate-200"
                  >
                    <span>Cancel</span>
                  </Photo3DButton>
                  <Photo3DButton
                    type="submit"
                    disabled={submittingWallet}
                    photoSrc={ASSETS.mobaArcane}
                    tone="cyan"
                    active
                    className="h-11 rounded-2xl text-xs font-bold text-white"
                  >
                    <Wallet className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
                    <span>{submittingWallet ? 'Linking…' : 'Activate'}</span>
                  </Photo3DButton>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PHOTO-3D CREATE PREDICTION CALL MODAL */}
      <AnimatePresence>
        {showPredModal && (
          <motion.div
            key="add-pred-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowPredModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-pred-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[28px] border border-amber-400/35 bg-[#0A0F1A] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 id="add-pred-title" className="font-display text-lg font-bold text-white">
                  + Live REP Call
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.mobaArcane}
                  tone="neutral"
                  scrim="deep"
                  onClick={() => setShowPredModal(false)}
                  aria-label="Close Prediction modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              <form onSubmit={handleCreatePredSubmit} noValidate className="space-y-3">
                <input
                  type="text"
                  aria-label="Prediction Call"
                  value={predLabel}
                  onChange={(e) => {
                    setPredLabel(e.target.value);
                    setPredError(null);
                  }}
                  placeholder="e.g. Squad wins Bo3 Finals 2-0"
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#060910] px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    aria-label="Game Title"
                    value={predGame}
                    onChange={(e) => setPredGame(e.target.value)}
                    placeholder="Game"
                    className="h-11 rounded-xl border border-white/12 bg-[#060910] px-3 text-xs text-white focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.1"
                    min="1.1"
                    max="5"
                    aria-label="Multiplier"
                    value={predMult}
                    onChange={(e) => setPredMult(e.target.value)}
                    placeholder="1.8x"
                    className="h-11 rounded-xl border border-white/12 bg-[#060910] px-3 font-mono text-xs text-white tabular-nums focus:outline-none"
                  />
                </div>

                <input
                  type="url"
                  aria-label="Optional External Clip HTTPS URL"
                  value={predUrl}
                  onChange={(e) => setPredUrl(e.target.value)}
                  placeholder="Optional https://clip.example.com/..."
                  className="h-11 w-full rounded-xl border border-white/12 bg-[#060910] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />

                {predError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {predError}
                  </p>
                )}

                <Photo3DButton
                  type="submit"
                  disabled={submittingPred}
                  photoSrc={ASSETS.mobaArcane}
                  tone="gold"
                  active
                  className="h-11 w-full rounded-2xl text-xs font-bold text-white"
                >
                  <Flame className="h-4 w-4 text-amber-200" aria-hidden="true" />
                  <span>{submittingPred ? 'Publishing…' : 'Open Prediction Pool'}</span>
                </Photo3DButton>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
