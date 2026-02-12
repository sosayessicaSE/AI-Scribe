/**
 * Primary transcription: transcribe audio in the browser using Whisper-tiny (Transformers.js).
 * Free, runs offline after the first model download (~40MB).
 */

import { pipeline, env } from "@xenova/transformers";

// Force all model loads to go to Hugging Face; avoid same-origin /models/... (Vite returns index.html → "Unexpected token '<'").
env.allowLocalModels = false;
env.remoteHost = "https://huggingface.co/";
env.localModelPath = "https://huggingface.co/";
// Use a no-op cache so we never read from browser cache (cache.match("/models/...") can return index.html from same-origin).
env.useBrowserCache = false;
env.useCustomCache = true;
env.customCache = {
  match: async () => undefined,
  put: async () => {},
};
// Run ONNX in main thread so the worker doesn't use default env (worker would fetch /models/... → index.html).
if (env.backends?.onnx?.wasm) {
  (env.backends.onnx.wasm as { proxy?: boolean }).proxy = false;
}

let transcriberPromise: ReturnType<typeof getTranscriber> | null = null;

async function getTranscriber() {
  const pipe = await pipeline(
    "automatic-speech-recognition",
    "Xenova/whisper-tiny.en",
    { progress_callback: () => {} }
  );
  return pipe;
}

export async function transcribeBlob(blob: Blob): Promise<string> {
  let url: string | null = null;
  try {
    const transcriber = transcriberPromise ?? (transcriberPromise = getTranscriber());
    const pipe = await transcriber;
    url = URL.createObjectURL(blob);
    const out = (await pipe(url, { chunk_length_s: 30, stride_length_s: 5 })) as { text?: string } | undefined;
    const text = out?.text?.trim() ?? "";
    return text || "[No speech detected]";
  } catch (e) {
    console.error("Browser transcription failed:", e);
    throw e;
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}
