import type { Caption, TranscriptData } from "../types";

/**
 * Load transcript data from a JSON file path
 */
export async function loadTranscript(
  transcriptPath: string
): Promise<TranscriptData> {
  const response = await fetch(transcriptPath);
  return response.json();
}

/**
 * Get the current caption for a given time in milliseconds
 */
export function getCurrentCaption(
  captions: Caption[],
  timeMs: number
): Caption | null {
  return (
    captions.find(
      (caption) => timeMs >= caption.startMs && timeMs <= caption.endMs
    ) ?? null
  );
}

/**
 * Get all captions that are active at a given time
 */
export function getActiveCaptions(
  captions: Caption[],
  timeMs: number,
  windowMs: number = 0
): Caption[] {
  return captions.filter(
    (caption) =>
      timeMs >= caption.startMs - windowMs && timeMs <= caption.endMs + windowMs
  );
}

/**
 * Calculate the total duration of all captions
 */
export function getTotalDuration(captions: Caption[]): number {
  if (captions.length === 0) return 0;
  return Math.max(...captions.map((c) => c.endMs));
}

/**
 * Format milliseconds to SRT timestamp format (HH:MM:SS,mmm)
 */
export function formatSrtTimestamp(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = Math.floor(ms % 1000);

  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")},${milliseconds.toString().padStart(3, "0")}`;
}

/**
 * Format milliseconds to VTT timestamp format (HH:MM:SS.mmm)
 */
export function formatVttTimestamp(ms: number): string {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const milliseconds = Math.floor(ms % 1000);

  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}.${milliseconds.toString().padStart(3, "0")}`;
}

/**
 * Convert captions to SRT format
 */
export function captionsToSrt(captions: Caption[]): string {
  // Group consecutive captions into subtitle entries
  const entries: { startMs: number; endMs: number; text: string }[] = [];
  let currentEntry: { startMs: number; endMs: number; texts: string[] } | null =
    null;

  for (const caption of captions) {
    if (!currentEntry) {
      currentEntry = {
        startMs: caption.startMs,
        endMs: caption.endMs,
        texts: [caption.text],
      };
    } else if (caption.startMs - currentEntry.endMs < 500) {
      // Merge captions within 500ms
      currentEntry.endMs = caption.endMs;
      currentEntry.texts.push(caption.text);

      // Split if text is too long
      const combinedText = currentEntry.texts.join("").trim();
      if (combinedText.length > 60 || currentEntry.texts.length > 10) {
        entries.push({
          startMs: currentEntry.startMs,
          endMs: currentEntry.endMs,
          text: combinedText,
        });
        currentEntry = null;
      }
    } else {
      entries.push({
        startMs: currentEntry.startMs,
        endMs: currentEntry.endMs,
        text: currentEntry.texts.join("").trim(),
      });
      currentEntry = {
        startMs: caption.startMs,
        endMs: caption.endMs,
        texts: [caption.text],
      };
    }
  }

  if (currentEntry) {
    entries.push({
      startMs: currentEntry.startMs,
      endMs: currentEntry.endMs,
      text: currentEntry.texts.join("").trim(),
    });
  }

  return entries
    .map((entry, index) => {
      return `${index + 1}\n${formatSrtTimestamp(entry.startMs)} --> ${formatSrtTimestamp(entry.endMs)}\n${entry.text}\n`;
    })
    .join("\n");
}

/**
 * Convert captions to VTT format
 */
export function captionsToVtt(captions: Caption[]): string {
  // Use similar grouping logic as SRT
  const entries: { startMs: number; endMs: number; text: string }[] = [];
  let currentEntry: { startMs: number; endMs: number; texts: string[] } | null =
    null;

  for (const caption of captions) {
    if (!currentEntry) {
      currentEntry = {
        startMs: caption.startMs,
        endMs: caption.endMs,
        texts: [caption.text],
      };
    } else if (caption.startMs - currentEntry.endMs < 500) {
      currentEntry.endMs = caption.endMs;
      currentEntry.texts.push(caption.text);

      const combinedText = currentEntry.texts.join("").trim();
      if (combinedText.length > 60 || currentEntry.texts.length > 10) {
        entries.push({
          startMs: currentEntry.startMs,
          endMs: currentEntry.endMs,
          text: combinedText,
        });
        currentEntry = null;
      }
    } else {
      entries.push({
        startMs: currentEntry.startMs,
        endMs: currentEntry.endMs,
        text: currentEntry.texts.join("").trim(),
      });
      currentEntry = {
        startMs: caption.startMs,
        endMs: caption.endMs,
        texts: [caption.text],
      };
    }
  }

  if (currentEntry) {
    entries.push({
      startMs: currentEntry.startMs,
      endMs: currentEntry.endMs,
      text: currentEntry.texts.join("").trim(),
    });
  }

  const vttContent = entries
    .map((entry) => {
      return `${formatVttTimestamp(entry.startMs)} --> ${formatVttTimestamp(entry.endMs)}\n${entry.text}`;
    })
    .join("\n\n");

  return `WEBVTT\n\n${vttContent}`;
}
