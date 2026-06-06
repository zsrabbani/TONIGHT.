type AgentMood = "idle" | "listening" | "thinking" | "results";

interface AgentCharacterProps {
  mood: AgentMood;
  message?: string;
  compact?: boolean;
}

export function AgentCharacter({
  mood,
  message,
  compact = false,
}: AgentCharacterProps) {
  return (
    <div
      className={`agent-character agent-character--${mood} ${
        compact ? "agent-character--compact" : ""
      }`}
      aria-label={`TONIGHT agent is ${mood}`}
    >
      {message && (
        <div className="agent-character__speech" aria-live="polite">
          {message}
        </div>
      )}

      <div className="agent-character__antenna" aria-hidden="true">
        <span />
      </div>

      <div className="agent-character__head" aria-hidden="true">
        <span className="agent-character__ear agent-character__ear--left" />
        <span className="agent-character__ear agent-character__ear--right" />
        <div className="agent-character__screen">
          <div className="agent-character__eyes">
            <span className="agent-character__eye agent-character__eye--left" />
            <span className="agent-character__eye agent-character__eye--right" />
          </div>
          <span className="agent-character__mouth" />
          <span className="agent-character__cheek agent-character__cheek--left" />
          <span className="agent-character__cheek agent-character__cheek--right" />
        </div>
        <span className="agent-character__light" />
      </div>

      <div className="agent-character__feet" aria-hidden="true">
        <span />
        <span />
      </div>
    </div>
  );
}
