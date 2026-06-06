import Papa from "papaparse";
import {
  EventRecord,
  EventType,
  SUPPORTED_EVENT_TYPES,
} from "@/types/events";

type RawEvent = Record<string, string | undefined>;

const TYPE_KEYWORDS: Record<EventType, string[]> = {
  Sport: [
    "sport",
    "football",
    "soccer",
    "running",
    "run club",
    "yoga",
    "kletter",
    "golf",
    "fitness",
  ],
  Social: [
    "social",
    "network",
    "meet",
    "community",
    "dating",
    "picknick",
    "talk",
    "quiz",
    "party",
    "austausch",
    "treffpunkt",
    "vernetzung",
  ],
  Educational: [
    "workshop",
    "course",
    "kurs",
    "discussion",
    "diskussion",
    "talk",
    "lecture",
    "führung",
    "seminar",
    "lernen",
    "coding",
  ],
  Professional: [
    "startup",
    "innovation",
    "summit",
    "founder",
    "business",
    "professional",
    "career",
    "coding",
    "unternehmen",
    "gründer",
    "vernetzung",
    "collaborate",
    "expert",
  ],
  Cultural: [
    "museum",
    "theater",
    "theatre",
    "exhibition",
    "ausstellung",
    "kunst",
    "film",
    "poetry",
    "architecture",
    "architektur",
    "performance",
    "oper",
  ],
  Music: [
    "music",
    "musik",
    "concert",
    "konzert",
    "jazz",
    "choir",
    "chor",
    "dj",
    "indie",
    "klang",
  ],
  Family: [
    "family",
    "familie",
    "familien",
    "kids",
    "kinder",
    "eltern",
    "playmobil",
    "puppentheater",
  ],
  Volunteering: [
    "volunteer",
    "volunteering",
    "ehrenamt",
    "help",
    "community service",
  ],
  "Food & Drink": [
    "food",
    "drink",
    "wine",
    "beer",
    "brew",
    "brau",
    "koch",
    "kulinar",
    "schokolade",
    "restaurant",
  ],
};

const clean = (value: unknown): string =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

const pick = (row: RawEvent, ...keys: string[]): string => {
  for (const key of keys) {
    const value = clean(row[key]);
    if (value) return value;
  }
  return "";
};

const toArray = (value: string): string[] =>
  value
    .split(/[,;|/]+/)
    .map(clean)
    .filter(Boolean)
    .filter((item, index, values) => values.indexOf(item) === index);

