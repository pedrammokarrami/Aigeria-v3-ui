import { create } from 'zustand';
import type {
  BackdropLayer,
  ExecutedModuleDescriptor,
  LocalVisionPayload,
  SearchOptionCard,
  VisionResolveSceneResponse,
} from '../types/aigameria';
import {
  computeTypingEnergy,
  getDefaultBackdropLayer,
  selectProgressiveBackdropLayer,
} from '../utils/backdropProgression';

const DEFAULT_LAYER = getDefaultBackdropLayer(import.meta.env.VITE_DEFAULT_BACKDROP_URL);

interface AigameriaAppState {
  query: string;
  visionImageDataUrl: string | null;
  visionPayload: LocalVisionPayload | null;
  isVisionScanning: boolean;
  visionStatusText: string | null;
  typingEnergy: number;

  // Progressive 3D Holographic Backdrop Stack
  activeBackdropLayer: BackdropLayer;
  backdropLayers: BackdropLayer[];

  // Step 2: Square Disambiguation Option Cards
  options: SearchOptionCard[];
  isLoadingOptions: boolean;
  optionsError: string | null;

  // Step 3: Executed Option & Mounted Real Repo Modules
  selectedOption: SearchOptionCard | null;
  executedModules: ExecutedModuleDescriptor[];
  isExecuting: boolean;
  executeError: string | null;

  // Overlays & Modals
  expandedModuleId: string | null;
  isLiveVoiceOpen: boolean;
  isChatDrawerOpen: boolean;

  setQuery: (query: string) => void;
  setVisionImageDataUrl: (dataUrl: string | null) => void;
  beginVisionScan: (statusText: string) => void;
  updateVisionStatus: (statusText: string) => void;
  applyVisionSceneResult: (
    previewDataUrl: string,
    payload: LocalVisionPayload,
    resolved: VisionResolveSceneResponse,
  ) => void;
  failVisionScan: (errorMessage: string) => void;
  clearVisionSession: () => void;
  applyResolvedBackdropLayers: (layers: BackdropLayer[]) => void;

  beginOptionsLoad: () => void;
  setOptionsResult: (options: SearchOptionCard[]) => void;
  failOptionsLoad: (error: string) => void;

  beginExecuteOption: (option: SearchOptionCard) => void;
  setExecuteResult: (modules: ExecutedModuleDescriptor[]) => void;
  failExecuteOption: (error: string) => void;

  changeOption: () => void;
  resetToHome: () => void;
  expandModule: (moduleId: string) => void;
  minimizeModule: () => void;
  setLiveVoiceOpen: (open: boolean) => void;
  setChatDrawerOpen: (open: boolean) => void;
}

