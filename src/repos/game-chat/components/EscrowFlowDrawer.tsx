import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Copy, ShieldCheck, Wallet, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ASSETS } from '../data/worldData';
import type { EscrowContract } from '../types/hub';
import { getEscrowStepIndex, getPortraitForHandle, type EscrowAction } from '../utils/hubLogic';
import { Photo3DButton } from './Photo3DButton';

interface EscrowFlowDrawerProps {
  contract: EscrowContract | null;
  onClose: () => void;
  onEscrowAction: (contractId: string, action: EscrowAction) => void;
  onOpenWallet: () => void;
}

const STEPS = [
  { step: 1, label: 'USDC Locked', detail: 'Funds secured in escrow vault' },
  { step: 2, label: 'Handover / Rental', detail: 'Token issued & active verification' },
  { step: 3, label: 'Inspection', detail: 'Buyer check or dispute protection' },
  { step: 4, label: 'Settled', detail: 'Funds released + 45 REP bonus' },
];

export function EscrowFlowDrawer({
  contract,
  onClose,
  onEscrowAction,
  onOpenWallet,
}: EscrowFlowDrawerProps) {
  useEffect(() => {
    if (!contract) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [contract, onClose]);

  const currentStep = contract ? getEscrowStepIndex(contract.status) : 1;

  return (
    <AnimatePresence>
      {contract && (
        <motion.div
          key="escrow-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="escrow-drawer-title"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-white/12 bg-[#0B0F18] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/10 p-5">
              <div className="flex items-start gap-3">
                <img
                  src={getPortraitForHandle(contract.counterpartyHandle)}
                  alt={contract.counterpartyHandle}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-2xl border border-cyan-400/40 object-cover"
                />
                <div className="space-y-0.5">
                  <p className="font-mono text-[11px] font-semibold text-cyan-300">
                    Smart Escrow · {contract.id}
                  </p>
                  <h2
                    id="escrow-drawer-title"
                    className="font-display text-lg font-bold text-white"
                  >
                    {contract.title}
                  </h2>
                  <p className="font-mono text-[11px] text-slate-400">
                    {contract.game} · @{contract.counterpartyHandle}
                  </p>
                </div>
              </div>
              <Photo3DButton
                photoSrc={ASSETS.tacticalBunker}
                tone="neutral"
                scrim="deep"
                onClick={onClose}
                aria-label="Close Smart Escrow Drawer"
                className="h-10 w-10 shrink-0 rounded-xl text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </Photo3DButton>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Amount & Token Summary */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-[#111726] p-4 font-mono tabular-nums">
                <div>
                  <p className="font-sans text-[11px] text-slate-400">Locked Value</p>
                  <p className="mt-1 text-xl font-bold text-amber-300">
                    {contract.amountUsdc} USDC
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-slate-400">Handover Token</p>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-bold text-cyan-300">
                    <span>{contract.handoverToken}</span>
                    <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  </div>
                </div>
              </div>

              {/* 4-Stage Interactive Stepper */}
              <ol className="space-y-2.5">
                {STEPS.map((s) => {
                  const completed = currentStep > s.step || contract.status === 'settled';
                  const active = currentStep === s.step && contract.status !== 'settled';
                  const isDisputeStep = s.step === 3 && contract.status === 'disputed';
                  return (
                    <li
                      key={s.step}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-colors ${
                        isDisputeStep
                          ? 'border-amber-400/45 bg-amber-400/10'
                          : completed
                          ? 'border-emerald-400/35 bg-emerald-400/8'
                          : active
                          ? 'border-cyan-400/45 bg-cyan-400/10'
                          : 'border-white/8 bg-[#0E1320]'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          isDisputeStep
                            ? 'bg-amber-400 text-slate-950'
                            : completed
                            ? 'bg-emerald-400 text-slate-950'
                            : active
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {s.step}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-white">{s.label}</p>
                        <p className="text-xs text-slate-400">{s.detail}</p>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-slate-200 shrink-0">
                        {isDisputeStep
                          ? 'Dispute'
                          : completed
                          ? 'Done'
                          : active
                          ? 'Active'
                          : 'Next'}
                      </span>
                    </li>
                  );
                })}
              </ol>

              {/* Timed Rental Progress */}
              {contract.tradeMode === 'Timed Rental' && (
                <div className="space-y-2 rounded-2xl border border-violet-400/30 bg-violet-400/8 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-violet-200">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {contract.rentalDurationHours || 48}h Rental Timer
                    </span>
                    <span className="font-mono text-violet-200 tabular-nums">
                      {contract.rentalElapsedPct ?? 0}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-violet-400 transition-all duration-300"
                      style={{ width: `${contract.rentalElapsedPct ?? 0}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Handover Terms */}
              <div className="rounded-2xl border border-white/8 bg-[#111726] p-3.5 text-xs text-slate-300">
                <p className="font-mono text-[11px] font-semibold text-slate-400">Handover Terms</p>
                <p className="mt-1 leading-relaxed text-slate-200">{contract.handoverTerms}</p>
              </div>
            </div>

            {/* Footer Photo-3D Step Actions */}
            <div className="space-y-2.5 border-t border-white/10 bg-[#090C13] p-5">
              {contract.status === 'locked' && (
                <div className="flex flex-wrap gap-2.5">
                  <Photo3DButton
                    photoSrc={ASSETS.plasmaCarbine}
                    tone="cyan"
                    active
                    onClick={() => onEscrowAction(contract.id, 'release_handover')}
                    className="h-12 flex-1 rounded-2xl px-4 text-xs font-bold text-white"
                  >
                    <ShieldCheck className="h-4 w-4 text-cyan-200" aria-hidden="true" />
                    <span>
                      {contract.tradeMode === 'Timed Rental'
                        ? 'Step 2 · Start Rental'
                        : 'Step 2 · Release Token'}
                    </span>
                  </Photo3DButton>
                  <Photo3DButton
                    photoSrc={ASSETS.fightingRing}
                    tone="gold"
                    scrim="deep"
                    onClick={() => onEscrowAction(contract.id, 'raise_dispute')}
                    className="h-12 rounded-2xl px-3.5 text-xs font-bold text-amber-200"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Dispute</span>
                  </Photo3DButton>
                </div>
              )}

              {contract.status === 'handover_ready' && (
                <div className="flex flex-wrap gap-2.5">
                  <Photo3DButton
                    photoSrc={ASSETS.stadiumVip}
                    tone="emerald"
                    active
                    onClick={() => onEscrowAction(contract.id, 'confirm_settle')}
                    className="h-12 flex-1 rounded-2xl px-4 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-200" aria-hidden="true" />
                    <span>Confirm &amp; Settle (+45 REP)</span>
                  </Photo3DButton>
                  <Photo3DButton
                    photoSrc={ASSETS.fightingRing}
                    tone="gold"
                    scrim="deep"
                    onClick={() => onEscrowAction(contract.id, 'raise_dispute')}
                    className="h-12 rounded-2xl px-3.5 text-xs font-bold text-amber-200"
                  >
                    <span>Dispute</span>
                  </Photo3DButton>
                </div>
              )}

              {contract.status === 'rental_active' && (
                <div className="flex flex-wrap gap-2.5">
                  <Photo3DButton
                    photoSrc={ASSETS.stadiumVip}
                    tone="emerald"
                    active
                    onClick={() => onEscrowAction(contract.id, 'complete_rental')}
                    className="h-12 flex-1 rounded-2xl px-4 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-200" aria-hidden="true" />
                    <span>Complete Rental (+45 REP)</span>
                  </Photo3DButton>
                  <Photo3DButton
                    photoSrc={ASSETS.fightingRing}
                    tone="gold"
                    scrim="deep"
                    onClick={() => onEscrowAction(contract.id, 'raise_dispute')}
                    className="h-12 rounded-2xl px-3.5 text-xs font-bold text-amber-200"
                  >
                    <span>Dispute</span>
                  </Photo3DButton>
                </div>
              )}

              {contract.status === 'disputed' && (
                <Photo3DButton
                  photoSrc={ASSETS.vanguardBundle}
                  tone="gold"
                  active
                  onClick={() => onEscrowAction(contract.id, 'resolve_refund')}
                  className="h-12 w-full rounded-2xl px-4 text-xs font-bold text-white"
                >
                  <span>Resolve &amp; Refund {contract.amountUsdc} USDC</span>
                </Photo3DButton>
              )}

              {contract.status === 'settled' && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-emerald-400/10 px-4 py-3 text-xs text-emerald-200">
                  <span className="font-bold">Escrow Settled</span>
                  <Photo3DButton
                    photoSrc={ASSETS.stadiumVip}
                    tone="emerald"
                    active
                    onClick={() => {
                      onClose();
                      onOpenWallet();
                    }}
                    className="h-10 rounded-xl px-3.5 text-xs font-bold text-white"
                  >
                    <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vault</span>
                  </Photo3DButton>
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
