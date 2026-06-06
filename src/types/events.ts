export const SUPPORTED_EVENT_TYPES = [
  "Sport",
  "Social",
  "Educational",
  "Professional",
  "Cultural",
  "Music",
  "Family",
  "Volunteering",
  "Food & Drink",
] as const;

export type EventType = (typeof SUPPORTED_EVENT_TYPES)[number];

export interface EventRecord {
  id: string;
  title: string;
  description: string;
  eventType: EventType;
  eventTypes: EventType[];
  categories: string[];
  date: string;
  endDate: string;
  time: string;
  location: string;
  address: string;
  distance: string;
  price: number | null;
  priceLabel: string;
  isFree: boolean;
  languages: string[];
  gender: string[];
  eventFormats: string[];
  audiences: string[];
  tags: string[];
  keywords: string[];
  vibe: string[];
  organizer: string;
  eventUrl: string;
  source: string;
}

export type DatePreference =
  | "today"
  | "tonight"
  | "tomorrow"
  | "this-week"
  | "weekend"
  | "this-month"
  | "next-month"
  | "specific-date"
  | "specific-month"
  | null;

export interface EventIntent {
  originalQuery: string;
  eventTypes: EventType[];
  keywords: string[];
  relatedKeywords: string[];
  maxBudget: number | null;
  languages: string[];
  gender: string[];
  eventFormats: string[];
  audiences: string[];
  locations: string[];
  vibe: string[];
  datePreference: DatePreference;
  dateRange: { start: string; end: string } | null;
  timePreference: "morning" | "afternoon" | "evening" | null;
}

export interface EventMatch {
  event: EventRecord;
  score: number;
  explanation: string;
}