const normalizeSearchText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const normalizeDate = (value: string): string => {
  if (!value) return "";
  const isoMatch = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const europeanMatch = value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (europeanMatch) {
    const [, day, month, year] = europeanMatch;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? clean(value)
    : parsed.toISOString().slice(0, 10);
};

const normalizeTime = (value: string): string => {
  if (!value) return "";
  const match = value.match(/(\d{1,2})[:.]?(\d{2})?\s*(am|pm)?/i);
  if (!match) return clean(value);

  let hour = Number(match[1]);
  const minutes = match[2] ?? "00";
  const period = match[3]?.toLowerCase();
  if (period === "pm" && hour < 12) hour += 12;
  if (period === "am" && hour === 12) hour = 0;
  return `${String(hour).padStart(2, "0")}:${minutes}`;
};

const parseBoolean = (value: string): boolean =>
  ["true", "yes", "1", "free", "kostenlos"].includes(value.toLowerCase());

const parsePrice = (
  priceValue: string,
  budgetValue: string,
  freeValue: string,
): { price: number | null; label: string; isFree: boolean } => {
  const raw = priceValue || budgetValue;
  const explicitlyFree =
    parseBoolean(freeValue) || /\b(free|kostenlos|gratis)\b/i.test(raw);
  const number = raw.match(/(\d+(?:[.,]\d{1,2})?)/);
  const price = explicitlyFree ? 0 : number ? Number(number[1].replace(",", ".")) : null;

  if (explicitlyFree || price === 0) {
    return { price: 0, label: "Free", isFree: true };
  }
  if (price !== null) {
    return { price, label: `€${price.toFixed(price % 1 === 0 ? 0 : 2)}`, isFree: false };
  }
  return { price: null, label: clean(raw) || "Price not listed", isFree: false };
};

const normalizeLanguages = (value: string): string[] => {
  const text = normalizeSearchText(value);
  const languages: string[] = [];
  if (/\benglish\b|\benglisch\b/.test(text)) languages.push("English");
  if (/\bgerman\b|\bdeutsch\b/.test(text)) languages.push("German");
  if (/\bspanish\b|\bspanisch\b/.test(text)) languages.push("Spanish");
  if (/\bfrench\b|\bfranzosisch\b/.test(text)) languages.push("French");
  return languages.length ? languages : toArray(value);
};

const normalizeGender = (value: string): string[] => {
  const text = normalizeSearchText(value);
  const gender: string[] = [];
  if (/women|woman|female|frau|frauen/.test(text)) gender.push("Women-friendly");
  if (/queer|lgbtq|trans|non.?binary/.test(text)) gender.push("LGBTQIA+ friendly");
  if (/all|everyone|open|alle/.test(text)) gender.push("Open to all");
  return gender.length ? gender : toArray(value);
};

const normalizeFormats = (value: string, fullText: string): string[] => {
  const text = normalizeSearchText(`${value} ${fullText}`);
  const formats: string[] = [];
  if (/workshop|kurs|class/.test(text)) formats.push("Workshop");
  if (/conference|summit|konferenz/.test(text)) formats.push("Conference");
  if (/network|meetup|austausch|vernetzung/.test(text)) formats.push("Networking");
  if (/open air|outdoor|draussen|draußen/.test(text)) formats.push("Open air");
  if (/panel|discussion|diskussion|talk/.test(text)) formats.push("Talk");
  if (/online|virtual|remote/.test(text)) formats.push("Online");
  return formats.length ? formats : toArray(value);
};

const canonicalType = (value: string): EventType | null => {
  const normalized = normalizeSearchText(value).replace(/\s+/g, "");
  return (
    SUPPORTED_EVENT_TYPES.find(
      (type) => normalizeSearchText(type).replace(/\s+/g, "") === normalized,
    ) ?? null
  );
};

const inferTypes = (fullText: string, declared: string): EventType[] => {
  const text = normalizeSearchText(fullText);
  const inferred = SUPPORTED_EVENT_TYPES.filter((type) =>
    TYPE_KEYWORDS[type].some((keyword) => text.includes(normalizeSearchText(keyword))),
  );
  const declaredType = canonicalType(declared);

  if (declaredType && !inferred.includes(declaredType)) {
    inferred.unshift(declaredType);
  }
  return inferred.length ? inferred : [declaredType ?? "Cultural"];
};

const choosePrimaryType = (eventTypes: EventType[]): EventType => {
  const priority: EventType[] = [
    "Professional",
    "Educational",
    "Sport",
    "Family",
    "Food & Drink",
    "Volunteering",
    "Social",
    "Cultural",
    "Music",
  ];
  return priority.find((type) => eventTypes.includes(type)) ?? eventTypes[0];
};

export const normalizeEvent = (row: RawEvent, index: number): EventRecord => {
  const title = pick(row, "title", "name", "event_name") || `Untitled event ${index + 1}`;
  const description = pick(row, "description", "details", "summary");
  const declaredType = pick(row, "event_type", "type");
  const categoryValue = pick(row, "category", "categories");
  const audienceValue = pick(row, "audience", "audiences");
  const tagsValue = pick(row, "tags");
  const keywordsValue = pick(row, "keywords");
  const vibeValue = pick(row, "vibe", "mood", "energy");
  const fullText = [
    title,
    description,
    declaredType,
    categoryValue,
    audienceValue,
    tagsValue,
    keywordsValue,
    vibeValue,
  ].join(" ");
  const eventTypes = inferTypes(fullText, declaredType);
  const price = parsePrice(
    pick(row, "price"),
    pick(row, "budget"),
    pick(row, "is_free", "free"),
  );

  return {
    id: pick(row, "event_id", "id") || String(index + 1),
    title,
    description: description || "No description is available for this event yet.",
    eventType: choosePrimaryType(eventTypes),
    eventTypes,
    categories: toArray(categoryValue),
    date: normalizeDate(pick(row, "date", "start_date")),
    endDate: normalizeDate(pick(row, "end_date")),
    time: normalizeTime(pick(row, "time", "start_time")),
    location: pick(row, "location", "venue", "city") || "Hamburg",
    address: pick(row, "address"),
    distance: pick(row, "distance"),
    price: price.price,
    priceLabel: price.label,
    isFree: price.isFree,
    languages: normalizeLanguages(pick(row, "language", "languages")),
    gender: normalizeGender(pick(row, "gender", "gender_preference")),
    eventFormats: normalizeFormats(pick(row, "event_format", "format"), fullText),
    audiences: toArray(audienceValue),
    tags: toArray(tagsValue),
    keywords: toArray(keywordsValue),
    vibe: toArray(vibeValue),
    organizer: pick(row, "organizer"),
    eventUrl: pick(row, "event_url", "url", "link"),
    source: pick(row, "source"),
  };
};

const fetchCsv = async (source: string): Promise<string> => {
  const response = await fetch(source, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not load ${source}`);
  return response.text();
};

export const loadEvents = async (
  source = "/events_db_1.csv",
): Promise<EventRecord[]> => {
  let csvText: string;

  try {
    csvText = await fetchCsv(source);
  } catch {
    if (source !== "/events_db_1.csv") {
      throw new Error("EVENT_DATABASE_NOT_FOUND");
    }
    try {
      csvText = await fetchCsv("/events_db.csv");
    } catch {
      throw new Error("EVENT_DATABASE_NOT_FOUND");
    }
  }

  const csvLines = csvText.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (
    csvLines[0] &&
    !csvLines[0].includes(";") &&
    !csvLines[0].includes(",") &&
    csvLines[1]?.includes(";")
  ) {
    csvLines.shift();
  }

  const header = csvLines[0] ?? "";
  const delimiter = header.includes(";") ? ";" : ",";
  const parsed = Papa.parse<RawEvent>(csvLines.join("\n"), {
    header: true,
    skipEmptyLines: "greedy",
    delimiter,
    transformHeader: (header) => header.trim().toLowerCase(),
    transform: (value) => value.trim(),
  });

  const events = parsed.data
    .filter((row) => Object.values(row).some((value) => clean(value)))
    .map(normalizeEvent);

  if (!events.length) throw new Error("EVENT_DATABASE_NOT_FOUND");
  return events;
};
