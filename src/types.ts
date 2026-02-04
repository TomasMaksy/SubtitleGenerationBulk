export interface Caption {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
}

export interface TranscriptData {
  videoFile: string;
  durationInSeconds: number;
  captions: Caption[];
}

export interface SubtitleStyleProps {
  // Font settings
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number | string;
  letterSpacing?: number;

  // Colors
  inactiveColor?: string;
  activeColor?: string;
  backgroundColor?: string;

  // Animation
  inactiveOpacity?: number;
  activeOpacity?: number;

  // Layout
  position?: "top" | "bottom";
  paddingHorizontal?: number;
  paddingVertical?: number;
  maxWidth?: number;
  lineHeight?: number;

  // Effects
  textShadow?: string;
  backgroundBlur?: number;
  borderRadius?: number;
}

export interface VideoCompositionProps {
  videoSrc: string;
  transcript: TranscriptData;
  subtitleStyle?: SubtitleStyleProps;
}
