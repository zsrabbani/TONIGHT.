import {
  ArrowUpRight,
  CalendarDays,
  Clock3,
  Languages,
  MapPin,
  Sparkles,
  Ticket,
} from "lucide-react";
import { EventMatch } from "@/types/events";

interface EventCardProps {
  match: EventMatch;
  rank: number;
}

const formatDate = (date: string): string => {
  if (!date) return "Date to be announced";
  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(parsed);
};

export function EventCard({ match, rank }: EventCardProps) {
  const { event, explanation } = match;

  return (
    <article
      className="event-card flex h-full animate-fade-up flex-col overflow-hidden rounded-[1.7rem] border border-white/10 bg-panel"
      style={{ animationDelay: `${rank * 110}ms` }}
    >
      <div className="relative border-b border-white/8 p-6 pb-5">
        <div className="absolute right-5 top-4 font-mono text-5xl font-medium tracking-tighter text-white/[0.045]">
          0{rank}
        </div>
        <div className="mb-5 flex items-center justify-between gap-3">
          <span className="rounded-full border border-violet-400/25 bg-violet-400/10 px-3 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-violet-300">
            {event.eventType}
          </span>
          <span className="text-xs text-white/35">Match {rank}</span>
        </div>
        <h3 className="relative max-w-[92%] text-xl font-semibold leading-tight tracking-[-0.025em] text-white">
          {event.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <dl className="grid grid-cols-1 gap-3 text-sm text-white/65">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-4 w-4 shrink-0 text-violet-300" />
            <span>{formatDate(event.date)}</span>
            {event.time && (
              <>
                <span className="text-white/20">·</span>
                <Clock3 className="h-3.5 w-3.5 shrink-0 text-white/35" />
                <span>{event.time}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="h-4 w-4 shrink-0 text-violet-300" />
            <span>{event.location}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Ticket className="h-4 w-4 shrink-0 text-violet-300" />
            <span>{event.priceLabel}</span>
          </div>
          {event.languages.length > 0 && (
            <div className="flex items-center gap-2.5">
              <Languages className="h-4 w-4 shrink-0 text-violet-300" />
              <span>{event.languages.join(" / ")}</span>
            </div>
          )}
        </dl>

        <p className="mt-5 line-clamp-4 text-sm leading-6 text-white/50">
          {event.description}
        </p>

        <div className="my-5 rounded-2xl border border-violet-400/15 bg-violet-400/[0.07] p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            Why it fits
          </div>
          <p className="text-sm leading-6 text-white/65">{explanation}</p>
        </div>

        <div className="mt-auto">
          {event.eventUrl ? (
            <a
              href={event.eventUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-12 w-full items-center justify-between rounded-full bg-white px-5 text-sm font-semibold text-black transition hover:bg-violet-300 focus:outline-none focus:ring-2 focus:ring-violet-300 focus:ring-offset-4 focus:ring-offset-panel"
            >
              Take me to event
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          ) : (
            <p className="rounded-full border border-white/10 px-5 py-3 text-center text-sm text-white/35">
              Event page not available.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
