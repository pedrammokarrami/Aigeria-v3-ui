import { useEffect, useState } from 'react';
import {
  Clock,
  Crown,
  ExternalLink,
  Layers,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type {
  GameGenre,
  MarketAssetCategory,
  MarketListing,
  StorefrontItem,
  TradeMode,
} from '../types/hub';
import {
  GENRE_LABELS,
  getPortraitForHandle,
  validateExternalHttpsUrl,
} from '../utils/hubLogic';
import { Photo3DButton, Photo3DLink, type Photo3DTone } from './Photo3DButton';
import { ApiErrorBanner, SpatialEmptyCard, SpatialLoadingSkeleton } from './AsyncStateViews';

interface MarketStoreHubViewProps {
  listings: MarketListing[];
  storefrontItems: StorefrontItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  walletConnected: boolean;
  usdcBalance: number;
  escrowFeeWaived: boolean;
  activeEscrowCount: number;
  onAddListing: (
    listing: Omit<MarketListing, 'id' | 'verifiedMetadataHash' | 'sellerHandle' | 'sellerRep'>
  ) => Promise<{ ok: boolean; error?: string }>;
  onStartEscrow: (listing: MarketListing) => Promise<{ ok: boolean; error?: string }>;
  onAddStorefrontItem: (
    item: Omit<StorefrontItem, 'id' | 'clicks'>
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteStorefrontItem: (itemId: string) => Promise<void> | void;
  onTrackStorefrontClick: (itemId: string) => void;
  onOpenWallet: () => void;
}

type StoreFilterKey = 'all' | 'club' | 'pro' | 'escrow';

const FILTER_TILES: Array<{
  key: StoreFilterKey;
  label: string;
  photo: string;
  tone: Photo3DTone;
}> = [
  { key: 'all', label: 'All', photo: ASSETS.vanguardBundle, tone: 'magenta' },
  { key: 'club', label: 'Club', photo: ASSETS.stadiumVip, tone: 'emerald' },
  { key: 'pro', label: 'Pro', photo: ASSETS.analystDesk, tone: 'cyan' },
  { key: 'escrow', label: 'Escrow', photo: ASSETS.plasmaCarbine, tone: 'gold' },
];

function FilterIcon({ filterKey }: { filterKey: StoreFilterKey }) {
  switch (filterKey) {
    case 'all':
      return <Layers className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />;
    case 'club':
      return <Crown className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
    case 'pro':
      return <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />;
    case 'escrow':
      return <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />;
  }
}

export function MarketStoreHubView({
  listings,
  storefrontItems,
  loading = false,
  error = null,
  onRetry,
  walletConnected,
  usdcBalance,
  escrowFeeWaived,
  activeEscrowCount,
  onAddListing,
  onStartEscrow,
  onAddStorefrontItem,
  onDeleteStorefrontItem,
  onTrackStorefrontClick,
  onOpenWallet,
}: MarketStoreHubViewProps) {
  const [submitting, setSubmitting] = useState(false);
  const [activeFilter, setActiveFilter] = useState<StoreFilterKey>('all');
  const [escrowModeFilter, setEscrowModeFilter] = useState<'all' | TradeMode>('all');
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // Unified Publish Modal ("+" tile)
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [publishKind, setPublishKind] = useState<'escrow' | 'storefront'>('escrow');

  // Escrow form state
  const [listTitle, setListTitle] = useState('');
  const [listGame, setListGame] = useState('Velox Arena');
  const [listGenre, setListGenre] = useState<GameGenre>('tactical-shooter');
  const [listCategory, setListCategory] = useState<MarketAssetCategory>('Account');
  const [listTradeMode, setListTradeMode] = useState<TradeMode>('Timed Rental');
  const [listPrice, setListPrice] = useState('32');
  const [listRentalHours, setListRentalHours] = useState('48');
  const [listInspectUrl, setListInspectUrl] = useState('');
  const [listTerms, setListTerms] = useState('Smart Escrow locks USDC until verified handover.');
  const [formError, setFormError] = useState<string | null>(null);

  // Storefront form state
  const [sfOwnerScope, setSfOwnerScope] = useState<'personal' | 'club'>('club');
  const [sfTitle, setSfTitle] = useState('');
  const [sfType, setSfType] = useState<StorefrontItem['type']>('Digital Guide');
  const [sfGame, setSfGame] = useState('Velox Arena');
  const [sfPriceUsd, setSfPriceUsd] = useState('19');
  const [sfExternalUrl, setSfExternalUrl] = useState('');
  const [sfDescription, setSfDescription] = useState('');

  useEffect(() => {
    if (!showPublishModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPublishModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showPublishModal]);

  const showEscrowCards = activeFilter === 'all' || activeFilter === 'escrow';
  const showStorefrontCards =
    activeFilter === 'all' || activeFilter === 'club' || activeFilter === 'pro';

  const visibleEscrow = listings.filter(
    (item) => escrowModeFilter === 'all' || item.tradeMode === escrowModeFilter
  );

  const visibleStorefront = storefrontItems.filter((item) => {
    if (activeFilter === 'club') return item.ownerScope === 'club';
    if (activeFilter === 'pro') return item.ownerScope === 'personal';
    return true;
  });

  const getCountForFilter = (key: StoreFilterKey) => {
    if (key === 'all') return listings.length + storefrontItems.length;
    if (key === 'club') return storefrontItems.filter((i) => i.ownerScope === 'club').length;
    if (key === 'pro') return storefrontItems.filter((i) => i.ownerScope === 'personal').length;
    return listings.length;
  };

  const handleTriggerEscrow = async (listing: MarketListing) => {
    setErrorBanner(null);
    const res = await onStartEscrow(listing);
    if (!res.ok) {
      setErrorBanner(res.error || 'Could not initiate Smart Escrow.');
    }
  };

  const handlePublishEscrow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (listTitle.trim().length < 4) {
      setFormError('Title must be at least 4 characters.');
      return;
    }
    const urlCheck = validateExternalHttpsUrl(listInspectUrl);
    if (!urlCheck.valid) {
      setFormError(urlCheck.reason || 'Valid external HTTPS URL required.');
      return;
    }
    const price = Number(listPrice);
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Price must be greater than 0 USDC.');
      return;
    }
    const rentalHrs =
      listTradeMode === 'Timed Rental' ? Math.max(1, Number(listRentalHours) || 24) : undefined;

    setSubmitting(true);
    const res = await onAddListing({
      title: listTitle.trim(),
      game: listGame.trim() || 'Velox Arena',
      genre: listGenre,
      category: listCategory,
      tradeMode: listTradeMode,
      priceUsdc: price,
      rentalHours: rentalHrs,
      handoverTerms: listTerms.trim() || 'Smart Escrow verification required.',
      externalPreviewUrl: listInspectUrl.trim(),
      previewImage: listCategory === 'Weapon' ? ASSETS.plasmaCarbine : ASSETS.vanguardBundle,
      specs: [
        listTradeMode === 'Timed Rental' ? `${rentalHrs}h Rental` : 'Direct Sale',
        'HTTPS Verified',
      ],
      isUserListed: true,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || 'Failed to publish Smart Escrow listing.');
      return;
    }

    setListTitle('');
    setListInspectUrl('');
    setFormError(null);
    setNoticeBanner('Smart Escrow asset listed.');
    setShowPublishModal(false);
    setActiveFilter('escrow');
  };

  const handlePublishStorefront = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sfTitle.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    const urlCheck = validateExternalHttpsUrl(sfExternalUrl);
    if (!urlCheck.valid) {
      setFormError(urlCheck.reason || 'Valid external HTTPS URL required.');
      return;
    }
    const numericPrice = Number(sfPriceUsd);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setFormError('Price must be greater than $0.');
      return;
    }

    setSubmitting(true);
    const res = await onAddStorefrontItem({
      ownerScope: sfOwnerScope,
      title: sfTitle.trim(),
      type: sfType,
      game: sfGame.trim() || 'Multi-Genre',
      priceUsd: numericPrice,
      externalUrl: sfExternalUrl.trim(),
      coverImageUrl: sfOwnerScope === 'club' ? ASSETS.stadiumVip : ASSETS.analystDesk,
      description: sfDescription.trim() || `${sfType} · External HTTPS Storefront`,
      isUserCreated: true,
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormError(res.error || 'Failed to publish storefront link.');
      return;
    }

    setSfTitle('');
    setSfExternalUrl('');
    setSfDescription('');
    setSfPriceUsd('19');
    setFormError(null);
    setNoticeBanner('External HTTPS link published.');
    setShowPublishModal(false);
    setActiveFilter(sfOwnerScope === 'club' ? 'club' : 'pro');
  };

  return (
    <div className="space-y-5">
      {/* Top Compact Spatial Header + Vault Quick Tile */}
      <div className="anim-top flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold text-amber-300">
            Smart Escrow · External HTTPS Only
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Stores
          </h1>
        </div>

        <Photo3DButton
          photoSrc={ASSETS.tacticalBunker}
          tone="emerald"
          active={activeEscrowCount > 0}
          scrim="deep"
          onClick={onOpenWallet}
          aria-label="Open Vault and Smart Escrows"
          className="h-12 rounded-2xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
        >
          <span className="apple-3d-orb flex h-7 w-7 items-center justify-center rounded-xl">
            <Wallet className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
          </span>
          <span className="font-mono tabular-nums">
            {walletConnected ? `$${usdcBalance.toFixed(0)}` : 'Vault'}
          </span>
          <span className="rounded-lg bg-black/50 px-2 py-0.5 font-mono text-[10px] text-cyan-200 tabular-nums">
            {activeEscrowCount} Escrow{escrowFeeWaived ? ' · 0%' : ''}
          </span>
        </Photo3DButton>
      </div>

      {/* 5 Photo-Backed 3D Category Tiles: All, Club, Pro, Escrow, + */}
      <section
        aria-label="Store Categories"
        className="grid grid-cols-5 gap-2 sm:gap-3"
      >
        {FILTER_TILES.map((tile, idx) => {
          const isActive = activeFilter === tile.key;
          return (
            <Photo3DButton
              key={tile.key}
              photoSrc={tile.photo}
              tone={tile.tone}
              active={isActive}
              scrim={isActive ? 'light' : 'medium'}
              onClick={() => setActiveFilter(tile.key)}
              style={{ animationDelay: `${idx * 40}ms` }}
              className="anim-left h-[78px] sm:h-[88px] rounded-2xl px-2 py-2.5 text-white"
            >
              <div className="flex flex-col items-center justify-center gap-1.5">
                <span className="apple-3d-orb flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl">
                  <FilterIcon filterKey={tile.key} />
                </span>
                <div className="flex items-center gap-1 leading-none">
                  <span className="font-display text-xs sm:text-sm font-bold">{tile.label}</span>
                  <span className="hidden sm:inline font-mono text-[10px] text-white/75 tabular-nums">
                    {getCountForFilter(tile.key)}
                  </span>
                </div>
              </div>
            </Photo3DButton>
          );
        })}

        <Photo3DButton
          photoSrc={ASSETS.neonSyndicate}
          tone="violet"
          active={showPublishModal}
          scrim="light"
          onClick={() => {
            setFormError(null);
            setPublishKind(activeFilter === 'club' || activeFilter === 'pro' ? 'storefront' : 'escrow');
            setShowPublishModal(true);
          }}
          aria-label="List new asset or external store link"
          style={{ animationDelay: '160ms' }}
          className="anim-right h-[78px] sm:h-[88px] rounded-2xl px-2 py-2.5 text-white"
        >
          <div className="flex flex-col items-center justify-center gap-1.5">
            <span className="apple-3d-orb flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl">
              <Plus className="h-4 w-4 text-violet-200" aria-hidden="true" />
            </span>
            <span className="font-display text-xs sm:text-sm font-bold">+ List</span>
          </div>
        </Photo3DButton>
      </section>

      {/* Secondary Escrow Mode Photo-3D Filter (only when viewing Escrow) */}
      {activeFilter === 'escrow' && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: 'All Escrow', photo: ASSETS.plasmaCarbine, tone: 'gold' as Photo3DTone },
              { id: 'Timed Rental', label: 'Timed Rental', photo: ASSETS.nightGarage, tone: 'violet' as Photo3DTone },
              { id: 'Sale', label: 'Direct Sale', photo: ASSETS.vanguardBundle, tone: 'magenta' as Photo3DTone },
            ] as const
          ).map((mode) => (
            <Photo3DButton
              key={mode.id}
              photoSrc={mode.photo}
              tone={mode.tone}
              active={escrowModeFilter === mode.id}
              scrim="deep"
              onClick={() => setEscrowModeFilter(mode.id)}
              className="h-10 rounded-xl px-3.5 text-xs font-bold text-white whitespace-nowrap"
            >
              <span>{mode.label}</span>
            </Photo3DButton>
          ))}
        </div>
      )}

      {/* Feedback Banners */}
      {errorBanner && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-400/40 bg-rose-500/12 px-4 py-2.5 text-xs text-rose-100"
        >
          <span>{errorBanner}</span>
          <Photo3DButton
            photoSrc={ASSETS.stadiumVip}
            tone="emerald"
            active
            onClick={onOpenWallet}
            className="h-9 rounded-xl px-3 text-xs font-bold text-white"
          >
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vault</span>
          </Photo3DButton>
        </div>
      )}

      {noticeBanner && (
        <div
          role="status"
          className="flex items-center justify-between rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-200"
        >
          <span>{noticeBanner}</span>
          <Photo3DButton
            photoSrc={ASSETS.tacticalBunker}
            tone="neutral"
            onClick={() => setNoticeBanner(null)}
            aria-label="Dismiss notice"
            className="h-7 w-7 rounded-lg text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </Photo3DButton>
        </div>
      )}

      {/* API Error / Loading / Empty States */}
      {error && onRetry && <ApiErrorBanner message={error} onRetry={onRetry} />}

      {loading ? (
        <SpatialLoadingSkeleton cards={3} />
      ) : (showEscrowCards ? visibleEscrow.length : 0) +
          (showStorefrontCards ? visibleStorefront.length : 0) ===
        0 ? (
        <SpatialEmptyCard
          title="No Store Listings Yet"
          subtitle="Publish a verified external HTTPS storefront link or a Smart Escrow account/item listing via POST /api/stores."
          photoSrc={ASSETS.vanguardBundle}
          tone="gold"
          icon={<Store className="h-6 w-6 text-amber-300" aria-hidden="true" />}
          actionLabel="+ Publish Listing"
          onAction={() => {
            setFormError(null);
            setPublishKind(activeFilter === 'club' || activeFilter === 'pro' ? 'storefront' : 'escrow');
            setShowPublishModal(true);
          }}
        />
      ) : (
      /* FULL-BLEED 3D PRODUCT & SMART ESCROW ACCOUNT GRID */
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {showEscrowCards &&
          visibleEscrow.map((listing, idx) => (
            <article
              key={listing.id}
              style={{ animationDelay: `${idx * 40}ms` }}
              className="anim-left group relative flex min-h-[296px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/15 bg-[#080C16] shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
            >
              {/* Full-bleed live-motion artwork */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <img
                  src={listing.previewImage}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  className="gif-motion-bg h-full w-full object-cover opacity-70 transition-opacity duration-300 group-hover:opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050810] via-[#050810]/68 to-black/25" />
              </div>

              {/* Top Specular Tag Strip */}
              <div className="relative z-10 flex items-center justify-between gap-2 p-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 backdrop-blur-md">
                  {listing.tradeMode === 'Timed Rental' ? (
                    <Clock className="h-3 w-3 text-violet-300" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                  )}
                  <span>{listing.tradeMode === 'Timed Rental' ? `${listing.rentalHours ?? 48}h` : 'Sale'}</span>
                </span>
                <span className="rounded-xl border border-amber-300/35 bg-black/65 px-2.5 py-1 font-mono text-xs font-bold text-amber-300 backdrop-blur-md tabular-nums">
                  {listing.priceUsdc} USDC
                </span>
              </div>

              {/* Bottom Title + Real Portrait Seller + 3D Photo Actions */}
              <div className="relative z-10 space-y-3 p-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-cyan-300">
                      {listing.game} · {listing.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <img
                        src={getPortraitForHandle(listing.sellerHandle)}
                        alt={listing.sellerHandle}
                        referrerPolicy="no-referrer"
                        className="h-5 w-5 rounded-full border border-white/25 object-cover"
                      />
                      <span className="font-mono text-[11px] text-slate-200">
                        @{listing.sellerHandle}
                      </span>
                    </div>
                  </div>
                  <h2 className="font-display text-base font-bold leading-snug text-white">
                    {listing.title}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Photo3DLink
                    href={listing.externalPreviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    photoSrc={listing.previewImage}
                    tone="cyan"
                    scrim="deep"
                    className="h-11 rounded-2xl px-3 text-xs font-bold text-white"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    <span>Inspect</span>
                  </Photo3DLink>

                  <Photo3DButton
                    photoSrc={
                      listing.tradeMode === 'Timed Rental'
                        ? ASSETS.nightGarage
                        : ASSETS.vanguardBundle
                    }
                    tone={listing.tradeMode === 'Timed Rental' ? 'violet' : 'magenta'}
                    active
                    scrim="medium"
                    onClick={() => handleTriggerEscrow(listing)}
                    className="h-11 rounded-2xl px-3 text-xs font-bold text-white"
                  >
                    {listing.tradeMode === 'Timed Rental' ? (
                      <>
                        <Clock className="h-3.5 w-3.5 text-violet-200" aria-hidden="true" />
                        <span>Rent</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5 text-fuchsia-200" aria-hidden="true" />
                        <span>Buy</span>
                      </>
                    )}
                  </Photo3DButton>
                </div>
              </div>
            </article>
          ))}

        {showStorefrontCards &&
          visibleStorefront.map((item, idx) => (
            <article
              key={item.id}
              style={{ animationDelay: `${(idx + 2) * 40}ms` }}
              className="anim-left group relative flex min-h-[296px] flex-col justify-between overflow-hidden rounded-[26px] border border-white/15 bg-[#080C16] shadow-[0_18px_48px_rgba(0,0,0,0.65)]"
            >
              {/* Full-bleed live-motion cover */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <img
                  src={item.coverImageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="gif-motion-bg h-full w-full object-cover opacity-70 transition-opacity duration-300 group-hover:opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050810] via-[#050810]/68 to-black/25" />
              </div>

              {/* Top Scope & Price */}
              <div className="relative z-10 flex items-center justify-between gap-2 p-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-200 backdrop-blur-md">
                  {item.ownerScope === 'club' ? (
                    <Crown className="h-3 w-3 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3 w-3 text-cyan-300" aria-hidden="true" />
                  )}
                  <span>{item.ownerScope === 'club' ? 'Club' : 'Pro'}</span>
                </span>
                <span className="rounded-xl border border-cyan-300/35 bg-black/65 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300 backdrop-blur-md tabular-nums">
                  ${item.priceUsd}
                </span>
              </div>

              {/* Bottom Title + Photo-3D External Link */}
              <div className="relative z-10 space-y-3 p-4">
                <div className="space-y-1">
                  <p className="font-mono text-[11px] font-semibold text-fuchsia-300">
                    {item.game} · {item.type} · {item.clicks} opens
                  </p>
                  <h2 className="font-display text-base font-bold leading-snug text-white">
                    {item.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <Photo3DLink
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onTrackStorefrontClick(item.id)}
                    photoSrc={item.coverImageUrl}
                    tone={item.ownerScope === 'club' ? 'emerald' : 'cyan'}
                    active
                    scrim="medium"
                    className="h-11 flex-1 rounded-2xl px-4 text-xs font-bold text-white"
                  >
                    <Store className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                    <span>Open Link</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Photo3DLink>

                  {item.isUserCreated && (
                    <Photo3DButton
                      photoSrc={ASSETS.fightingRing}
                      tone="magenta"
                      scrim="deep"
                      onClick={() => onDeleteStorefrontItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="h-11 w-11 shrink-0 rounded-2xl text-rose-200"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Photo3DButton>
                  )}
                </div>
              </div>
            </article>
          ))}
      </div>
      )}

      {/* UNIFIED PHOTO-3D PUBLISH MODAL ("+ List") */}
      <AnimatePresence>
        {showPublishModal && (
          <motion.div
            key="publish-store-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowPublishModal(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-3 backdrop-blur-sm sm:items-center"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="publish-store-title"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-white/15 bg-[#090D18] p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <h2 id="publish-store-title" className="font-display text-lg font-bold text-white">
                  + New Listing
                </h2>
                <Photo3DButton
                  photoSrc={ASSETS.tacticalBunker}
                  tone="neutral"
                  scrim="deep"
                  onClick={() => setShowPublishModal(false)}
                  aria-label="Close Publish modal"
                  className="h-9 w-9 rounded-xl text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Photo3DButton>
              </div>

              {/* Photo-3D Listing Kind Switcher */}
              <div className="grid grid-cols-2 gap-2.5">
                <Photo3DButton
                  photoSrc={ASSETS.plasmaCarbine}
                  tone="gold"
                  active={publishKind === 'escrow'}
                  onClick={() => {
                    setPublishKind('escrow');
                    setFormError(null);
                  }}
                  className="h-12 rounded-2xl px-3 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>Smart Escrow</span>
                </Photo3DButton>

                <Photo3DButton
                  photoSrc={ASSETS.analystDesk}
                  tone="cyan"
                  active={publishKind === 'storefront'}
                  onClick={() => {
                    setPublishKind('storefront');
                    setFormError(null);
                  }}
                  className="h-12 rounded-2xl px-3 text-xs font-bold text-white"
                >
                  <Store className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span>External Link</span>
                </Photo3DButton>
              </div>

              {publishKind === 'escrow' ? (
                <form onSubmit={handlePublishEscrow} noValidate className="space-y-3">
                  <input
                    type="text"
                    aria-label="Listing Title"
                    value={listTitle}
                    onChange={(e) => {
                      setListTitle(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Title · e.g. Immortal Account 48h Rental"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <Photo3DButton
                      photoSrc={ASSETS.nightGarage}
                      tone="violet"
                      active={listTradeMode === 'Timed Rental'}
                      onClick={() => setListTradeMode('Timed Rental')}
                      className="h-10 rounded-xl text-xs font-bold text-white"
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Timed Rental</span>
                    </Photo3DButton>
                    <Photo3DButton
                      photoSrc={ASSETS.vanguardBundle}
                      tone="magenta"
                      active={listTradeMode === 'Sale'}
                      onClick={() => setListTradeMode('Sale')}
                      className="h-10 rounded-xl text-xs font-bold text-white"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Direct Sale</span>
                    </Photo3DButton>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      aria-label="Game Title"
                      value={listGame}
                      onChange={(e) => setListGame(e.target.value)}
                      placeholder="Game"
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-3 text-xs text-white focus:outline-none"
                    />
                    <select
                      aria-label="Genre"
                      value={listGenre}
                      onChange={(e) => setListGenre(e.target.value as GameGenre)}
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-2.5 text-xs text-white focus:outline-none"
                    >
                      {(Object.keys(GENRE_LABELS) as GameGenre[]).map((g) => (
                        <option key={g} value={g}>
                          {GENRE_LABELS[g]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <select
                      aria-label="Category"
                      value={listCategory}
                      onChange={(e) => setListCategory(e.target.value as MarketAssetCategory)}
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-2 text-xs text-white focus:outline-none"
                    >
                      <option value="Account">Account</option>
                      <option value="Weapon">Weapon</option>
                      <option value="Skin">Skin</option>
                      <option value="Bundle">Bundle</option>
                    </select>
                    <input
                      type="number"
                      min="1"
                      aria-label="Price USDC"
                      value={listPrice}
                      onChange={(e) => setListPrice(e.target.value)}
                      placeholder="USDC"
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white tabular-nums focus:outline-none"
                    />
                    {listTradeMode === 'Timed Rental' ? (
                      <input
                        type="number"
                        min="4"
                        aria-label="Rental Hours"
                        value={listRentalHours}
                        onChange={(e) => setListRentalHours(e.target.value)}
                        placeholder="Hours"
                        className="h-11 rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white tabular-nums focus:outline-none"
                      />
                    ) : (
                      <div className="flex h-11 items-center justify-center rounded-xl border border-white/8 bg-white/4 font-mono text-[11px] text-slate-400">
                        Instant
                      </div>
                    )}
                  </div>

                  <input
                    type="url"
                    aria-label="External HTTPS Inspect URL"
                    value={listInspectUrl}
                    onChange={(e) => {
                      setListInspectUrl(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="https://tracker.example.com/profile"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />

                  <input
                    type="text"
                    aria-label="Handover Terms"
                    value={listTerms}
                    onChange={(e) => setListTerms(e.target.value)}
                    placeholder="Escrow handover terms"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#050810] px-3 text-xs text-slate-300 focus:outline-none"
                  />

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {formError}
                    </p>
                  )}

                  <Photo3DButton
                    type="submit"
                    disabled={submitting}
                    photoSrc={ASSETS.plasmaCarbine}
                    tone="gold"
                    active
                    className="h-12 w-full rounded-2xl text-sm font-bold text-white"
                  >
                    <ShieldCheck className="h-4 w-4 text-amber-200" aria-hidden="true" />
                    <span>{submitting ? 'Publishing…' : 'Publish Escrow'}</span>
                  </Photo3DButton>
                </form>
              ) : (
                <form onSubmit={handlePublishStorefront} noValidate className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <Photo3DButton
                      photoSrc={ASSETS.stadiumVip}
                      tone="emerald"
                      active={sfOwnerScope === 'club'}
                      onClick={() => setSfOwnerScope('club')}
                      className="h-10 rounded-xl text-xs font-bold text-white"
                    >
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Club Store</span>
                    </Photo3DButton>
                    <Photo3DButton
                      photoSrc={ASSETS.analystDesk}
                      tone="cyan"
                      active={sfOwnerScope === 'personal'}
                      onClick={() => setSfOwnerScope('personal')}
                      className="h-10 rounded-xl text-xs font-bold text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pro Store</span>
                    </Photo3DButton>
                  </div>

                  <input
                    type="text"
                    aria-label="Storefront Title"
                    value={sfTitle}
                    onChange={(e) => {
                      setSfTitle(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="Title · e.g. Aim Pack & Tactical Playbook"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />

                  <div className="grid grid-cols-3 gap-2">
                    <select
                      aria-label="Item Type"
                      value={sfType}
                      onChange={(e) => setSfType(e.target.value as StorefrontItem['type'])}
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-2 text-xs text-white focus:outline-none"
                    >
                      <option value="Digital Guide">Guide</option>
                      <option value="1-on-1 Coaching">Coaching</option>
                      <option value="Controller Setup">Setup</option>
                      <option value="External Affiliate">Affiliate</option>
                    </select>
                    <input
                      type="text"
                      aria-label="Game"
                      value={sfGame}
                      onChange={(e) => setSfGame(e.target.value)}
                      placeholder="Game"
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-2.5 text-xs text-white focus:outline-none"
                    />
                    <input
                      type="number"
                      min="1"
                      aria-label="Price USD"
                      value={sfPriceUsd}
                      onChange={(e) => setSfPriceUsd(e.target.value)}
                      placeholder="$USD"
                      className="h-11 rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white tabular-nums focus:outline-none"
                    />
                  </div>

                  <input
                    type="url"
                    aria-label="External HTTPS URL"
                    value={sfExternalUrl}
                    onChange={(e) => {
                      setSfExternalUrl(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="https://store.example.com/item"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />

                  <input
                    type="text"
                    aria-label="Short note"
                    value={sfDescription}
                    onChange={(e) => setSfDescription(e.target.value)}
                    placeholder="Short highlight note (optional)"
                    className="h-10 w-full rounded-xl border border-white/10 bg-[#050810] px-3 text-xs text-slate-200 focus:outline-none"
                  />

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-rose-400">
                      {formError}
                    </p>
                  )}

                  <Photo3DButton
                    type="submit"
                    disabled={submitting}
                    photoSrc={ASSETS.analystDesk}
                    tone="cyan"
                    active
                    className="h-12 w-full rounded-2xl text-sm font-bold text-white"
                  >
                    <Plus className="h-4 w-4 text-cyan-200" aria-hidden="true" />
                    <span>{submitting ? 'Publishing…' : 'Publish Link'}</span>
                  </Photo3DButton>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
