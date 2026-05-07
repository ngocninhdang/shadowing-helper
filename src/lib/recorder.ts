"use client";

export type RecorderHandle = {
  stop: () => Promise<{ blob: Blob; url: string; durationMs: number } | null>;
  stream: MediaStream;
};

export async function startRecording(): Promise<RecorderHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeType = pickMimeType();
  const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
  const chunks: Blob[] = [];
  const startedAt = performance.now();

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.start();

  return {
    stream,
    stop: () =>
      new Promise((resolve) => {
        if (recorder.state === "inactive") {
          stream.getTracks().forEach((t) => t.stop());
          resolve(null);
          return;
        }
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (chunks.length === 0) return resolve(null);
          const blob = new Blob(chunks, { type: chunks[0].type || "audio/webm" });
          const url = URL.createObjectURL(blob);
          resolve({ blob, url, durationMs: performance.now() - startedAt });
        };
        recorder.stop();
      }),
  };
}

function pickMimeType(): string | null {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(c)) return c;
  }
  return null;
}
