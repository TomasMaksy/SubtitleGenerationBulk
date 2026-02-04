import { spawn } from "child_process";
import fs from "fs";
import path from "path";

const INPUT_DIR = path.join(process.cwd(), "out");
const OUTPUT_DIR = path.join(process.cwd(), "out", "social-media");

/**
 * AGGRESSIVE compression for TikTok and Instagram
 * 
 * Target: ~50% file size reduction while maintaining good mobile quality
 * - 5Mbps bitrate (plenty for 1080p on mobile screens)
 * - Keep original frame rate (no extra frames)
 * - CRF 23 as fallback quality floor
 */

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function getFileSizeInBytes(filePath: string): number {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

async function convertVideo(
  inputPath: string,
  outputPath: string
): Promise<{ success: boolean; inputSize: number; outputSize: number }> {
  const inputSize = getFileSizeInBytes(inputPath);

  return new Promise((resolve) => {
    // AGGRESSIVE compression settings
    const args = [
      "-i", inputPath,
      
      // === VIDEO SETTINGS ===
      "-c:v", "libx264",
      "-profile:v", "high",
      "-level", "4.1",
      "-pix_fmt", "yuv420p",
      
      // Keep original frame rate (don't add extra frames)
      "-fps_mode", "cfr",
      
      // AGGRESSIVE: 5Mbps target, 6Mbps max (50%+ smaller than original 12Mbps)
      "-b:v", "5M",
      "-maxrate", "6M",
      "-bufsize", "10M",
      
      // Use CRF 23 as quality floor (won't go below this quality)
      "-crf", "23",
      
      // Keyframe interval: every 2 seconds
      "-g", "50",  // 2 sec at 25fps
      "-keyint_min", "25",
      "-sc_threshold", "0",
      
      // Faster preset = slightly larger but much faster encoding
      // Use "medium" for balance, "fast" for speed
      "-preset", "medium",
      
      // Color space: Rec. 709
      "-colorspace", "bt709",
      "-color_primaries", "bt709",
      "-color_trc", "bt709",
      "-color_range", "tv",
      
      // === AUDIO SETTINGS ===
      "-c:a", "aac",
      "-b:a", "128k",  // 128k is fine for speech/music on mobile
      "-ar", "44100",
      
      // Fast start for instant playback
      "-movflags", "+faststart",
      
      "-y",
      outputPath,
    ];

    const ffmpeg = spawn("ffmpeg", args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    ffmpeg.stderr.on("data", (data) => {
      const timeMatch = data.toString().match(/time=(\d+:\d+:\d+.\d+)/);
      if (timeMatch) {
        process.stdout.write(`\r   Encoding: ${timeMatch[1]}`);
      }
    });

    ffmpeg.on("close", (code) => {
      const outputSize = getFileSizeInBytes(outputPath);
      if (code === 0) {
        resolve({ success: true, inputSize, outputSize });
      } else {
        resolve({ success: false, inputSize, outputSize: 0 });
      }
    });

    ffmpeg.on("error", (err) => {
      console.error(`\nFailed to start ffmpeg: ${err.message}`);
      resolve({ success: false, inputSize, outputSize: 0 });
    });
  });
}

async function main() {
  console.log("🎬 Converting videos for TikTok & Instagram...\n");
  console.log("📋 AGGRESSIVE compression settings:");
  console.log("   • Codec: H.264 High Profile");
  console.log("   • Bitrate: 5 Mbps target / 6 Mbps max");
  console.log("   • Quality floor: CRF 23");
  console.log("   • Audio: AAC 128kbps");
  console.log("   • Expected: ~50-60% smaller files\n");

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const videoFiles = fs
    .readdirSync(INPUT_DIR)
    .filter((file) => file.endsWith("-subtitled.mp4"))
    .sort((a, b) => {
      const numA = parseInt(a.split("-")[0]);
      const numB = parseInt(b.split("-")[0]);
      return numA - numB;
    });

  if (videoFiles.length === 0) {
    console.error("❌ No subtitled videos found in out/ directory");
    process.exit(1);
  }

  console.log(`📹 Found ${videoFiles.length} videos to convert\n`);

  let successCount = 0;
  let errorCount = 0;
  let totalInputSize = 0;
  let totalOutputSize = 0;

  for (let i = 0; i < videoFiles.length; i++) {
    const file = videoFiles[i];
    const inputPath = path.join(INPUT_DIR, file);
    const outputFileName = file.replace("-subtitled.mp4", "-social.mp4");
    const outputPath = path.join(OUTPUT_DIR, outputFileName);

    if (fs.existsSync(outputPath)) {
      const outputSize = getFileSizeInBytes(outputPath);
      console.log(`⏭️  Skipping ${file} (exists: ${formatBytes(outputSize)})`);
      totalOutputSize += outputSize;
      totalInputSize += getFileSizeInBytes(inputPath);
      successCount++;
      continue;
    }

    console.log(`\n🔄 Converting ${file} (${i + 1}/${videoFiles.length})...`);

    const result = await convertVideo(inputPath, outputPath);

    if (result.success) {
      const savings = (
        ((result.inputSize - result.outputSize) / result.inputSize) * 100
      ).toFixed(1);
      console.log(
        `\n✅ ${formatBytes(result.inputSize)} → ${formatBytes(result.outputSize)} (${savings}% smaller)`
      );
      successCount++;
      totalInputSize += result.inputSize;
      totalOutputSize += result.outputSize;
    } else {
      console.log(`\n❌ Failed: ${file}`);
      errorCount++;
    }
  }

  const totalSavings = (
    ((totalInputSize - totalOutputSize) / totalInputSize) * 100
  ).toFixed(1);

  console.log(`\n${"═".repeat(50)}`);
  console.log("🎉 Done!\n");
  console.log(`   ✅ Converted: ${successCount} videos`);
  if (errorCount > 0) console.log(`   ❌ Errors: ${errorCount}`);
  console.log(`\n   📊 ${formatBytes(totalInputSize)} → ${formatBytes(totalOutputSize)} (${totalSavings}% saved)`);
  console.log(`\n   📂 ${OUTPUT_DIR}`);
}

main().catch(console.error);
