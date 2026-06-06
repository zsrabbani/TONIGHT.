"use client";

import { CalendarX2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AgentCharacter } from "@/components/AgentCharacter";
import { AgentThinking } from "@/components/AgentThinking";
import { Brand } from "@/components/Brand";
import { EventCard } from "@/components/EventCard";
import { VoiceInput } from "@/components/VoiceInput";
import { loadEvents } from "@/lib/events";
import { extractIntent } from "@/lib/intent";
import { findBestMatches } from "@/lib/matching";
import { EventMatch, EventRecord } from "@/types/events";

type AgentStage =
  | "idle"
  | "listening"
  | "understanding"
  | "searching"
  | "results";

const DEMO_REQUEST =
  "I'm looking for an English-friendly professional or startup event in Hamburg this week, preferably under 25 euros, where I can meet other founders or young professionals.";

const wait = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export default function Home() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [matches, setMatches] = useState<EventMatch[]>([]);
  const [transcript, setTranscript] = useState("");
  const [stage, setStage] = useState<AgentStage>("idle");
  const [databaseError, setDatabaseError] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const searchId = useRef(0);
  const hasRunDemo = useRef(false);

  useEffect(() => {
    loadEvents()
      .then(setEvents)
      .catch(() =>
        setDatabaseError(
          "Event database not found. Please add events_db_1.csv to the project folder or connect the database.",
        ),
      );
  }, []);

  const speakResult = (resultCount: number) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const message = new SpeechSynthesisUtterance(
      resultCount > 0
        ? `I found ${resultCount} ${resultCount === 1 ? "event" : "events"} that match your request. The first one looks like the best fit.`
        : "I couldn't find an event for those exact details. Try a different date or interest.",
    );
    message.rate = 1.02;
    message.pitch = 1;
    window.speechSynthesis.speak(message);
  };

  const handleVoiceStart = () => {
    searchId.current += 1;
    setVoiceError("");
    setTranscript("");
    setMatches([]);
    setStage("listening");
  };

  const handleTranscript = async (request: string) => {
    const currentSearch = ++searchId.current;
    setTranscript(request);
    setStage("understanding");
    await wait(650);
    if (currentSearch !== searchId.current) return;

    setStage("searching");
    const intent = extractIntent(request);
    await wait(1500);
    if (currentSearch !== searchId.current) return;

    const results = findBestMatches(events, intent, 3);
    setMatches(results);
    setStage("results");
    speakResult(results.length);
  };

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const customDemoRequest = searchParams.get("q")?.trim();
    const shouldRunDemo =
      searchParams.get("demo") === "1" || Boolean(customDemoRequest);
    if (!shouldRunDemo || hasRunDemo.current || events.length === 0) return;

    hasRunDemo.current = true;
    handleVoiceStart();
    void handleTranscript(customDemoRequest || DEMO_REQUEST);
  }, [events]);

  const startOver = () => {
    searchId.current += 1;
    window.speechSynthesis?.cancel();
    setTranscript("");
    setMatches([]);
    setVoiceError("");
    setStage("idle");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isSearching = stage === "understanding" || stage === "searching";
  const showResults = stage === "results";
  return (
    <main className="relative min-h-screen overflow-hidden bg-ink text-white">
      <div className="ambient-grid pointer-events-none fixed inset-0 opacity-40" />
      <div className="pointer-events-none fixed left-1/2 top-[-18rem] h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-violet-600/10 blur-[120px]" />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center px-5 py-6 sm:px-8 lg:px-10">
        <Brand />
      </header>

      {!showResults && (
        <section
          className={`relative z-10 mx-auto flex min-h-[calc(100vh-88px)] w-full max-w-5xl flex-col items-center px-5 pb-16 text-center sm:px-8 ${
            stage === "idle"
              ? "pt-[12vh] sm:pt-[14vh]"
              : "pt-10 sm:pt-16"
          }`}
        >
          <h1 className="machine-heading max-w-4xl text-balance text-4xl font-bold leading-[1.16] text-white sm:text-6xl lg:text-[4.25rem]">
            what do you look for{" "}
            <span className="inline-flex items-center">
              <span className="gradient-text">TONIGHT</span>
              <span
                className="ml-[0.05em] inline-block h-[0.18em] w-[0.18em] translate-y-[0.22em] rounded-full bg-violet-400 align-middle shadow-[0_0_18px_5px_rgba(207,114,255,0.8)]"
                aria-hidden="true"
              />
              <span className="sr-only">.</span>
            </span>
          </h1>

          {transcript && (
            <div className="mt-8 max-w-2xl animate-fade-up rounded-2xl border border-white/10 bg-white/[0.035] px-5 py-4 text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-violet-300">
                You said
              </p>
              <p className="mt-2 text-sm leading-6 text-white/70 sm:text-base">
                “{transcript}”
              </p>
            </div>
          )}

          <div
            className={`relative mt-12 w-fit sm:mt-14 ${
              isSearching ? "hidden" : "block"
            }`}
          >
            <VoiceInput
              onTranscript={handleTranscript}
              onStart={handleVoiceStart}
              onError={setVoiceError}
              disabled={Boolean(databaseError) || events.length === 0}
              demoRequest={DEMO_REQUEST}
            />
            <div className="absolute left-[68%] top-[-1.5rem] z-20 origin-bottom-left scale-[0.72] sm:left-[78%] sm:top-[-1rem] sm:scale-90">
              <AgentCharacter
                mood={stage === "listening" ? "listening" : "idle"}
                message={
                  stage === "listening"
                    ? "all ears."
                    : "I'm Elbe..."
                }
              />
            </div>
          </div>

          {isSearching && <AgentThinking />}

          {voiceError && (
            <p className="mt-6 rounded-full border border-amber-300/20 bg-amber-300/5 px-4 py-2 text-sm text-amber-100/70">
              {voiceError}
            </p>
          )}

          {databaseError && (
            <div className="mt-9 max-w-xl rounded-2xl border border-red-400/20 bg-red-400/[0.06] px-5 py-4 text-sm leading-6 text-red-100/75">
              {databaseError}
            </div>
          )}

        </section>
      )}

      {showResults && (
        <section className="relative z-10 mx-auto w-full max-w-7xl px-5 pb-16 pt-12 sm:px-8 lg:px-10 lg:pb-24">
          <div className="relative max-w-3xl animate-fade-up">
            <h1 className="machine-heading flex flex-wrap items-baseline gap-x-[0.7em] text-balance text-4xl font-bold leading-[1.16] text-white sm:text-6xl">
              <span>here is</span>
              <span className="inline-flex items-center">
                <span className="gradient-text">TONIGHT</span>
                <span
                  className="ml-[0.05em] inline-block h-[0.18em] w-[0.18em] translate-y-[0.22em] rounded-full bg-violet-400 align-middle shadow-[0_0_18px_5px_rgba(207,114,255,0.8)]"
                  aria-hidden="true"
                />
                <span className="sr-only">.</span>
              </span>
            </h1>
            <div className="absolute -right-24 -top-8 hidden rotate-3 lg:block">
              <AgentCharacter mood="results" compact />
            </div>
          </div>

          {matches.length > 0 ? (
            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              {matches.map((match, index) => (
                <EventCard key={match.event.id} match={match} rank={index + 1} />
              ))}
            </div>
          ) : (
            <div className="mt-10 flex max-w-2xl items-start gap-4 rounded-[1.7rem] border border-white/10 bg-white/[0.035] p-6 sm:p-8">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet-400/10 text-violet-300">
                <CalendarX2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-medium text-white">
                  Nothing in the database matches that date and request.
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/45">
                  I did not substitute unrelated events. Talk again with a
                  broader date, category, or interest.
                </p>
              </div>
            </div>
          )}

          <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
            <VoiceInput
              compact
              onTranscript={handleTranscript}
              onStart={handleVoiceStart}
              onError={setVoiceError}
              demoRequest={DEMO_REQUEST}
            />
            <button
              type="button"
              onClick={startOver}
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/12 px-6 text-sm font-semibold text-white/70 transition hover:border-white/25 hover:bg-white/[0.05] hover:text-white focus:outline-none focus:ring-2 focus:ring-white/30"
            >
              <RotateCcw className="h-4 w-4" />
              Start over
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
