import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import fs from "fs";
import path from "path";

const OUTPUT_DIR = path.join(process.cwd(), "out");
const TRANSCRIPTS_DIR = path.join(process.cwd(), "src", "transcripts");

async function main() {
  console.log("🎬 Starting batch render...\n");

  // Create output directory if it doesn't exist
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Check if transcripts exist
  if (!fs.existsSync(TRANSCRIPTS_DIR)) {
    console.error(
      "❌ Transcripts directory not found. Run 'npm run transcribe' first."
    );
    process.exit(1);
  }

  // Get list of transcribed videos
  const transcriptFiles = fs
    .readdirSync(TRANSCRIPTS_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => {
      const numA = parseInt(a.replace(".json", ""));
      const numB = parseInt(b.replace(".json", ""));
      return numA - numB;
    });

  if (transcriptFiles.length === 0) {
    console.error(
      "❌ No transcript files found. Run 'npm run transcribe' first."
    );
    process.exit(1);
  }

  console.log(`📹 Found ${transcriptFiles.length} videos to render\n`);

  // Bundle the project
  console.log("📦 Bundling project...");
  const bundleLocation = await bundle({
    entryPoint: path.resolve(process.cwd(), "src/index.ts"),
    // Enable source maps for debugging
    webpackOverride: (config) => config,
  });
  console.log("✅ Bundle complete\n");

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < transcriptFiles.length; i++) {
    const transcriptFile = transcriptFiles[i];
    const videoNum = parseInt(transcriptFile.replace(".json", ""));
    const compositionId = `Video-${videoNum}`;
    const outputPath = path.join(OUTPUT_DIR, `${videoNum}-subtitled.mp4`);

    // Skip if already rendered
    if (fs.existsSync(outputPath)) {
      console.log(`⏭️  Skipping Video-${videoNum} (already rendered)`);
      continue;
    }

    console.log(
      `\n🎥 Rendering ${compositionId} (${i + 1}/${transcriptFiles.length})...`
    );

    try {
      // Get composition
      const composition = await selectComposition({
        serveUrl: bundleLocation,
        id: compositionId,
      });

      // Render the video with optimized settings to prevent jitter
      await renderMedia({
        composition,
        serveUrl: bundleLocation,
        codec: "h264",
        outputLocation: outputPath,
        // Use CRF for consistent quality (lower = better quality, 18-23 is good)
        crf: 18,
        // Ensure pixel format compatibility
        pixelFormat: "yuv420p",
        // Use x264 options to ensure proper frame timing
        x264Preset: "slow",
        // Force CFR output
        ffmpegOverride: ({ args }) => {
          // Add vsync cfr to force constant frame rate output
          const outputIndex = args.indexOf("-c:v");
          if (outputIndex !== -1) {
            args.splice(outputIndex, 0, "-vsync", "cfr");
          }
          return args;
        },
        onProgress: ({ progress }) => {
          process.stdout.write(`\r   Progress: ${(progress * 100).toFixed(1)}%`);
        },
      });

      console.log(`\n✅ Rendered to ${outputPath}`);
      successCount++;
    } catch (error) {
      console.error(`\n❌ Error rendering ${compositionId}:`, error);
      errorCount++;
    }
  }

  console.log(`\n🎉 Batch render complete!`);
  console.log(`   ✅ Successfully rendered: ${successCount} videos`);
  if (errorCount > 0) {
    console.log(`   ❌ Errors: ${errorCount} videos`);
  }
  console.log(`\n📂 Output saved to: ${OUTPUT_DIR}`);
}

main().catch(console.error);
