import { useState } from 'react';
import { Award, ExternalLink, Trophy, UserPlus, Video, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { GameClub, SavedGuideItem, SponsorDeal, UserProfileState } from '../types/hub';
import { validateExternalHttpsUrl } from '../utils/hubLogic';

export type ClubActionSheetKind = 'register-player' | 'sponsor-offer' | 'publish-setup' | null;

interface ClubWorldActionSheetsProps {
  activeSheet: ClubActionSheetKind;
  onClose: () => void;
  club: GameClub;
  profile: UserProfileState;
  onRegisterPlayerInClub: (
    clubId: string,
    payload: { position: string; highlightUrl: string; availableForTryout: boolean }
  ) => void;
  onCreateSponsorDeal: (payload: {
    clubId: string;
    brandName: string;
    tagline: string;
    dealType: SponsorDeal['dealType'];
    amountUsdc: number;
  }) => void;
  onPublishAnalystSetup: (payload: {
    clubId: string;
    title: string;
    category: SavedGuideItem['category'];
    externalUrl: string;
    priceUsd: number;
    summary: string;
    crossListToStorefront: boolean;
  }) => void;
}

export function ClubWorldActionSheets({
  activeSheet,
  onClose,
  club,
  profile,
  onRegisterPlayerInClub,
  onCreateSponsorDeal,
  onPublishAnalystSetup,
}: ClubWorldActionSheetsProps) {
  const terms = club.theme.terminology;

  // Player registration state
  const [regPosition, setRegPosition] = useState(terms.positions[0] ?? 'Flex');
  const [regHighlightUrl, setRegHighlightUrl] = useState(profile.highlightUrl);
  const [regAvailable, setRegAvailable] = useState(profile.availableForTryout);
  const [regError, setRegError] = useState<string | null>(null);

  // Sponsor deal state
  const [brandName, setBrandName] = useState('');
  const [brandTagline, setBrandTagline] = useState('');
  const [dealType, setDealType] = useState<SponsorDeal['dealType']>('Club Title Banner');
  const [dealAmount, setDealAmount] = useState('1500');
  const [sponsorError, setSponsorError] = useState<string | null>(null);

  // Analyst setup state
  const [setupTitle, setSetupTitle] = useState('');
  const [setupCategory, setSetupCategory] =
    useState<SavedGuideItem['category']>('Controller Setup');
  const [setupUrl, setSetupUrl] = useState('');
  const [setupPrice, setSetupPrice] = useState('12');
  const [setupSummary, setSetupSummary] = useState('');
  const [crossList, setCrossList] = useState(true);
  const [setupError, setSetupError] = useState<string | null>(null);

  const effectivePosition = terms.positions.includes(regPosition)
    ? regPosition
    : terms.positions[0] ?? 'Flex';

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateExternalHttpsUrl(regHighlightUrl);
    if (!check.valid) {
      setRegError(check.reason || 'Provide a valid external HTTPS clip URL.');
      return;
    }
    onRegisterPlayerInClub(club.id, {
      position: effectivePosition,
      highlightUrl: regHighlightUrl.trim(),
      availableForTryout: regAvailable,
    });
    setRegError(null);
    onClose();
  };

  const handleSponsorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (brandName.trim().length < 2) {
      setSponsorError('Enter a sponsor brand name.');
      return;
    }
    const amt = Number(dealAmount);
    if (!Number.isFinite(amt) || amt < 100) {
      setSponsorError('Sponsorship amount must be at least $100 USDC.');
      return;
    }
    onCreateSponsorDeal({
      clubId: club.id,
      brandName: brandName.trim().toUpperCase(),
      tagline: brandTagline.trim() || `Official ${club.gameTitle} Partner`,
      dealType,
      amountUsdc: amt,
    });
    setBrandName('');
    setBrandTagline('');
    setSponsorError(null);
    onClose();
  };

  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (setupTitle.trim().length < 4) {
      setSetupError('Enter a setup or playbook title (min 4 characters).');
      return;
    }
    const check = validateExternalHttpsUrl(setupUrl);
    if (!check.valid) {
      setSetupError(check.reason || 'Provide a valid external HTTPS video or guide URL.');
      return;
    }
    onPublishAnalystSetup({
      clubId: club.id,
      title: setupTitle.trim(),
      category: setupCategory,
      externalUrl: setupUrl.trim(),
      priceUsd: Math.max(0, Number(setupPrice) || 0),
      summary:
        setupSummary.trim() || `Verified external ${club.gameTitle} ${setupCategory.toLowerCase()}.`,
      crossListToStorefront: crossList,
    });
    setSetupTitle('');
    setSetupUrl('');
    setSetupSummary('');
    setSetupError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {activeSheet && (
        <motion.div
          key="club-action-sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-end bg-black/75 backdrop-blur-sm sm:items-stretch"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={
              activeSheet === 'register-player'
                ? 'Register My Player Card'
                : activeSheet === 'sponsor-offer'
                ? 'Send Sponsorship Offer'
                : 'Share External Setup'
            }
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full flex-col overflow-y-auto rounded-t-3xl border-l border-white/14 bg-[#090D18] p-5 shadow-2xl sm:max-h-full sm:max-w-md sm:rounded-none sm:p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                {activeSheet === 'register-player' && (
                  <UserPlus className={`h-5 w-5 ${club.theme.accentTextClass}`} aria-hidden="true" />
                )}
                {activeSheet === 'sponsor-offer' && (
                  <Award className="h-5 w-5 text-amber-300" aria-hidden="true" />
                )}
                {activeSheet === 'publish-setup' && (
                  <Video className="h-5 w-5 text-cyan-300" aria-hidden="true" />
                )}
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    {activeSheet === 'register-player'
                      ? 'Register Player Card'
                      : activeSheet === 'sponsor-offer'
                      ? 'Send Sponsorship Offer'
                      : 'Publish External Setup'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    [{club.tag}] {club.name} · External HTTPS links only
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close action sheet"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/12 bg-white/6 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* SHEET 1: REGISTER PLAYER CARD */}
            {activeSheet === 'register-player' && (
              <form onSubmit={handleRegisterSubmit} noValidate className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="sheet-player-pos" className="block text-xs text-slate-300">
                    Preferred Role / Position
                  </label>
                  <select
                    id="sheet-player-pos"
                    value={effectivePosition}
                    onChange={(e) => setRegPosition(e.target.value)}
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white focus:border-fuchsia-400/60 focus:outline-none"
                  >
                    {terms.positions.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sheet-player-url" className="block text-xs text-slate-300">
                    External Highlight Clip URL (HTTPS)
                  </label>
                  <input
                    id="sheet-player-url"
                    type="url"
                    value={regHighlightUrl}
                    onChange={(e) => {
                      setRegHighlightUrl(e.target.value);
                      setRegError(null);
                    }}
                    placeholder="https://cdn.example.com/my-highlight"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:border-fuchsia-400/60 focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#050810] px-3.5 py-3 text-xs text-slate-200">
                  <span>Open @{profile.handle} to Manager Scouting</span>
                  <input
                    type="checkbox"
                    checked={regAvailable}
                    onChange={(e) => setRegAvailable(e.target.checked)}
                    className="h-4 w-4 accent-fuchsia-500"
                  />
                </label>

                {regError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {regError}
                  </p>
                )}

                <button
                  type="submit"
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold ${club.theme.accentBgClass}`}
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Save &amp; Join Club Locker</span>
                </button>
              </form>
            )}

            {/* SHEET 2: SPONSORSHIP OFFER */}
            {activeSheet === 'sponsor-offer' && (
              <form onSubmit={handleSponsorSubmit} noValidate className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="sheet-spon-brand" className="block text-xs text-slate-300">
                    Brand / Sponsor Name
                  </label>
                  <input
                    id="sheet-spon-brand"
                    type="text"
                    value={brandName}
                    onChange={(e) => {
                      setBrandName(e.target.value);
                      setSponsorError(null);
                    }}
                    placeholder="e.g. SOLARIS TURBO"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sheet-spon-tag" className="block text-xs text-slate-300">
                    Banner Tagline
                  </label>
                  <input
                    id="sheet-spon-tag"
                    type="text"
                    value={brandTagline}
                    onChange={(e) => setBrandTagline(e.target.value)}
                    placeholder="Official Pro Hardware & Tournament Partner"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="sheet-spon-type" className="block text-xs text-slate-300">
                      Deal Type
                    </label>
                    <select
                      id="sheet-spon-type"
                      value={dealType}
                      onChange={(e) => setDealType(e.target.value as SponsorDeal['dealType'])}
                      className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-2.5 text-xs text-white focus:outline-none"
                    >
                      <option value="Club Title Banner">Club Title Banner</option>
                      <option value="Prize Pool Funding">Prize Pool Funding</option>
                      <option value="Matchday Kit Deal">Matchday Kit Deal</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="sheet-spon-amt" className="block text-xs text-slate-300">
                      Funding (USDC)
                    </label>
                    <input
                      id="sheet-spon-amt"
                      type="number"
                      min="100"
                      value={dealAmount}
                      onChange={(e) => {
                        setDealAmount(e.target.value);
                        setSponsorError(null);
                      }}
                      className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-sm text-white tabular-nums focus:outline-none"
                    />
                  </div>
                </div>

                {sponsorError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {sponsorError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-sm font-bold text-slate-950 hover:bg-amber-300"
                >
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  <span>Fund Club &amp; Activate Deal</span>
                </button>
              </form>
            )}

            {/* SHEET 3: PUBLISH EXTERNAL SETUP */}
            {activeSheet === 'publish-setup' && (
              <form onSubmit={handleSetupSubmit} noValidate className="mt-5 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="sheet-setup-title" className="block text-xs text-slate-300">
                    Playbook / Setup Title
                  </label>
                  <input
                    id="sheet-setup-title"
                    type="text"
                    value={setupTitle}
                    onChange={(e) => {
                      setSetupTitle(e.target.value);
                      setSetupError(null);
                    }}
                    placeholder={`e.g. ${club.gameTitle} Pro Controller & VOD Pack`}
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label htmlFor="sheet-setup-cat" className="block text-xs text-slate-300">
                      Type
                    </label>
                    <select
                      id="sheet-setup-cat"
                      value={setupCategory}
                      onChange={(e) =>
                        setSetupCategory(e.target.value as SavedGuideItem['category'])
                      }
                      className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-2.5 text-xs text-white focus:outline-none"
                    >
                      <option value="Controller Setup">Controller Setup</option>
                      <option value="Tactical Playbook">Tactical Playbook</option>
                      <option value="Map Lineup">Map Lineup</option>
                      <option value="Skill Sequence">Skill Sequence</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="sheet-setup-price" className="block text-xs text-slate-300">
                      Price USD (0 = Free)
                    </label>
                    <input
                      id="sheet-setup-price"
                      type="number"
                      min="0"
                      value={setupPrice}
                      onChange={(e) => setSetupPrice(e.target.value)}
                      className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-sm text-white tabular-nums focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sheet-setup-url" className="block text-xs text-slate-300">
                    External HTTPS Video / Guide URL
                  </label>
                  <input
                    id="sheet-setup-url"
                    type="url"
                    value={setupUrl}
                    onChange={(e) => {
                      setSetupUrl(e.target.value);
                      setSetupError(null);
                    }}
                    placeholder="https://cdn.example.com/setup-vod"
                    className="h-11 w-full rounded-xl border border-white/12 bg-[#050810] px-3 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="sheet-setup-sum" className="block text-xs text-slate-300">
                    Short Summary
                  </label>
                  <textarea
                    id="sheet-setup-sum"
                    rows={2}
                    value={setupSummary}
                    onChange={(e) => setSetupSummary(e.target.value)}
                    placeholder="Key timings, loadout tuning, or matchday drill notes..."
                    className="w-full rounded-xl border border-white/12 bg-[#050810] p-3 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#050810] px-3.5 py-2.5 text-xs text-slate-200">
                  <span>Cross-list in Club Storefront</span>
                  <input
                    type="checkbox"
                    checked={crossList}
                    onChange={(e) => setCrossList(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>

                {setupError && (
                  <p role="alert" className="text-xs font-medium text-rose-400">
                    {setupError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-300"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  <span>Publish External Setup</span>
                </button>
              </form>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
