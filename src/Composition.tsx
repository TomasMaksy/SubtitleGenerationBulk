import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile } from "remotion";
import { AnimatedSubtitle } from "./components/AnimatedSubtitle";
import type { Caption, SubtitleStyleProps } from "./types";

interface SubtitledVideoProps {
  videoSrc: string;
  captions: Caption[];
  subtitleStyle?: SubtitleStyleProps;
}

export const SubtitledVideo: React.FC<SubtitledVideoProps> = ({
  videoSrc,
  captions,
  subtitleStyle = {},
}) => {
  return (
    <AbsoluteFill>
      <OffthreadVideo
        src={videoSrc}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
      <AnimatedSubtitle captions={captions} {...subtitleStyle} />
    </AbsoluteFill>
  );
};

// Legacy export for backwards compatibility
export const MyComposition = () => {
  return null;
};

export default SubtitledVideo;
