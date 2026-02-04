import {
  installWhisperCpp,
  downloadWhisperModel,
  transcribe,
  toCaptions,
} from "@remotion/install-whisper-cpp";
import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import type { TranscriptData } from "../src/types";

const PUBLIC_DIR = path.join(process.cwd(), "public");
const TRANSCRIPTS_DIR = path.join(process.cwd(), "src", "transcripts");
const TEMP_DIR = path.join(process.cwd(), "tmp");
const WHISPER_DIR = path.join(process.cwd(), "whisper.cpp");

async function getVideoDuration(videoPath: string): Promise<number> {
  try {
    const result = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`,
      { encoding: "utf-8" }
    );
    return parseFloat(result.trim());
  } catch (error) {
    console.error(`Error getting duration for ${videoPath}:`, error);
    return 0;
  }
}

function convertToWav(inputPath: string, outputPath: string): void {
  console.log(`  Converting to WAV...`);
  execSync(
    `ffmpeg -i "${inputPath}" -ar 16000 -ac 1 -c:a pcm_s16le "${outputPath}" -y`,
    { stdio: "inherit" }
  );
}

async function main() {
  console.log("🎬 Starting transcription pipeline...\n");

  // Create directories if they don't exist
  if (!fs.existsSync(TRANSCRIPTS_DIR)) {
    fs.mkdirSync(TRANSCRIPTS_DIR, { recursive: true });
  }
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }

  // Step 1: Install Whisper.cpp
  console.log("📦 Installing Whisper.cpp...");
  const { alreadyExisted: whisperExisted } = await installWhisperCpp({
    to: WHISPER_DIR,
    version: "1.5.5",
  });
  console.log(
    whisperExisted
      ? `✅ Whisper.cpp already installed at: ${WHISPER_DIR}`
      : `✅ Whisper.cpp installed at: ${WHISPER_DIR}`
  );
  console.log("");

  // Step 2: Download the model (base.en for English)
  console.log("📥 Downloading Whisper model (medium.en)...");
  const { alreadyExisted: modelExisted } = await downloadWhisperModel({
    model: "medium.en",
    folder: WHISPER_DIR,
  });
  console.log(
    modelExisted
      ? `✅ Model already downloaded`
      : `✅ Model downloaded to: ${WHISPER_DIR}`
  );
  console.log("");

  // Step 3: Get all video files
  const videoFiles = fs
    .readdirSync(PUBLIC_DIR)
    .filter((file) => file.endsWith(".mp4"))
    .sort((a, b) => {
      const numA = parseInt(a.replace(".mp4", ""));
      const numB = parseInt(b.replace(".mp4", ""));
      return numA - numB;
    });

  console.log(`📹 Found ${videoFiles.length} videos to transcribe\n`);

  // Step 4: Transcribe each video
  for (let i = 0; i < videoFiles.length; i++) {
    const videoFile = videoFiles[i];
    const videoPath = path.join(PUBLIC_DIR, videoFile);
    const videoName = videoFile.replace(".mp4", "");
    const outputPath = path.join(TRANSCRIPTS_DIR, `${videoName}.json`);
    const wavPath = path.join(TEMP_DIR, `${videoName}.wav`);

    // Skip if already transcribed
    if (fs.existsSync(outputPath)) {
      console.log(`⏭️  Skipping ${videoFile} (already transcribed)`);
      continue;
    }

    console.log(
      `\n🎙️  Transcribing ${videoFile} (${i + 1}/${videoFiles.length})...`
    );

    try {
      // Get video duration
      const durationInSeconds = await getVideoDuration(videoPath);
      console.log(`  Duration: ${durationInSeconds.toFixed(2)}s`);

      // Convert to WAV (16kHz mono)
      convertToWav(videoPath, wavPath);

      // Transcribe the WAV file
      console.log(`  Running Whisper transcription...`);
      const whisperOutput = await transcribe({
        inputPath: wavPath,
        whisperPath: WHISPER_DIR,
        whisperCppVersion: "1.5.5",
        model: "base.en",
        tokenLevelTimestamps: true,
      });

      // Convert to Remotion captions format
      const { captions } = toCaptions({
        whisperCppOutput: whisperOutput,
      });

      // Create transcript data
      const transcriptData: TranscriptData = {
        videoFile,
        durationInSeconds,
        captions,
      };

      // Save to JSON file
      fs.writeFileSync(outputPath, JSON.stringify(transcriptData, null, 2));
      console.log(`✅ Saved transcript to ${outputPath}`);

      // Clean up WAV file
      fs.unlinkSync(wavPath);
    } catch (error) {
      console.error(`❌ Error transcribing ${videoFile}:`, error);
      // Clean up WAV file on error too
      if (fs.existsSync(wavPath)) {
        fs.unlinkSync(wavPath);
      }
    }
  }

  // Clean up temp directory
  if (fs.existsSync(TEMP_DIR) && fs.readdirSync(TEMP_DIR).length === 0) {
    fs.rmdirSync(TEMP_DIR);
  }

  console.log("\n🎉 Transcription complete!");
}

main().catch(console.error);
