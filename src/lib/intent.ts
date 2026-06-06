import type {
  DatePreference,
  EventIntent,
  EventType,
} from "@/types/events";

const normalize = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDays = (date: Date, days: number): Date => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const monthRange = (year: number, month: number) => ({
  start: formatDate(new Date(year, month, 1)),
  end: formatDate(new Date(year, month + 1, 0)),
});

const validDate = (year: number, month: number, day: number): Date | null => {
  const date = new Date(year, month, day);
  return date.getFullYear() === year &&
    date.getMonth() === month &&
    date.getDate() === day
    ? date
    : null;
};

const MONTHS: Record<string, number> = {
  january: 0,
  januar: 0,
  february: 1,
  februar: 1,
  march: 2,
  marz: 2,
  maerz: 2,
  april: 3,
  may: 4,
  mai: 4,
  june: 5,
  juni: 5,
  july: 6,
  juli: 6,
  august: 7,
  september: 8,
  october: 9,
  oktober: 9,
  november: 10,
  december: 11,
  dezember: 11,
};

const MONTH_PATTERN = Object.keys(MONTHS)
  .sort((a, b) => b.length - a.length)
  .join("|");

const getTimePreference = (
  text: string,
): EventIntent["timePreference"] =>
  /\b(?:morning|morgens|vormittag)\b/.test(text)
    ? "morning"
    : /\b(?:afternoon|nachmittag)\b/.test(text)
      ? "afternoon"
      : /\b(?:evening|abends|abend)\b/.test(text)
        ? "evening"
        : null;

const getDateIntent = (
  text: string,
  now: Date,
): {
  preference: DatePreference;
  range: EventIntent["dateRange"];
  time: EventIntent["timePreference"];
} => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const time = getTimePreference(text);

  const isoDate = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoDate) {
    const date = validDate(
      Number(isoDate[1]),
      Number(isoDate[2]) - 1,
      Number(isoDate[3]),
    );
    if (date) {
      const value = formatDate(date);
      return { preference: "specific-date", range: { start: value, end: value }, time };
    }
  }

  const europeanDate = text.match(
    /\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/,
  );
  if (europeanDate) {
    const date = validDate(
      Number(europeanDate[3]),
      Number(europeanDate[2]) - 1,
      Number(europeanDate[1]),
    );
    if (date) {
      const value = formatDate(date);
      return { preference: "specific-date", range: { start: value, end: value }, time };
    }
  }

  const dayFirst = text.match(
    new RegExp(
      `\\b(\\d{1,2})(?:st|nd|rd|th|\\.)?\\s+(?:of\\s+)?(${MONTH_PATTERN})(?:\\s+(20\\d{2}))?\\b`,
    ),
  );
  const monthFirst = text.match(
    new RegExp(
      `\\b(${MONTH_PATTERN})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d{2}))?\\b`,
    ),
  );
  if (dayFirst || monthFirst) {
    const monthName = dayFirst?.[2] ?? monthFirst?.[1] ?? "";
    const day = Number(dayFirst?.[1] ?? monthFirst?.[2]);
    const year = Number(dayFirst?.[3] ?? monthFirst?.[3] ?? today.getFullYear());
    const date = validDate(year, MONTHS[monthName], day);
    if (date) {
      const value = formatDate(date);
      return { preference: "specific-date", range: { start: value, end: value }, time };
    }
  }

  if (/\b(?:tonight|heute abend)\b/.test(text)) {
    const value = formatDate(today);
    return {
      preference: "tonight",
      range: { start: value, end: value },
      time: "evening",
    };
  }
  if (/\b(?:today|heute)\b/.test(text)) {
    const value = formatDate(today);
    return {
      preference: "today",
      range: { start: value, end: value },
      time,
    };
  }
  if (/\b(?:tomorrow|morgen)\b/.test(text)) {
    const tomorrow = addDays(today, 1);
    const value = formatDate(tomorrow);
    return {
      preference: "tomorrow",
      range: { start: value, end: value },
      time,
    };
  }
  if (/\b(?:weekend|wochenende)\b/.test(text)) {
    const daysUntilSaturday =
      today.getDay() === 0 ? 0 : (6 - today.getDay() + 7) % 7;
    const start = addDays(today, daysUntilSaturday);
    const end = today.getDay() === 0 ? today : addDays(start, 1);
    return {
      preference: "weekend",
      range: { start: formatDate(start), end: formatDate(end) },
      time,
    };
  }
  if (/\b(?:this week|diese woche|next 7 days)\b/.test(text)) {
    return {
      preference: "this-week",
      range: { start: formatDate(today), end: formatDate(addDays(today, 7)) },
      time,
    };
  }
  if (/\b(?:this month|diesen monat|diesem monat)\b/.test(text)) {
    return {
      preference: "this-month",
      range: monthRange(today.getFullYear(), today.getMonth()),
      time,
    };
  }
  if (/\b(?:next month|nachsten monat|naechsten monat)\b/.test(text)) {
    const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
    return {
      preference: "next-month",
      range: monthRange(nextMonth.getFullYear(), nextMonth.getMonth()),
      time,
    };
  }

  const namedMonth = text.match(
    new RegExp(`\\b(${MONTH_PATTERN})(?:\\s+(20\\d{2}))?\\b`),
  );
  if (namedMonth) {
    const year = Number(namedMonth[2] ?? today.getFullYear());
    return {
      preference: "specific-month",
      range: monthRange(year, MONTHS[namedMonth[1]]),
      time,
    };
  }

  return { preference: null, range: null, time };
};

