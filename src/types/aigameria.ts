import type { StageCommand } from '../repos/game-analyz/engine/types';

export type ModuleType = 'ANALYSIS' | 'VIDEO_PROJECTOR' | 'GAMEPAD';

export type RepoKey =
  | 'live-avatar'
  | 'game-analyz'
  | 'projector'
  | 'petros-gamepad'
  | 'game-chat';

export type OptionIconKey =
  | 'crosshair'
  | 'map'
  | 'video'
  | 'gamepad'
  | 'swords'
  | 'shield'
  | 'cpu'
  | 'trophy';

export type SearchFlowPhase = 'IDLE' | 'OPTIONS' | 'EXECUTED';

export interface BackdropLayer {
  id: string;
  imageUrl: string;
  accentHex: string;
  relevanceScore: number;
  environmentTag: string;
}

export interface BackdropResolveResponse {
  query: string;
  backdropLayers: BackdropLayer[];
  timestampIso: string;
}

export interface SearchOptionCard {
  id: string;
  title: string;
  subtitle: string;
  gameBadge: string;
  category: string;
  iconKey: OptionIconKey;
  accentColor: string;
  previewImageUrl?: string | null;
  moduleTypes: ModuleType[];
}

export interface SearchOptionsResponse {
  query: string;
  options: SearchOptionCard[];
  timestampIso: string;
}

export interface AnalysisModulePayload {
  commandData: StageCommand;
  telemetryCode: string;
}

export interface VideoProjectorModulePayload {
  title?: string;
  videoUrl?: string | null;
  demoId?: 'wave-optics' | 'neural-attention' | 'orbital-mechanics';
  telemetryCode: string;
}

export interface GamepadModulePayload {
  initialDevice?: 'ps5' | 'xbox' | 'pc' | 'ipad';
  initialMode?: 'demo' | 'practice';
  autoPlay?: boolean;
  telemetryCode: string;
}

export type ModulePayloadByType = {
  ANALYSIS: AnalysisModulePayload;
  VIDEO_PROJECTOR: VideoProjectorModulePayload;
  GAMEPAD: GamepadModulePayload;
};

export interface ExecutedModuleDescriptor<T extends ModuleType = ModuleType> {
  id: string;
  type: T;
  kicker: string;
  title: string;
  subtitle: string;
  accentColor: string;
  payload: ModulePayloadByType[T];
}

export interface ExecuteOptionRequest {
  optionId: string;
  query: string;
  visionImageDataUrl?: string | null;
}

export interface ExecuteOptionResponse {
  requestId: string;
  option: SearchOptionCard;
  modules: ExecutedModuleDescriptor[];
  timestampIso: string;
}

export interface VisionDetectionBox {
  label: string;
  confidence?: number;
  bbox: [number, number, number, number];
}

export interface VisionTimelineEvent {
  frameIndex: number;
  timestampSec: number;
  sharpnessScore: number;
  caption: string;
  ocrTexts: string[];
  detectedObjects: VisionDetectionBox[];
}

export interface LocalVisionPayload {
  mediaType: 'image' | 'video';
  modeUsed: 'florence2+ocr' | 'lightweight-mobile-ocr';
  summary: string;
  timelineEvents: VisionTimelineEvent[];
  detectedObjects: VisionDetectionBox[];
  extractedHudText: string[];
  capturedAt: string;
}

export interface VisionResolveSceneResponse {
  query: string;
  summary: string;
  backdropLayers: BackdropLayer[];
  options: SearchOptionCard[];
  timestampIso: string;
}

export interface SocketStageEvent {
  type: 'options_update' | 'module_update' | 'voice_status' | 'stage_ping';
  payload: unknown;
  timestampIso: string;
}
