import type { Metadata } from "next";
import { MediaInfoTool } from "@/components/tools/MediaInfoTool";
import { ToolPageLayout } from "@/components/tools/ToolPageLayout";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Media Container & Atom Inspector - RepairAnyFile",
  description:
    "Inspect MP4/MOV/M4A ftyp, moov faststart, and mdat atoms, WAV/AVI RIFF chunks, and MP3 ID3/Xing headers locally without uploading or installing FFmpeg.",
  path: "/tools/media-info",
});

const HOW_IT_WORKS = [
  {
    heading: "Instant Head/Tail Atom Parsing",
    body: "Reads only the leading and trailing 128 KB via File.slice() so multi-gigabyte OBS, GoPro, or studio recordings open instantaneously without exhausting browser memory.",
  },
  {
    heading: "Faststart & Header Checks",
    body: "Immediately flags whether an MP4/MOV/M4A moov atom is leading (web faststart), trailing, or missing, and highlights zeroed mdat/data chunk sizes that block playback.",
  },
];

const FAQS = [
  {
    question: "Can I check a 2 GB MP4 without uploading it?",
    answer:
      "Yes. Only the first and last 128 KB are read locally in your browser to list top-level boxes and detect moov placement.",
  },
  {
    question: "What does 'Trailing (not faststart)' mean?",
    answer:
      "It means the moov index sits at the end of the file rather than the beginning. The video plays normally locally, but streaming over HTTP may take longer to start.",
  },
  {
    question: "Which containers are supported?",
    answer:
      "MP4, MOV, M4A, HEIC (ISOBMFF), WAV, AVI, WebP (RIFF/RF64/BW64), and MP3 (ID3v2 + MPEG frame sync + Xing/Info).",
  },
];

export default function MediaInfoPage() {
  return (
    <ToolPageLayout
      title="Media Container & Atom Info"
      subtitle="Inspect MP4/MOV/M4A atoms, faststart moov placement, WAV/AVI RIFF chunks, and MP3 Xing/ID3 headers locally with zero uploads."
      path="/tools/media-info"
      howItWorks={HOW_IT_WORKS}
      faqs={FAQS}
    >
      <MediaInfoTool />
    </ToolPageLayout>
  );
}
