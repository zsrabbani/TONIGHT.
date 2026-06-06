import type { EventIntent, EventMatch, EventRecord } from "@/types/events";

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const containsTerm = (text: string, term: string): boolean => {
  const escaped = normalize(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(text);
};

const eventFields = (event: EventRecord) => {
  const title = normalize(event.title);
  const description = normalize(event.description);
  const structured = normalize(
    [
      event.eventTypes.join(" "),
      event.categories.join(" "),
      event.location,
      event.address,
      event.languages.join(" "),
      event.gender.join(" "),
      event.eventFormats.join(" "),
      event.audiences.join(" "),
      event.tags.join(" "),
      event.keywords.join(" "),
      event.vibe.join(" "),
      event.organizer,
    ].join(" "),
  );
  return {
    title,
    description,
    structured,
    all: `${title} ${description} ${structured}`,
  };
};

const eventOverlapsRange = (
  event: EventRecord,
  range: EventIntent["dateRange"],
): boolean => {
  if (!event.date || !range) return false;
  const eventEnd = event.endDate || event.date;
  return event.date <= range.end && eventEnd >= range.start;
};

const getTimeBucket = (time: string): EventIntent["timePreference"] => {
  const hour = Number(time.slice(0, 2));
  if (Number.isNaN(hour)) return null;
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
};

const humanJoin = (items: string[]): string => {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
};

const TYPE_KEYWORD_HINTS: Partial<Record<EventRecord["eventType"], string[]>> = {
  Professional: [
    "startup",
    "founder",
    "founders",
    "tech",
    "technology",
    "innovation",
    "business",
    "professional",
    "professionals",
    "coding",
  ],
  Social: ["networking", "community", "party"],
  Sport: ["sport", "football", "soccer", "running", "yoga"],
  Family: ["family", "kids", "children"],
  Cultural: ["art", "culture", "museum", "exhibition", "film", "theatre", "theater"],
  Music: ["music", "concert", "jazz"],
  "Food & Drink": ["food", "beer"],
};

const typeRelevanceScore = (
  eventType: EventRecord["eventType"],
  intent: EventIntent,
): number => {
  const hints = TYPE_KEYWORD_HINTS[eventType] ?? [];
  return intent.keywords.some((keyword) => hints.includes(normalize(keyword)))
    ? 10
    : 0;
};

const buildExplanation = (
  intent: EventIntent,
  event: EventRecord,
  matchedKeywords: string[],
  matchedTypes: string[],
  dateMatches: boolean,
): string => {
  const reasons: string[] = [];

  if (matchedTypes.length) {
    reasons.push(`its ${humanJoin(matchedTypes.slice(0, 2))} focus`);
  }
  if (matchedKeywords.length) {
    reasons.push(`a strong match for ${humanJoin(matchedKeywords.slice(0, 3))}`);
  }
  if (
    intent.languages.some((language) =>
      event.languages.some((eventLanguage) =>
        normalize(eventLanguage).includes(normalize(language)),
      ),
    )
  ) {
    reasons.push(`${intent.languages[0]}-friendly access`);
  }
  if (
    intent.maxBudget !== null &&
    event.price !== null &&
    event.price <= intent.maxBudget
  ) {
    reasons.push(
      event.isFree ? "free entry" : `within your €${intent.maxBudget} budget`,
    );
  }
  if (dateMatches) reasons.push("your requested date");

  if (reasons.length >= 2) {
    return `This is a good match for ${humanJoin(reasons.slice(0, 3))}.`;
  }
  if (reasons.length === 1) {
    return `This match stands out for ${reasons[0]}. Some listing details are limited.`;
  }
  return "This is a broader match. The listing does not clearly confirm every preference you mentioned.";
};

const scoreEvent = (
  event: EventRecord,
  intent: EventIntent,
): EventMatch => {
  const fields = eventFields(event);
  let score = 0;

  const matchedTypes = intent.eventTypes.filter((type) =>
    event.eventTypes.includes(type),
  );
  score += matchedTypes.reduce(
    (total, type) => total + 14 + typeRelevanceScore(type, intent),
    0,
  );

  const matchedKeywords = intent.keywords.filter((keyword) =>
    containsTerm(fields.all, keyword),
  );
  for (const keyword of matchedKeywords) {
    if (containsTerm(fields.title, keyword)) score += 20;
    else if (containsTerm(fields.structured, keyword)) score += 11;
    else score += 7;
  }

  for (const keyword of intent.relatedKeywords) {
    const related = normalize(keyword);
    if (fields.title.includes(related)) score += 6;
    else if (fields.all.includes(related)) score += 2;
  }

  const languageMatches = intent.languages.filter((language) =>
    event.languages.some((eventLanguage) =>
      normalize(eventLanguage).includes(normalize(language)),
    ),
  );
  score += languageMatches.length * 3;

  if (intent.maxBudget !== null) {
    if (event.price === null) score -= 2;
    else if (event.price <= intent.maxBudget) score += 3;
    else score -= 15;
  }

  const formatMatches = intent.eventFormats.filter((format) =>
    event.eventFormats.some((eventFormat) =>
      normalize(eventFormat).includes(normalize(format)),
    ),
  );
  score += formatMatches.length * 10;

  for (const audience of intent.audiences) {
    if (fields.all.includes(normalize(audience))) score += 7;
  }
  for (const preference of intent.gender) {
    if (fields.all.includes(normalize(preference))) score += 7;
  }
  for (const location of intent.locations) {
    if (fields.all.includes(normalize(location))) score += 4;
  }
  for (const vibe of intent.vibe) {
    if (fields.all.includes(normalize(vibe))) score += 4;
  }

  const dateMatches = eventOverlapsRange(event, intent.dateRange);
  if (intent.dateRange && dateMatches) score += 24;

  if (intent.timePreference) {
    score += getTimeBucket(event.time) === intent.timePreference ? 6 : -2;
  }

  const hasContentPreference =
    intent.eventTypes.length > 0 ||
    intent.keywords.length > 0 ||
    intent.eventFormats.length > 0;
  if (
    hasContentPreference &&
    matchedTypes.length === 0 &&
    matchedKeywords.length === 0 &&
    formatMatches.length === 0
  ) {
    score -= 10;
  }

  return {
    event,
    score,
    explanation: buildExplanation(
      intent,
      event,
      matchedKeywords,
      matchedTypes,
      dateMatches,
    ),
  };
};

const localDate = (date: Date): string =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

const hasDirectKeywordMatch = (
  event: EventRecord,
  intent: EventIntent,
): boolean => {
  const fields = eventFields(event);
  return intent.keywords.some((keyword) => containsTerm(fields.all, keyword));
};

export const findBestMatches = (
  events: EventRecord[],
  intent: EventIntent,
  limit = 3,
  now = new Date(),
): EventMatch[] => {
  let candidates = events;

  if (intent.dateRange) {
    // A requested date is a requirement, not a weak ranking preference.
    candidates = candidates.filter((event) =>
      eventOverlapsRange(event, intent.dateRange),
    );
  } else {
    const today = localDate(now);
    const upcoming = candidates.filter(
      (event) => (event.endDate || event.date || "9999-12-31") >= today,
    );
    if (upcoming.length > 0) candidates = upcoming;
  }

  if (intent.eventTypes.length > 0) {
    const matchingTypes = candidates.filter((event) =>
      intent.eventTypes.some((type) => event.eventTypes.includes(type)),
    );
    if (matchingTypes.length === 0) return [];
    candidates = matchingTypes;
  }

  if (intent.keywords.length > 0) {
    const matchingKeywords = candidates.filter((event) =>
      hasDirectKeywordMatch(event, intent),
    );
    if (matchingKeywords.length > 0) candidates = matchingKeywords;
  }

  return candidates
    .map((event) => scoreEvent(event, intent))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const dateOrder = (a.event.date || "9999-12-31").localeCompare(
        b.event.date || "9999-12-31",
      );
      return dateOrder || a.event.title.localeCompare(b.event.title);
    })
    .slice(0, limit);
};
