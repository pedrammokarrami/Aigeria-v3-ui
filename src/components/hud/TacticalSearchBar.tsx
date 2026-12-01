import { useRef, type ChangeEvent } from 'react';
import { Search } from 'lucide-react';
import type { LocalVisionPayload } from '../../types/aigameria';
import {
  ClearIconKeycapButton,
  LiveVoiceKeycapButton,
  VisionScanKeycapButton,
} from './TactileIconButtons';
import { playPsBack, playPsSelect } from '../../utils/psMenuAudio';

interface TacticalSearchBarProps {
  query: string;
  visionImageDataUrl: string | null;
  visionPayload: LocalVisionPayload | null;
  isVisionScanning: boolean;
  visionStatusText: string | null;
  isLiveVoiceAvailable: boolean;
  onQueryChange: (value: string) => void;
  onMediaFileSelected: (file: File) => void;
  onClearVision: () => void;
  onOpenLiveVoice: () => void;
}

export function TacticalSearchBar({
  query,
  visionImageDataUrl,
  visionPayload,
  isVisionScanning,
  visionStatusText,
  isLiveVoiceAvailable,
  onQueryChange,
  onMediaFileSelected,
  onClearVision,
  onOpenLiveVoice,
}: TacticalSearchBarProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    playPsSelect();
    onMediaFileSelected(file);
    e.target.value = '';
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-2.5">
      <div className="flex w-full min-w-0 max-w-full items-center gap-1.5 rounded-2xl border border-white/15 bg-slate-950/75 p-1.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl">
        <input
          ref={fileInputRef}
          type="file"
          data-testid="media-vision-input"
          accept="image/*,video/*"
          className="hidden"
          onChange={handleFileSelect}
        />

        {/* Search Icon + 16px Zero-Zoom Mobile Text Input */}
        <div className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 pl-2.5">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            type="text"
            data-testid="tactical-search-input"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search any game or tactic..."
            autoComplete="off"
            spellCheck={false}
            aria-label="Search any game or tactic"
            className="min-h-[44px] min-w-0 flex-1 bg-transparent text-[16px] leading-normal text-white placeholder:text-slate-400 focus:outline-none select-text"
          />
          {query.length > 0 && (
            <ClearIconKeycapButton
              testId="clear-search-btn"
              ariaLabel="Clear search"
              className="!h-10 !w-10"
              onClick={() => {
                playPsBack();
                onQueryChange('');
              }}
            />
          )}
        </div>

        {/* Upgrade 2 & 6: Optical Media Vision Scan Keycap (Image + Video) */}
        <VisionScanKeycapButton
          testId="image-scan-btn"
          isActive={Boolean(visionImageDataUrl)}
          isScanning={isVisionScanning}
          onClick={() => {
            playPsSelect();
            fileInputRef.current?.click();
          }}
        />

        {/* Upgrade 2: Live Voice Hologram Sphere Keycap */}
        {isLiveVoiceAvailable && (
          <LiveVoiceKeycapButton
            testId="live-voice-btn"
            onClick={() => onOpenLiveVoice()}
          />
        )}
      </div>

      {/* Live Vision Scanning Progress or Attached Game Vision Readout */}
      {(isVisionScanning || visionImageDataUrl) && (
        <div
          data-testid="vision-scan-chip"
          className="hud-glass flex w-full min-w-0 max-w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-2"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {visionImageDataUrl ? (
              <img
                src={visionImageDataUrl}
                alt="Scanned gameplay frame"
                className="h-10 w-14 shrink-0 rounded-lg border border-cyan-400/35 object-cover"
              />
            ) : (
              <div className="hud-skeleton-shimmer h-10 w-14 shrink-0 rounded-lg border border-cyan-400/35" />
            )}

            <div className="min-w-0">
              <p className="font-hud truncate text-[10px] font-bold tracking-[0.16em] text-cyan-300">
                {isVisionScanning
                  ? 'LOCAL VISION SCAN'
                  : visionPayload?.modeUsed === 'lightweight-mobile-ocr'
                    ? 'MOBILE OCR SCAN'
                    : 'FLORENCE-2 + OCR'}
              </p>
              <p className="truncate text-xs font-medium text-slate-100">
                {isVisionScanning
                  ? visionStatusText || 'Analyzing gameplay frame...'
                  : visionPayload?.summary || 'Gameplay frame analyzed'}
              </p>
            </div>
          </div>

          <ClearIconKeycapButton
            testId="clear-vision-btn"
            ariaLabel="Remove scanned gameplay media"
            className="!h-10 !w-10"
            onClick={() => {
              playPsBack();
              onClearVision();
            }}
          />
        </div>
      )}
    </div>
  );
}