const EVENT_TYPE_TERMS: Record<EventType, RegExp> = {
  Sport:
    /\b(?:sport|football|soccer|running|run club|yoga|fitness|golf|klettern?)\b/,
  Social:
    /\b(?:social|networking|meetup|meet people|community|dating|party|austausch|leute treffen)\b/,
  Educational:
    /\b(?:educational|workshop|class|course|learn|lecture|discussion|seminar|kurs|lernen)\b/,
  Professional:
    /\b(?:professional|professionals|startup|founders?|business|career|tech|innovation|conference|beruf|grunder)\b/,
  Cultural:
    /\b(?:cultural|culture|art|museum|theatre|theater|exhibition|film|poetry|kunst|ausstellung)\b/,
  Music: /\b(?:music|concert|jazz|dj|band|sing|musik|konzert)\b/,
  Family:
    /\b(?:family|families|kids|children|parents|familie|kinder|eltern)\b/,
  Volunteering:
    /\b(?:volunteer|volunteering|charity|ehrenamt|helfen)\b/,
  "Food & Drink":
    /\b(?:food|drink|wine|beer|cooking|restaurant|essen|trinken|wein|bier|kochen)\b/,
};

const INTEREST_TERMS = [
  "startup",
  "networking",
  "founder",
  "founders",
  "tech",
  "technology",
  "innovation",
  "business",
  "professional",
  "professionals",
  "workshop",
  "coding",
  "ai",
  "art",
  "culture",
  "museum",
  "exhibition",
  "music",
  "concert",
  "jazz",
  "film",
  "theatre",
  "theater",
  "sport",
  "football",
  "soccer",
  "running",
  "yoga",
  "food",
  "beer",
  "family",
  "kids",
  "children",
  "queer",
  "creative",
  "community",
  "dance",
  "comedy",
  "party",
  "outdoor",
  "open air",
  "volunteer",
];

const TERM_EXPANSIONS: Record<string, string[]> = {
  startup: ["innovation", "founder", "grunder", "unternehmen"],
  founder: ["grunder", "innovation", "unternehmen", "business"],
  founders: ["grunder", "innovation", "unternehmen", "business"],
  networking: ["connect", "collaborate", "austausch", "vernetzung", "treffpunkt"],
  professional: ["business", "conference", "summit", "expert", "unternehmen"],
  professionals: ["business", "conference", "summit", "expert", "unternehmen"],
  tech: ["technology", "coding", "ki", "digital", "innovation"],
  technology: ["tech", "coding", "ki", "digital", "innovation"],
  family: ["familie", "familien", "eltern", "kinder"],
  children: ["kinder", "family", "familie"],
  kids: ["kinder", "family", "familie"],
  food: ["essen", "kochen", "kulinar", "restaurant"],
  beer: ["bier", "brauerei", "braukurs"],
  exhibition: ["ausstellung", "museum"],
  concert: ["konzert", "musik"],
  theatre: ["theater", "buhne"],
  theater: ["theatre", "buhne"],
};

const STOP_WORDS = new Set([
  "a",
  "about",
  "am",
  "an",
  "and",
  "any",
  "are",
  "around",
  "at",
  "be",
  "can",
  "different",
  "event",
  "events",
  "find",
  "for",
  "friendly",
  "get",
  "go",
  "hamburg",
  "i",
  "id",
  "im",
  "in",
  "is",
  "it",
  "like",
  "looking",
  "me",
  "meet",
  "my",
  "near",
  "of",
  "on",
  "or",
  "other",
  "prefer",
  "preferably",
  "please",
  "show",
  "something",
  "that",
  "the",
  "this",
  "to",
  "under",
  "up",
  "want",
  "where",
  "with",
  "would",
  "young",
  "euro",
  "euros",
  "english",
  "german",
  "deutsch",
  "englisch",
  "heute",
  "morgen",
  "woche",
  "wochenende",
  "monat",
  "ich",
  "suche",
  "mochte",
  "möchte",
  "eine",
  "einen",
  "einem",
  "einer",
  "ein",
  "fur",
  "für",
  "mit",
  "und",
  "oder",
  "unter",
  "bis",
  "zu",
  "mir",
  "zeigen",
]);

