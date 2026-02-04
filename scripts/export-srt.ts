import fs from "fs";
import path from "path";
import type { TranscriptData } from "../src/types";
import { captionsToSrt, captionsToVtt } from "../src/utils/subtitleUtils";

const TRANSCRIPTS_DIR = path.join(process.cwd(), "src", "transcripts");
const SUBTITLES_DIR = path.join(process.cwd(), "public", "subtitles");

async function main() {
  console.log("📝 Exporting subtitles to SRT and VTT formats...\n");

  // Create subtitles directory if it doesn't exist
  if (!fs.existsSync(SUBTITLES_DIR)) {
    fs.mkdirSync(SUBTITLES_DIR, { recursive: true });
  }

  // Check if transcripts directory exists
  if (!fs.existsSync(TRANSCRIPTS_DIR)) {
    console.error(
      "❌ Transcripts directory not found. Run 'npm run transcribe' first."
    );
    process.exit(1);
  }

  // Get all transcript files
  const transcriptFiles = fs
    .readdirSync(TRANSCRIPTS_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => {
      const numA = parseInt(a.replace(".json", ""));
      const numB = parseInt(b.replace(".json", ""));
      return numA - numB;
    });

  if (transcriptFiles.length === 0) {
    console.error("❌ No transcript files found. Run 'npm run transcribe' first.");
    process.exit(1);
  }

  console.log(`📁 Found ${transcriptFiles.length} transcript files\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const transcriptFile of transcriptFiles) {
    const baseName = transcriptFile.replace(".json", "");
    const transcriptPath = path.join(TRANSCRIPTS_DIR, transcriptFile);
    const srtPath = path.join(SUBTITLES_DIR, `${baseName}.srt`);
    const vttPath = path.join(SUBTITLES_DIR, `${baseName}.vtt`);

    try {
      // Load transcript
      const transcriptData: TranscriptData = JSON.parse(
        fs.readFileSync(transcriptPath, "utf-8")
      );

      // Convert to SRT
      const srtContent = captionsToSrt(transcriptData.captions);
      fs.writeFileSync(srtPath, srtContent);

      // Convert to VTT
      const vttContent = captionsToVtt(transcriptData.captions);
      fs.writeFileSync(vttPath, vttContent);

      console.log(`✅ Exported ${baseName}.srt and ${baseName}.vtt`);
      successCount++;
    } catch (error) {
      console.error(`❌ Error exporting ${baseName}:`, error);
      errorCount++;
    }
  }

  console.log(`\n🎉 Export complete!`);
  console.log(`   ✅ Successfully exported: ${successCount} files`);
  if (errorCount > 0) {
    console.log(`   ❌ Errors: ${errorCount} files`);
  }
  console.log(`\n📂 Subtitles saved to: ${SUBTITLES_DIR}`);
}

main().catch(console.error);
