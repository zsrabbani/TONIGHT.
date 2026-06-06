import { AgentCharacter } from "@/components/AgentCharacter";

export function AgentThinking() {
  return (
    <div
      className="mx-auto flex max-w-md animate-fade-up flex-col items-center py-10 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="mb-7">
        <AgentCharacter mood="thinking" message="hmm... sorting the good stuff" />
      </div>
      <p className="text-lg font-medium text-white">Thinking...</p>
      <p className="mt-2 text-sm leading-6 text-white/50">
        Searching the event database for your best matches
      </p>
    </div>
  );
}
