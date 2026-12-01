import type {
  BackdropResolveResponse,
  ExecuteOptionRequest,
  ExecuteOptionResponse,
  LocalVisionPayload,
  SearchOptionsResponse,
  VisionResolveSceneResponse,
} from '../types/aigameria';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function buildApiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

async function fetchTypedJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(buildApiUrl(path), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let errorMessage = `Request failed (${response.status})`;
    try {
      const parsed = (await response.json()) as { error?: string };
      if (parsed?.error) errorMessage = parsed.error;
    } catch {
      // Keep HTTP status error
    }
    throw new Error(errorMessage);
  }

  return (await response.json()) as T;
}

export const aigameriaService = {
  getBaseUrl(): string {
    return API_BASE;
  },

  fetchSearchOptions(query: string, signal?: AbortSignal): Promise<SearchOptionsResponse> {
    const encoded = encodeURIComponent(query.trim());
    return fetchTypedJson<SearchOptionsResponse>(`/api/v1/search/options?q=${encoded}`, {
      method: 'GET',
      signal,
    });
  },

  resolveBackdrop(query: string, signal?: AbortSignal): Promise<BackdropResolveResponse> {
    const encoded = encodeURIComponent(query.trim());
    return fetchTypedJson<BackdropResolveResponse>(`/api/v1/backdrop/resolve?q=${encoded}`, {
      method: 'GET',
      signal,
    });
  },

  resolveVisionScene(
    payload: LocalVisionPayload,
    signal?: AbortSignal,
  ): Promise<VisionResolveSceneResponse> {
    return fetchTypedJson<VisionResolveSceneResponse>('/api/v1/vision/resolve-scene', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
    });
  },

  executeSearchOption(
    payload: ExecuteOptionRequest,
    signal?: AbortSignal,
  ): Promise<ExecuteOptionResponse> {
    return fetchTypedJson<ExecuteOptionResponse>('/api/v1/search/execute', {
      method: 'POST',
      body: JSON.stringify(payload),
      signal,
    });
  },
};
