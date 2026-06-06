# TONIGHT

TONIGHT is a simple voice-based AI event assistant that helps people find relevant Hamburg events by speaking naturally.

## Run the project

On this workspace, where Node.js is available but `npm` is not, run:

```bash
./dev.sh
```

Otherwise, use the standard commands:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To run the supplied demo request automatically during a presentation, open:

```text
http://localhost:3000/?demo=1
```

For a production check:

```bash
npm run typecheck
npm run build
```

## Event data

The root database file is:

```text
events_db_1.csv
```

`./dev.sh` and `npm run dev` automatically copy a newer root database to `public/events_db_1.csv`, which is the browser-served file. The previous `public/events_db.csv` remains a compatibility fallback. It loads the database automatically when the page starts; users are never asked to upload a file.

Supported CSV fields include:

```text
title, description, event_type, category, date, time, location, address,
distance, price, budget, language, gender, event_format, audience, tags,
keywords, organizer, event_url, source
```

The loader also understands common aliases used by the provided database, including `event_id`, `start_time`, `end_date`, `is_free`, `mood`, and `url`. Missing columns are handled safely. Tags, keywords, categories, and audiences are converted to arrays, while event types, dates, times, prices, languages, gender preferences, and formats are normalized.

## Voice flow

1. The user presses **Talk to the Event Agent**.
2. The browser Web Speech API transcribes the request when supported.
3. TONIGHT shows the transcript and an agent thinking state.
4. The request is converted into preferences such as event type, interests, date, budget, language, audience, format, location, and vibe.
5. The app returns the three strongest matches with a short, human explanation.
6. The browser SpeechSynthesis API optionally speaks one brief result message.

Browsers without speech recognition get a demo-request fallback so the flow can still be presented.

## Matching

The first demo uses transparent rule-based matching. It compares the extracted intent with normalized event titles, descriptions, types, categories, dates, times, locations, prices, languages, audiences, formats, tags, and keywords. Requested dates and months are treated as real filters, while title and description keywords drive relevance. Scores are only used internally and are never shown in the interface.

The provided CSV has broad repeated metadata, so TONIGHT also infers useful event types from title and description text. This keeps matching useful while remaining compatible with richer future data.

Demo request:

> I'm looking for an English-friendly professional or startup event in Hamburg this week, preferably under 25 euros, where I can meet other founders or young professionals.

## Replacing the CSV

Data access is isolated in `src/lib/events.ts`. To switch to a database or API later, point `loadEvents()` at an endpoint such as `/api/events`, then map the response through the existing `normalizeEvent()` function or replace that adapter with one returning `EventRecord[]`. The voice UI and matching layer do not need to change.