export const useAigameriaStore = create<AigameriaAppState>((set) => ({
  query: '',
  visionImageDataUrl: null,
  visionPayload: null,
  isVisionScanning: false,
  visionStatusText: null,
  typingEnergy: 0,

  activeBackdropLayer: DEFAULT_LAYER,
  backdropLayers: [DEFAULT_LAYER],

  options: [],
  isLoadingOptions: false,
  optionsError: null,

  selectedOption: null,
  executedModules: [],
  isExecuting: false,
  executeError: null,

  expandedModuleId: null,
  isLiveVoiceOpen: false,
  isChatDrawerOpen: false,

  setQuery: (query) =>
    set((state) => {
      const trimmed = query.trim();
      const typingEnergy = computeTypingEnergy(query);

      if (!trimmed) {
        return {
          query,
          typingEnergy: 0,
          activeBackdropLayer: DEFAULT_LAYER,
          backdropLayers: [DEFAULT_LAYER],
          options: [],
          isLoadingOptions: false,
          optionsError: null,
          selectedOption: null,
          executedModules: [],
          isExecuting: false,
          executeError: null,
          expandedModuleId: null,
        };
      }

      // Typing a new query unlocks Step 2 square options and locks Step 3 modules until tapped
      if (state.selectedOption) {
        return {
          query,
          typingEnergy,
          selectedOption: null,
          executedModules: [],
          isExecuting: false,
          executeError: null,
          expandedModuleId: null,
        };
      }
      return { query, typingEnergy };
    }),

  setVisionImageDataUrl: (visionImageDataUrl) =>
    set((state) => ({
      visionImageDataUrl,
      visionPayload: visionImageDataUrl ? state.visionPayload : null,
      visionStatusText: visionImageDataUrl ? state.visionStatusText : null,
    })),

  beginVisionScan: (statusText) =>
    set({
      isVisionScanning: true,
      visionStatusText: statusText,
      isLoadingOptions: true,
      optionsError: null,
      selectedOption: null,
      executedModules: [],
      isExecuting: false,
      executeError: null,
      expandedModuleId: null,
    }),

  updateVisionStatus: (visionStatusText) => set({ visionStatusText }),

  applyVisionSceneResult: (previewDataUrl, payload, resolved) =>
    set((state) => {
      const nextLayer = selectProgressiveBackdropLayer(
        resolved.backdropLayers,
        state.activeBackdropLayer.id,
      );
      return {
        query: resolved.query,
        typingEnergy: computeTypingEnergy(resolved.query),
        visionImageDataUrl: previewDataUrl || null,
        visionPayload: payload,
        isVisionScanning: false,
        visionStatusText: null,
        backdropLayers: resolved.backdropLayers,
        activeBackdropLayer: nextLayer ?? state.activeBackdropLayer,
        options: resolved.options,
        isLoadingOptions: false,
        optionsError: null,
        selectedOption: null,
        executedModules: [],
        isExecuting: false,
        executeError: null,
        expandedModuleId: null,
      };
    }),

  failVisionScan: (errorMessage) =>
    set({
      isVisionScanning: false,
      visionStatusText: null,
      isLoadingOptions: false,
      optionsError: errorMessage,
    }),

  clearVisionSession: () =>
    set({
      visionImageDataUrl: null,
      visionPayload: null,
      isVisionScanning: false,
      visionStatusText: null,
    }),

  applyResolvedBackdropLayers: (layers) =>
    set((state) => {
      if (!state.query.trim()) {
        return {
          activeBackdropLayer: DEFAULT_LAYER,
          backdropLayers: [DEFAULT_LAYER],
        };
      }
      const next = selectProgressiveBackdropLayer(layers, state.activeBackdropLayer.id);
      return {
        backdropLayers: layers,
        activeBackdropLayer: next ?? state.activeBackdropLayer,
      };
    }),

  beginOptionsLoad: () =>
    set({
      isLoadingOptions: true,
      optionsError: null,
    }),

  setOptionsResult: (options) =>
    set({
      options,
      isLoadingOptions: false,
      optionsError: null,
    }),

  failOptionsLoad: (optionsError) =>
    set({
      options: [],
      isLoadingOptions: false,
      optionsError,
    }),

  beginExecuteOption: (selectedOption) =>
    set({
      selectedOption,
      executedModules: [],
      isExecuting: true,
      executeError: null,
      expandedModuleId: null,
    }),

  setExecuteResult: (executedModules) =>
    set({
      executedModules,
      isExecuting: false,
      executeError: null,
    }),

  failExecuteOption: (executeError) =>
    set({
      executedModules: [],
      isExecuting: false,
      executeError,
    }),

  changeOption: () =>
    set({
      selectedOption: null,
      executedModules: [],
      isExecuting: false,
      executeError: null,
      expandedModuleId: null,
    }),

  resetToHome: () =>
    set({
      query: '',
      visionImageDataUrl: null,
      visionPayload: null,
      isVisionScanning: false,
      visionStatusText: null,
      typingEnergy: 0,
      activeBackdropLayer: DEFAULT_LAYER,
      backdropLayers: [DEFAULT_LAYER],
      options: [],
      isLoadingOptions: false,
      optionsError: null,
      selectedOption: null,
      executedModules: [],
      isExecuting: false,
      executeError: null,
      expandedModuleId: null,
    }),

  expandModule: (expandedModuleId) => set({ expandedModuleId }),

  minimizeModule: () => set({ expandedModuleId: null }),

  setLiveVoiceOpen: (isLiveVoiceOpen) => set({ isLiveVoiceOpen }),

  setChatDrawerOpen: (isChatDrawerOpen) => set({ isChatDrawerOpen }),
}));
