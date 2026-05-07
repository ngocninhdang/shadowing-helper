export type TranscriptLine = {
  start: number;
  end: number;
  text: string;
};

export type Lesson = {
  youtubeId: string;
  title: string;
  thumbnailUrl: string;
  addedAt: number;
  lastOpenedAt: number;
};

export type CaptionsResponse =
  | { ok: true; lines: TranscriptLine[] }
  | { ok: false; error: string };

export type Recording = {
  audioUrl: string;
  createdAt: number;
};