Object.keys(MONTHS).forEach((month) => STOP_WORDS.add(month));

const unique = <T extends string>(values: T[]): T[] =>
  values.filter((value, index) => value && values.indexOf(value) === index);

const includesTerm = (text: string, term: string): boolean => {
  const escaped = normalize(term).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`).test(text);
};

const extractSearchKeywords = (
  text: string,
  directInterests: string[],
): string[] => {
  const tokens = text.match(/[a-z0-9]+(?:-[a-z0-9]+)?/g) ?? [];
  const freeForm = tokens.filter(
    (token) =>
      token.length >= 3 &&
      !STOP_WORDS.has(token) &&
      !/^\d+$/.test(token) &&
      !directInterests.some((term) => normalize(term) === token),
  );
  return unique([...directInterests, ...freeForm]).slice(0, 14);
};

export const extractIntent = (query: string, now = new Date()): EventIntent => {
  const text = normalize(query);
  const eventTypes = (Object.entries(EVENT_TYPE_TERMS) as [EventType, RegExp][])
    .filter(([, expression]) => expression.test(text))
    .map(([type]) => type);

  const directInterests = INTEREST_TERMS.filter((term) =>
    includesTerm(text, term),
  );
  const keywords = extractSearchKeywords(text, directInterests);
  const relatedKeywords = unique(
    directInterests.flatMap((term) => TERM_EXPANSIONS[term] ?? []),
  );

  const budgetMatch = text.match(
    /(?:under|below|max(?:imum)?|up to|less than|not more than|unter|bis zu)\s*(?:€|eur|euros?)?\s*(\d+(?:[.,]\d+)?)/,
  );
  const maxBudget = /\b(?:free|kostenlos)\b/.test(text)
    ? 0
    : budgetMatch
      ? Number(budgetMatch[1].replace(",", "."))
      : null;

  const languages: string[] = [];
  if (/\b(?:english|englisch)\b/.test(text)) languages.push("English");
  if (/\b(?:german|deutsch)\b/.test(text)) languages.push("German");
  if (/\b(?:spanish|spanisch)\b/.test(text)) languages.push("Spanish");
  if (/\b(?:french|franzosisch)\b/.test(text)) languages.push("French");

  const gender: string[] = [];
  if (/\b(?:women|woman|female|frauen|frau)\b/.test(text)) {
    gender.push("Women-friendly");
  }
  if (/\b(?:queer|lgbtq|trans|non.?binary)\b/.test(text)) {
    gender.push("LGBTQIA+ friendly");
  }

  const eventFormats: string[] = [];
  if (/\b(?:workshop|class|kurs)\b/.test(text)) eventFormats.push("Workshop");
  if (/\b(?:conference|summit|konferenz)\b/.test(text)) {
    eventFormats.push("Conference");
  }
  if (/\b(?:networking|meetup|vernetzung)\b/.test(text)) {
    eventFormats.push("Networking");
  }
  if (/\b(?:open air|outdoor|draussen)\b/.test(text)) {
    eventFormats.push("Open air");
  }
  if (/\b(?:online|virtual|remote)\b/.test(text)) eventFormats.push("Online");

  const audiences: string[] = [];
  if (/\b(?:founders?|grunder)\b/.test(text)) audiences.push("Founders");
  if (/\byoung professionals?\b/.test(text)) {
    audiences.push("Young professionals");
  }
  if (/\b(?:family|families|kids|children|familie|kinder)\b/.test(text)) {
    audiences.push("Families");
  }
  if (/\b(?:students?|studierende)\b/.test(text)) audiences.push("Students");

  const locations = [
    "Hamburg",
    "Altona",
    "St. Pauli",
    "Schanze",
    "Ottensen",
    "HafenCity",
    "Bergedorf",
    "Eimsbüttel",
  ].filter((location) => text.includes(normalize(location)));

  const vibe: string[] = [];
  if (/\b(?:chill|relaxed|calm|entspannt)\b/.test(text)) vibe.push("Chill");
  if (/\b(?:lively|energetic|party|lebhaft)\b/.test(text)) vibe.push("Lively");
  if (/\b(?:creative|inspiring|kreativ|inspirierend)\b/.test(text)) {
    vibe.push("Creative");
  }

  const date = getDateIntent(text, now);

  return {
    originalQuery: query,
    eventTypes: unique(eventTypes),
    keywords,
    relatedKeywords,
    maxBudget,
    languages,
    gender,
    eventFormats,
    audiences,
    locations,
    vibe,
    datePreference: date.preference,
    dateRange: date.range,
    timePreference: date.time,
  };
};
