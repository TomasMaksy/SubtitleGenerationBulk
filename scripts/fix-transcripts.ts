import fs from "fs";
import path from "path";
import type { Caption, TranscriptData } from "../src/types";

const TRANSCRIPTS_DIR = path.join(process.cwd(), "src", "transcripts");

interface FixStats {
  contractionsFixed: number;
  punctuationFixed: number;
  splitWordsFixed: number;
  details: string[];
}

function fixTranscript(transcript: TranscriptData): {
  fixed: TranscriptData;
  stats: FixStats;
} {
  const stats: FixStats = {
    contractionsFixed: 0,
    punctuationFixed: 0,
    splitWordsFixed: 0,
    details: [],
  };

  const fixedCaptions: Caption[] = [];
  const captions = transcript.captions;

  for (let i = 0; i < captions.length; i++) {
    const current = captions[i];
    const currentText = current.text;
    const trimmedText = currentText.trim();

    // Check if this is standalone punctuation (should merge with previous)
    if (/^[,.\?!;:]$/.test(trimmedText) && fixedCaptions.length > 0) {
      const prev = fixedCaptions[fixedCaptions.length - 1];
      const mergedText = prev.text.trimEnd() + trimmedText;

      fixedCaptions[fixedCaptions.length - 1] = {
        text: mergedText,
        startMs: prev.startMs,
        endMs: current.endMs,
        timestampMs: prev.timestampMs,
        confidence: prev.confidence,
      };

      stats.punctuationFixed++;
      stats.details.push(`Merged punctuation: "${prev.text.trim()}" + "${trimmedText}" → "${mergedText.trim()}"`);
      continue;
    }

    // Check if this token starts with an apostrophe (contraction suffix)
    if (trimmedText.startsWith("'") && fixedCaptions.length > 0) {
      const prev = fixedCaptions[fixedCaptions.length - 1];
      const mergedText = prev.text.trimEnd() + trimmedText;

      fixedCaptions[fixedCaptions.length - 1] = {
        text: mergedText,
        startMs: prev.startMs,
        endMs: current.endMs,
        timestampMs: prev.timestampMs,
        confidence:
          prev.confidence !== null && current.confidence !== null
            ? (prev.confidence + current.confidence) / 2
            : prev.confidence,
      };

      stats.contractionsFixed++;
      stats.details.push(`Merged contraction: "${prev.text.trim()}" + "${trimmedText}" → "${mergedText.trim()}"`);
      continue;
    }

    // Check if this is a word fragment (doesn't start with space, previous exists)
    // This catches cases like "reass" + "essing" → "reassessing"
    if (
      !currentText.startsWith(" ") &&
      trimmedText.length > 0 &&
      !/^[,.\?!;:'"]/.test(trimmedText) &&
      fixedCaptions.length > 0
    ) {
      const prev = fixedCaptions[fixedCaptions.length - 1];
      const prevTrimmed = prev.text.trim();
      
      // Only merge if previous word doesn't look complete (doesn't end with punctuation)
      if (!/[,.\?!;:]$/.test(prevTrimmed)) {
        const mergedText = prev.text + trimmedText;

        fixedCaptions[fixedCaptions.length - 1] = {
          text: mergedText,
          startMs: prev.startMs,
          endMs: current.endMs,
          timestampMs: prev.timestampMs,
          confidence:
            prev.confidence !== null && current.confidence !== null
              ? (prev.confidence + current.confidence) / 2
              : prev.confidence,
        };

        stats.splitWordsFixed++;
        stats.details.push(`Merged split word: "${prevTrimmed}" + "${trimmedText}" → "${mergedText.trim()}"`);
        continue;
      }
    }

    // No merge needed, keep as is
    fixedCaptions.push(current);
  }

  return {
    fixed: {
      ...transcript,
      captions: fixedCaptions,
    },
    stats,
  };
}

async function main() {
  console.log("🔧 Fixing transcript issues...\n");

  if (!fs.existsSync(TRANSCRIPTS_DIR)) {
    console.error("❌ Transcripts directory not found.");
    process.exit(1);
  }

  const transcriptFiles = fs
    .readdirSync(TRANSCRIPTS_DIR)
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => {
      const numA = parseInt(a.replace(".json", ""));
      const numB = parseInt(b.replace(".json", ""));
      return numA - numB;
    });

  console.log(`📁 Found ${transcriptFiles.length} transcript files\n`);

  let totalContractionsFixed = 0;
  let totalPunctuationFixed = 0;
  let totalSplitWordsFixed = 0;

  for (const file of transcriptFiles) {
    const filePath = path.join(TRANSCRIPTS_DIR, file);

    try {
      const content = fs.readFileSync(filePath, "utf-8");
      const transcript: TranscriptData = JSON.parse(content);

      const { fixed, stats } = fixTranscript(transcript);

      const totalFixes = stats.contractionsFixed + stats.punctuationFixed + stats.splitWordsFixed;
      
      if (totalFixes > 0) {
        fs.writeFileSync(filePath, JSON.stringify(fixed, null, 2));

        console.log(`✅ ${file}:`);
        if (stats.contractionsFixed > 0) console.log(`   Contractions: ${stats.contractionsFixed}`);
        if (stats.punctuationFixed > 0) console.log(`   Punctuation: ${stats.punctuationFixed}`);
        if (stats.splitWordsFixed > 0) console.log(`   Split words: ${stats.splitWordsFixed}`);

        // Show some examples
        const examples = stats.details.slice(0, 4);
        examples.forEach((detail) => console.log(`   - ${detail}`));
        if (stats.details.length > 4) {
          console.log(`   - ... and ${stats.details.length - 4} more`);
        }
        console.log("");

        totalContractionsFixed += stats.contractionsFixed;
        totalPunctuationFixed += stats.punctuationFixed;
        totalSplitWordsFixed += stats.splitWordsFixed;
      } else {
        console.log(`⏭️  ${file}: No fixes needed`);
      }
    } catch (error) {
      console.error(`❌ Error processing ${file}:`, error);
    }
  }

  console.log("\n" + "=".repeat(50));
  console.log("📊 Summary:");
  console.log(`   Contractions fixed: ${totalContractionsFixed}`);
  console.log(`   Punctuation fixed: ${totalPunctuationFixed}`);
  console.log(`   Split words fixed: ${totalSplitWordsFixed}`);
  console.log(`   Total fixes: ${totalContractionsFixed + totalPunctuationFixed + totalSplitWordsFixed}`);
  console.log("=".repeat(50));
  console.log("\n🎉 Done!");
}

main().catch(console.error);
