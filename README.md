# Subtitle Creation Workflow

Quick reference guide for creating subtitles for social media videos in bulk

---

## Prerequisites

1. **Install Remotion skills for Cursor** (recommended)
   - Use: `npx skills add remotion-dev/skills`
   - In Cursor, install the Remotion extension for better IDE support
   - Or use: `npx remotion install`

2. **Dependencies** (should already be installed)
   - Node.js
   - ffmpeg & ffprobe (for video/audio processing)
   - npm packages: `npm install`

---

## File Locations

| What | Location |
|------|----------|
| **Input videos** | `public/` (name them `1.mp4`, `2.mp4`, etc.) |
| **Transcripts (JSON)** | `src/transcripts/` (auto-generated) |
| **Subtitle files (SRT/VTT)** | `public/subtitles/` |
| **Rendered output (high quality)** | `out/{num}-subtitled.mp4` |
| **Social media output (compressed)** | `out/social-media/{num}-social.mp4` |

---

## Quick Start Commands

Run these commands in order:

```bash
# 1. Generate transcripts from videos (uses whisper.cpp)
npm run transcribe

# 2. Fix common transcript issues (optional but recommended) (Also check all the names, brands etc.)
npm run fix-transcripts

# 3. Preview in Remotion Studio (customize styles here)
npm run dev

# 4. Render final videos with subtitles
npm run render-all

# 5. Compress for social media (optional)
npm run convert-social
```

### Optional Commands

```bash
# Export standalone SRT/VTT subtitle files
npm run export-srt

# Run linting
npm run lint
```

---

## Workflow Diagram

```mermaid
flowchart TD
    A[Place videos in public/] --> B[npm run transcribe]
    B --> C[npm run fix-transcripts]
    C --> D{Preview & Style?}
    D -->|Yes| E[npm run dev]
    E --> F[Edit styles in src/Root.tsx]
    F --> D
    D -->|Happy with styles| G[npm run render-all]
    G --> H{Need compression?}
    H -->|Best quality| I[Done: out/*.mp4]
    H -->|Social media| J[npm run convert-social]
    J --> K[Done: out/social-media/*.mp4]
```

---

## Customizing Subtitle Styles

### When to Customize

**After** `npm run transcribe` and **before** `npm run render-all`

Use `npm run dev` to preview changes in real-time.

### Where to Edit

**Primary file:** `src/Root.tsx` - edit the `defaultSubtitleStyle` object (lines 10-27)

```typescript
const defaultSubtitleStyle: SubtitleStyleProps = {
  fontFamily: "Inter, system-ui, sans-serif",
  fontSize: 82,
  fontWeight: 700,
  inactiveColor: "#ffffff",
  activeColor: "#ffffff",
  backgroundColor: "transparent",
  inactiveOpacity: 0.6,
  activeOpacity: 1,
  position: "bottom",
  paddingHorizontal: 50,
  paddingVertical: 14,
  maxWidth: 1000,
  lineHeight: 1.3,
  textShadow: "0 10px 40px rgba(0, 0, 0, 0.3), 0 0 20px rgba(0, 0, 0, 0.3)",
  backgroundBlur: 0,
  borderRadius: 0,
};
```

### Available Style Options

| Category | Property | Default | Description |
|----------|----------|---------|-------------|
| **Font** | `fontFamily` | `"Inter, system-ui, sans-serif"` | Font stack |
| | `fontSize` | `82` | Size in pixels |
| | `fontWeight` | `700` | Weight (400=normal, 700=bold) |
| | `letterSpacing` | `-0.5` | Letter spacing |
| **Colors** | `inactiveColor` | `"#ffffff"` | Color of inactive words |
| | `activeColor` | `"#ffffff"` | Color of current word |
| | `backgroundColor` | `"transparent"` | Background behind text |
| **Animation** | `inactiveOpacity` | `0.6` | Opacity of inactive words (0-1) |
| | `activeOpacity` | `1` | Opacity of current word (0-1) |
| **Layout** | `position` | `"bottom"` | `"top"` or `"bottom"` |
| | `paddingHorizontal` | `50` | Horizontal padding |
| | `paddingVertical` | `14` | Vertical padding |
| | `maxWidth` | `1000` | Max width of subtitle container |
| | `lineHeight` | `1.3` | Line height multiplier |
| **Effects** | `textShadow` | `"0 10px 40px rgba(0,0,0,0.3)..."` | CSS text shadow |
| | `backgroundBlur` | `0` | Blur amount in pixels |
| | `borderRadius` | `0` | Border radius in pixels |

---

## Export Quality Options

### High Quality (Default)

**Command:** `npm run render-all`

**Output:** `out/{num}-subtitled.mp4`

| Setting | Value |
|---------|-------|
| CRF | 18 (lower = better quality) |
| Preset | slow |
| Resolution | 1080x1920 (vertical) |
| FPS | 25 |

**Best for:**
- Archiving master copies
- Further video editing
- Maximum quality needs

---

### Social Media Compressed

**Command:** `npm run convert-social`

**Output:** `out/social-media/{num}-social.mp4`

| Setting | Value |
|---------|-------|
| CRF | 23 |
| Bitrate | 5-6 Mbps |
| Preset | medium |
| Audio | AAC 128kbps |

**Best for:**
- TikTok uploads
- Instagram Reels
- Quick sharing (50-60% smaller files)

---

## Typical Workflow Examples

### New Project Setup

```bash
# 1. Place your videos in public/ as 1.mp4, 2.mp4, etc.

# 2. Generate transcripts
npm run transcribe

# 3. Fix any transcript issues
npm run fix-transcripts

# 4. Preview and adjust styles
npm run dev
# Edit src/Root.tsx if needed, then refresh preview

# 5. Render final videos
npm run render-all

# 6. (Optional) Compress for social media
npm run convert-social
```

### Just Need Subtitle Files (SRT/VTT)

```bash
npm run transcribe
npm run fix-transcripts
npm run export-srt
# Check public/subtitles/ for .srt and .vtt files
```

---

## Key Files Reference

| File | Purpose |
|------|---------|
| `src/Root.tsx` | Default subtitle styles |
| `src/components/AnimatedSubtitle.tsx` | Subtitle rendering component |
| `src/types.ts` | TypeScript type definitions |
| `scripts/transcribe.ts` | Video transcription script |
| `scripts/render-all.ts` | Batch rendering script |
| `scripts/convert-social.ts` | Social media compression |
| `scripts/export-srt.ts` | SRT/VTT export script |
| `scripts/fix-transcripts.ts` | Transcript cleanup script |
