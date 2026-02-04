import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import type { Caption, SubtitleStyleProps } from "../types";

interface AnimatedSubtitleProps extends SubtitleStyleProps {
  captions: Caption[];
}

const defaultStyle: Required<SubtitleStyleProps> = {
  fontFamily: "Inter, system-ui, sans-serif",
  fontSize: 82,
  fontWeight: 700,
  letterSpacing: -0.5,
  inactiveColor: "#ffffff",
  activeColor: "#ffffff",
  backgroundColor: "transparent",
  inactiveOpacity: 0.8,
  activeOpacity: 1,
  position: "bottom",
  paddingHorizontal: 24,
  paddingVertical: 12,
  maxWidth: 1000,
  lineHeight: 1.3,
  textShadow: "0 0 10px rgba(0, 0, 0, 0.1), 0 0 12px rgba(0, 0, 0, 0.2)",
  backgroundBlur: 0,
  borderRadius: 0,
};

const MAX_WORDS_PER_PAGE = 3;
const MAX_CHARS_PER_PAGE = 28; // Ensures text fits within safe width at current font size

// Group captions into pages - respects both word count AND character limits
function groupCaptionsIntoPages(
  captions: Caption[],
  maxWordsPerPage: number = MAX_WORDS_PER_PAGE,
  maxCharsPerPage: number = MAX_CHARS_PER_PAGE
): { captions: Caption[]; startMs: number; endMs: number }[] {
  const pages: { captions: Caption[]; startMs: number; endMs: number }[] = [];
  let currentPage: Caption[] = [];
  let currentCharCount = 0;

  for (const caption of captions) {
    const wordText = caption.text.trim();
    const wordLength = wordText.length;

    // Start new page if adding this word would exceed max words OR max characters
    const wouldExceedWords = currentPage.length >= maxWordsPerPage;
    const wouldExceedChars = currentCharCount + wordLength > maxCharsPerPage && currentPage.length > 0;

    if (wouldExceedWords || wouldExceedChars) {
      pages.push({
        captions: currentPage,
        startMs: currentPage[0].startMs,
        endMs: currentPage[currentPage.length - 1].endMs,
      });
      currentPage = [];
      currentCharCount = 0;
    }

    currentPage.push(caption);
    currentCharCount += wordLength + 1; // +1 for space

    // Also start new page after sentence-ending punctuation
    const endsWithPunctuation = /[.!?]$/.test(wordText);
    if (endsWithPunctuation && currentPage.length > 0) {
      pages.push({
        captions: currentPage,
        startMs: currentPage[0].startMs,
        endMs: currentPage[currentPage.length - 1].endMs,
      });
      currentPage = [];
      currentCharCount = 0;
    }
  }

  // Add remaining captions
  if (currentPage.length > 0) {
    pages.push({
      captions: currentPage,
      startMs: currentPage[0].startMs,
      endMs: currentPage[currentPage.length - 1].endMs,
    });
  }

  return pages;
}

export const AnimatedSubtitle: React.FC<AnimatedSubtitleProps> = ({
  captions,
  ...styleProps
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeMs = (frame / fps) * 1000;

  // Merge default styles with provided styles
  const style: Required<SubtitleStyleProps> = {
    ...defaultStyle,
    ...Object.fromEntries(
      Object.entries(styleProps).filter(([, v]) => v !== undefined)
    ),
  } as Required<SubtitleStyleProps>;

  // Group captions into pages
  const pages = groupCaptionsIntoPages(captions);

  // Find current page
  const currentPage = pages.find(
    (page) => currentTimeMs >= page.startMs && currentTimeMs <= page.endMs
  );

  if (!currentPage) {
    return null;
  }

  // Safe zone: TikTok/Reels need ~250-350px from bottom for UI elements
  // Position at 450px from bottom to stay safely inside the content zone
  const containerStyle: React.CSSProperties = {
    position: "absolute",
    left: 0,
    right: 0,
    [style.position]: 650,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "0 50px",
  };

  const textContainerStyle: React.CSSProperties = {
    backgroundColor: style.backgroundColor,
    backdropFilter: style.backgroundBlur ? `blur(${style.backgroundBlur}px)` : undefined,
    WebkitBackdropFilter: style.backgroundBlur ? `blur(${style.backgroundBlur}px)` : undefined,
    padding: `${style.paddingVertical}px ${style.paddingHorizontal}px`,
    borderRadius: style.borderRadius,
    maxWidth: style.maxWidth,
    textAlign: "center" as const,
    lineHeight: style.lineHeight,
  };

  const baseTextStyle: React.CSSProperties = {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    letterSpacing: style.letterSpacing,
    textShadow: style.textShadow,
    display: "inline",
  };

  return (
    <div style={containerStyle}>
      <div style={textContainerStyle}>
        {currentPage.captions.map((caption, index) => {
          // Calculate word timing
          const wordStartMs = caption.timestampMs ?? caption.startMs;
          const wordEndMs = caption.endMs;

          // Determine if this word is active (being spoken)
          const isActive = currentTimeMs >= wordStartMs;

          // Calculate opacity with smooth transition
          const transitionDuration = 150; // ms
          const opacity = interpolate(
            currentTimeMs,
            [wordStartMs - transitionDuration, wordStartMs],
            [style.inactiveOpacity, style.activeOpacity],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }
          );

          const wordStyle: React.CSSProperties = {
            ...baseTextStyle,
            color: isActive ? style.activeColor : style.inactiveColor,
            opacity,
            transition: "color 0.1s ease-out",
          };

          return (
            <span key={`${index}-${caption.startMs}`} style={wordStyle}>
              {caption.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export default AnimatedSubtitle;
