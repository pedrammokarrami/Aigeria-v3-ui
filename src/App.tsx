import { useCallback, useEffect, useMemo, useRef } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { aigameriaService } from './services/aigameriaService';
import { analyzeGameMediaLocally } from './services/localVisionAgent';
import { aigameriaSocketClient } from './services/socketClient';
import { useAigameriaStore } from './store/useAigameriaStore';
import { areModulesUnlocked, deriveSearchFlowPhase } from './utils/intentChoreography';
import {
  initPsMenuAudioUnlock,
  playPsBack,
  playPsNavigate,
  playPsPortalWhoosh,
  playPsSelect,
} from './utils/psMenuAudio';
import {
  LiveVoiceHologramOverlay,
  REPO_REGISTRY_STATUS,
} from './modules/repoRegistry';
import { MobileHeader } from './components/hud/MobileHeader';
import { TacticalSearchBar } from './components/hud/TacticalSearchBar';
import { SquareOptionsGrid } from './components/hud/SquareOptionsGrid';
import { ConceptSkeleton } from './components/hud/ConceptSkeleton';
import { PolymorphicBentoArena } from './components/hud/PolymorphicBentoArena';
import { FullScreenMorphShell } from './components/hud/FullScreenMorphShell';
import { HolographicBackdropStage } from './components/hud/HolographicBackdropStage';
import { FloatingSocialPortal } from './components/hud/FloatingSocialPortal';
import {
  BackOptionsKeycapButton,
  RetryIconKeycapButton,
} from './components/hud/TactileIconButtons';
import type { SearchOptionCard } from './types/aigameria';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const WEIGHTED_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function AigameriaMobileApp() {
  const {
    query,
    visionImageDataUrl,
    visionPayload,
    isVisionScanning,
    visionStatusText,
    typingEnergy,
    activeBackdropLayer,
    options,
    isLoadingOptions,
    optionsError,
    selectedOption,
    executedModules,
    isExecuting,
    executeError,
    expandedModuleId,
    isLiveVoiceOpen,
    isChatDrawerOpen,
    setQuery,
    beginVisionScan,
    updateVisionStatus,
    applyVisionSceneResult,
    failVisionScan,
    clearVisionSession,
    applyResolvedBackdropLayers,
    beginOptionsLoad,
    setOptionsResult,
    failOptionsLoad,
    beginExecuteOption,
    setExecuteResult,
    failExecuteOption,
    changeOption,
    expandModule,
    minimizeModule,
    setLiveVoiceOpen,
    setChatDrawerOpen,
  } = useAigameriaStore();

  const executeAbortRef = useRef<AbortController | null>(null);
  const visionAbortRef = useRef<AbortController | null>(null);
  const lastLoadedQueryRef = useRef<string>('');

  // Unlock PlayStation-inspired Web Audio system synthesizer on first gesture & connect WebSocket
  useEffect(() => {
    const cleanupAudioUnlock = initPsMenuAudioUnlock();
    aigameriaSocketClient.connect();
    const unsubscribe = aigameriaSocketClient.subscribe(() => {
      // Ready for live server-pushed updates
    });
    return () => {
      cleanupAudioUnlock();
      unsubscribe();
      aigameriaSocketClient.disconnect();
    };
  }, []);

  // Strict 2-Step Phase Derivation
  const flowPhase = deriveSearchFlowPhase(query, selectedOption);
  const modulesUnlocked = areModulesUnlocked(flowPhase);

  const handleQueryChange = useCallback(
    (nextValue: string) => {
      if (nextValue !== query) {
        playPsNavigate();
      }
      setQuery(nextValue);
    },
    [query, setQuery],
  );

  // Upgrade 6: 100% Client-Side, Zero-Server-Cost Game Vision Agent (Image + Video)
  const handleMediaFileSelected = useCallback(
    async (file: File) => {
      visionAbortRef.current?.abort();
      executeAbortRef.current?.abort();

      const controller = new AbortController();
      visionAbortRef.current = controller;

      beginVisionScan(
        file.type.startsWith('video/')
          ? 'Extracting sharp gameplay keyframes...'
          : 'Scanning HUD frame...',
      );

      try {
        const localResult = await analyzeGameMediaLocally(
          file,
          (progress) => {
            if (!controller.signal.aborted) {
              updateVisionStatus(progress.message);
            }
          },
          controller.signal,
        );

        if (controller.signal.aborted) return;

        updateVisionStatus('Matching tactical options...');
        const resolved = await aigameriaService.resolveVisionScene(
          localResult.payload,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        lastLoadedQueryRef.current = resolved.query.trim();
        applyVisionSceneResult(localResult.previewDataUrl, localResult.payload, resolved);
        playPsSelect();
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'Unable to analyze selected game media.';
        failVisionScan(message);
      }
    },
    [beginVisionScan, updateVisionStatus, applyVisionSceneResult, failVisionScan],
  );

  // Step 2: Debounced (400ms) parallel GET /api/v1/search/options?q={query} + GET /api/v1/backdrop/resolve?q={query}
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      lastLoadedQueryRef.current = '';
      return;
    }
    if (selectedOption || isVisionScanning) {
      return;
    }
    if (trimmed === lastLoadedQueryRef.current && options.length > 0 && !optionsError) {
      return;
    }

    const controller = new AbortController();
    beginOptionsLoad();

    const debounceTimer = window.setTimeout(async () => {
      const [optionsSettled, backdropSettled] = await Promise.allSettled([
        aigameriaService.fetchSearchOptions(trimmed, controller.signal),
        aigameriaService.resolveBackdrop(trimmed, controller.signal),
      ]);

      if (controller.signal.aborted) return;

      if (backdropSettled.status === 'fulfilled') {
        applyResolvedBackdropLayers(backdropSettled.value.backdropLayers);
      }

      if (optionsSettled.status === 'fulfilled') {
        lastLoadedQueryRef.current = trimmed;
        setOptionsResult(optionsSettled.value.options);
      } else {
        const reason = optionsSettled.reason;
        const message =
          reason instanceof Error ? reason.message : 'Unable to load search options.';
        failOptionsLoad(message);
      }
    }, 400);

    return () => {
      window.clearTimeout(debounceTimer);
      controller.abort();
    };
  }, [
    query,
    selectedOption,
    isVisionScanning,
    options.length,
    optionsError,
    applyResolvedBackdropLayers,
    beginOptionsLoad,
    setOptionsResult,
    failOptionsLoad,
  ]);

  // Step 3: Execute selected square option card via POST /api/v1/search/execute
  const handleSelectOption = useCallback(
    async (option: SearchOptionCard) => {
      playPsSelect();
      executeAbortRef.current?.abort();
      const controller = new AbortController();
      executeAbortRef.current = controller;

      beginExecuteOption(option);

      try {
        const res = await aigameriaService.executeSearchOption(
          {
            optionId: option.id,
            query: query.trim(),
            visionImageDataUrl,
          },
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setExecuteResult(res.modules);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'Unable to execute selected option.';
        failExecuteOption(message);
      }
    },
    [query, visionImageDataUrl, beginExecuteOption, setExecuteResult, failExecuteOption],
  );

  useEffect(() => {
    return () => {
      executeAbortRef.current?.abort();
      visionAbortRef.current?.abort();
    };
  }, []);

  const expandedModule = useMemo(() => {
    if (!expandedModuleId) return null;
    return executedModules.find((m) => m.id === expandedModuleId) ?? null;
  }, [expandedModuleId, executedModules]);

  return (
    <LayoutGroup>
      {/* Rule 1: 3D Holographic Progressive Background Image Engine (fixed inset-0 z-0 + z-[1] vignette) */}
      <HolographicBackdropStage
        targetLayer={activeBackdropLayer}
        typingEnergy={typingEnergy}
      />

      {/* Centered Native Mobile App Frame (Locked 100dvh, max-w-[430px], bg-transparent, z-10) */}
      <div
        dir="ltr"
        className="relative z-10 flex h-[100dvh] w-full max-w-[100vw] justify-center overflow-hidden bg-transparent"
      >
        <div
          data-testid="aigameria-native-shell"
          data-flow-phase={flowPhase}
          className="relative z-10 mx-auto flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-transparent text-slate-100 select-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
        >
          {/* Upgrade 1: Sculpted AG AIGAMERIA brand mark ONLY (top-right completely unobstructed) */}
          <MobileHeader />

          {/* 2. Pinned Native Tactical Search Bar (16px input + Vision Scan Keycap + Live Voice Keycap) */}
          <div className="relative z-20 w-full shrink-0 px-4 pt-3.5 pb-2.5">
            <TacticalSearchBar
              query={query}
              visionImageDataUrl={visionImageDataUrl}
              visionPayload={visionPayload}
              isVisionScanning={isVisionScanning}
              visionStatusText={visionStatusText}
              isLiveVoiceAvailable={REPO_REGISTRY_STATUS['live-avatar']}
              onQueryChange={handleQueryChange}
              onMediaFileSelected={handleMediaFileSelected}
              onClearVision={clearVisionSession}
              onOpenLiveVoice={() => {
                playPsPortalWhoosh();
                setLiveVoiceOpen(true);
              }}
            />
          </div>

          {/* 3. Native Momentum Scrollable Content Area */}
          <main className="native-scroll relative z-10 flex w-full min-w-0 max-w-full flex-1 flex-col gap-3.5 px-4 pt-1 pb-24">
            {/* Step 1: IDLE HOME SCREEN — Nothing else open on screen */}
            {flowPhase === 'IDLE' && !isVisionScanning && (
              <div
                key="step1-idle"
                data-testid="idle-home-canvas"
                aria-hidden="true"
                className="flex flex-1"
              />
            )}

            {/* Step 2: OPTIONS PHASE — Strictly 2-Column Square Suggestion Cards ONLY */}
            {(flowPhase === 'OPTIONS' || (flowPhase === 'IDLE' && isVisionScanning)) && (
              <motion.div
                key="step2-options-container"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: WEIGHTED_EASE }}
                className="w-full min-w-0 max-w-full space-y-3"
              >
                {optionsError ? (
                  <div className="hud-glass flex w-full items-center justify-between gap-2 rounded-2xl border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-100">
                    <span className="min-w-0 truncate">{optionsError}</span>
                    <RetryIconKeycapButton
                      ariaLabel="Retry loading options"
                      onClick={() => {
                        playPsSelect();
                        setQuery(`${query.trim()} `);
                      }}
                    />
                  </div>
                ) : (
                  <SquareOptionsGrid
                    options={options}
                    isLoading={isLoadingOptions}
                    onSelectOption={handleSelectOption}
                  />
                )}
              </motion.div>
            )}

            {/* Step 3: EXECUTED PHASE — Compact Selected-Option Readout + Icon-Only Back Keycap + Repo Modules */}
            {modulesUnlocked && selectedOption && (
              <motion.div
                key={`step3-${selectedOption.id}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: WEIGHTED_EASE }}
                className="flex w-full min-w-0 max-w-full flex-col gap-3.5"
              >
                {/* Selected Option Bar + Icon-Only 3D Back Keycap Button */}
                <div
                  data-testid="selected-option-bar"
                  className="hud-glass flex w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-2xl p-2 pl-2"
                  style={{ borderColor: `${selectedOption.accentColor}40` }}
                >
                  <BackOptionsKeycapButton
                    testId="change-option-btn"
                    onClick={() => {
                      playPsBack();
                      changeOption();
                    }}
                  />

                  <div className="min-w-0 pr-1.5 text-right">
                    <p
                      className="font-hud truncate text-[10px] font-bold tracking-[0.16em]"
                      style={{ color: selectedOption.accentColor }}
                    >
                      {selectedOption.gameBadge}
                    </p>
                    <p className="truncate text-xs font-semibold text-white">
                      {selectedOption.title}
                    </p>
                  </div>
                </div>

                {/* Loading Skeletons while POST /api/v1/search/execute resolves */}
                {isExecuting && (
                  <ConceptSkeleton moduleTypes={selectedOption.moduleTypes} />
                )}

                {/* Execution Error State */}
                {!isExecuting && executeError && (
                  <div className="hud-glass flex w-full items-center justify-between gap-2 rounded-2xl border-rose-400/35 px-3.5 py-2.5 text-xs text-rose-100">
                    <span className="min-w-0 truncate">{executeError}</span>
                    <RetryIconKeycapButton
                      ariaLabel="Retry module execution"
                      onClick={() => handleSelectOption(selectedOption)}
                    />
                  </div>
                )}

                {/* Mounted Real GitHub Repository Modules */}
                {!isExecuting && !executeError && executedModules.length > 0 && (
                  <PolymorphicBentoArena
                    modules={executedModules}
                    expandedModuleId={expandedModuleId}
                    onExpandModule={expandModule}
                  />
                )}
              </motion.div>
            )}
          </main>

          {/* Bespoke 3D Social World Portal Orb & Portal Warp Transition -> GameChatRepoHost */}
          <FloatingSocialPortal
            isVisible={!expandedModule && !isLiveVoiceOpen}
            isOpen={isChatDrawerOpen}
            onOpen={() => setChatDrawerOpen(true)}
            onClose={() => setChatDrawerOpen(false)}
          />
        </div>

        {/* 5. Dedicated Full-Screen Live Voice Hologram Overlay (NEVER in Background!)
            Mounts ONLY when user taps Live Voice, unmounts completely on End Voice. */}
        <AnimatePresence>
          {isLiveVoiceOpen && REPO_REGISTRY_STATUS['live-avatar'] && (
            <LiveVoiceHologramOverlay
              key="live-voice-hologram"
              onEndVoice={() => setLiveVoiceOpen(false)}
              onTranscriptCaptured={(spoken) => {
                setQuery(spoken);
              }}
            />
          )}
        </AnimatePresence>

        {/* 6. Full-Screen Shared-Layout Morph Shell (ANALYSIS, VIDEO_PROJECTOR, GAMEPAD) */}
        <FullScreenMorphShell
          expandedModule={expandedModule}
          onMinimize={minimizeModule}
        />
      </div>
    </LayoutGroup>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AigameriaMobileApp />
    </QueryClientProvider>
  );
}
