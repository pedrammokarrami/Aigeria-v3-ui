import {
  AutoProcessor,
  AutoTokenizer,
  Florence2ForConditionalGeneration,
  RawImage,
  env,
} from '@huggingface/transformers';
import type { VisionDetectionBox } from '../types/aigameria';

interface WorkerAnalyzeRequest {
  id: string;
  type: 'analyze-frame';
  imageDataUrl: string;
}

interface WorkerAnalyzeResponse {
  id: string;
  ok: boolean;
  caption?: string;
  objects?: VisionDetectionBox[];
  backend?: 'webgpu' | 'wasm';
  error?: string;
}

interface Florence2LoadedBundle {
  model: Florence2ForConditionalGeneration;
  processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>>;
  tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
  backend: 'webgpu' | 'wasm';
}

const MODEL_ID = 'onnx-community/Florence-2-base-ft';
let bundlePromise: Promise<Florence2LoadedBundle> | null = null;

async function detectWebGpuSupport(): Promise<boolean> {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter?: () => Promise<unknown | null> } }).gpu;
    if (!gpu?.requestAdapter) return false;
    const adapter = await gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

async function loadFlorence2Bundle(): Promise<Florence2LoadedBundle> {
  if (bundlePromise) return bundlePromise;

  bundlePromise = (async () => {
    env.allowLocalModels = false;
    const useWebGpu = await detectWebGpuSupport();
    const device: 'webgpu' | 'wasm' = useWebGpu ? 'webgpu' : 'wasm';

    const [model, processor, tokenizer] = await Promise.all([
      Florence2ForConditionalGeneration.from_pretrained(MODEL_ID, {
        device,
        dtype: device === 'webgpu' ? 'fp16' : 'q4',
      }) as Promise<Florence2ForConditionalGeneration>,
      AutoProcessor.from_pretrained(MODEL_ID),
      AutoTokenizer.from_pretrained(MODEL_ID),
    ]);

    return { model, processor, tokenizer, backend: device };
  })().catch((err) => {
    bundlePromise = null;
    throw err;
  });

  return bundlePromise;
}

async function runTask(
  bundle: Florence2LoadedBundle,
  image: RawImage,
  task: '<MORE_DETAILED_CAPTION>' | '<OD>',
): Promise<Record<string, unknown>> {
  const proc = bundle.processor as unknown as {
    construct_prompts: (text: string | string[]) => string[];
    post_process_generation: (
      text: string,
      task: string,
      imageSize: [number, number],
    ) => Record<string, unknown>;
    (img: RawImage): Promise<Record<string, unknown>>;
  };
  const tok = bundle.tokenizer as unknown as {
    (prompts: string[]): Record<string, unknown>;
    batch_decode: (ids: unknown, opts: { skip_special_tokens: boolean }) => string[];
  };
  const model = bundle.model as unknown as {
    generate: (inputs: Record<string, unknown>) => Promise<unknown>;
  };

  const prompts = proc.construct_prompts(task);
  const textInputs = tok(prompts);
  const visionInputs = await proc(image);

  const generatedIds = await model.generate({
    ...textInputs,
    ...visionInputs,
    max_new_tokens: 160,
  });

  const decoded = tok.batch_decode(generatedIds, { skip_special_tokens: false })[0] ?? '';
  return proc.post_process_generation(decoded, task, image.size);
}

self.addEventListener('message', async (event: MessageEvent<WorkerAnalyzeRequest>) => {
  const payload = event.data;
  if (!payload || payload.type !== 'analyze-frame') return;

  try {
    const bundle = await loadFlorence2Bundle();
    const rawImage = await RawImage.fromURL(payload.imageDataUrl);

    const captionOut = await runTask(bundle, rawImage, '<MORE_DETAILED_CAPTION>');
    const odOut = await runTask(bundle, rawImage, '<OD>');

    const captionRaw = captionOut['<MORE_DETAILED_CAPTION>'];
    const caption = typeof captionRaw === 'string' ? captionRaw.trim() : '';

    const odRaw = odOut['<OD>'] as
      | { bboxes?: [number, number, number, number][]; labels?: string[] }
      | undefined;

    const objects: VisionDetectionBox[] = [];
    if (odRaw?.bboxes && odRaw?.labels) {
      for (let i = 0; i < Math.min(odRaw.bboxes.length, odRaw.labels.length); i++) {
        const label = String(odRaw.labels[i] ?? '').trim();
        const bbox = odRaw.bboxes[i];
        if (label && Array.isArray(bbox) && bbox.length === 4) {
          objects.push({ label, bbox });
        }
      }
    }

    const response: WorkerAnalyzeResponse = {
      id: payload.id,
      ok: true,
      caption,
      objects,
      backend: bundle.backend,
    };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerAnalyzeResponse = {
      id: payload.id,
      ok: false,
      error: err instanceof Error ? err.message : 'Florence-2 worker execution failed',
    };
    self.postMessage(response);
  }
});
