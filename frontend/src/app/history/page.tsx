import { TranscriptionDashboard } from "@/components/dashboard/TranscriptionDashboard";

export default function HistoryPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 pb-16 pt-8 sm:px-8">
      <div className="space-y-1.5 text-center sm:text-left">
        <h1 className="font-editorial text-4xl text-[#111114] sm:text-5xl">
          Transcription history V 2.0.0
        </h1>
        <p className="text-sm text-zinc-600">
          Search, filter, create, edit, play back with TTS, export (TXT / JSON / SRT),
          or delete stored transcriptions.
        </p>
      </div>

      <TranscriptionDashboard />
    </div>
  );
}
