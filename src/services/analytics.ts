/**
 * Product analytics, sent to our own API (server/analytics.ts), no third party.
 *
 * Events wait in localStorage and go out in small batches once the person is signed in;
 * without internet they stay for the next start. Props are short codes for counting, never
 * what people wrote. "First …" milestones fire once per install, the rest each time.
 */

import { Capacitor } from '@capacitor/core';
import { callApi } from './firebase';

export const AnalyticsEvent = {
  AppOpened: 'app_open',
  SignUpCompleted: 'sign_up',
  GoalSetupDone: 'goal_setup_done',
  GoalPostCreated: 'goal_post_created',
  FirstTaskCreated: 'task_created',
  FirstTaskCompleted: 'task_completed',
  AiPlanGenerated: 'ai_plan',
  FirstMatchViewed: 'match_viewed',
  ConnectionRequestSent: 'request_sent',
  PartnerConnected: 'partner_connected',
  CheckInDone: 'checkin',
  TeamJoined: 'team_joined',
} as const;

export type AnalyticsEventName = (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];
type Props = Record<string, string | number | boolean>;

/** Once per install; everything else counts each time. */
const ONCE = new Set<AnalyticsEventName>([
  AnalyticsEvent.SignUpCompleted,
  AnalyticsEvent.FirstTaskCreated,
  AnalyticsEvent.FirstTaskCompleted,
  AnalyticsEvent.FirstMatchViewed,
]);

interface LoggedEvent {
  name: AnalyticsEventName;
  props?: Props;
  at: string;
}

interface AnalyticsState {
  fired: AnalyticsEventName[];
  /** Waiting for the server. */
  outbox: LoggedEvent[];
  /** The last few, for the in-app log. */
  recent: LoggedEvent[];
  /** Day of the last app_open. */
  openedOn?: string;
}

const STORAGE_KEY = 'growmate_analytics_v2';
const MAX_OUTBOX = 300;
const BATCH = 50;

const load = (): AnalyticsState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<AnalyticsState>;
      return { fired: s.fired || [], outbox: s.outbox || [], recent: s.recent || [], openedOn: s.openedOn };
    }
  } catch {
    // corrupted storage: start fresh
  }
  return { fired: [], outbox: [], recent: [] };
};

const save = (state: AnalyticsState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full / private mode: analytics must never break the app
  }
};

/** How events reach the server; set by the app once it can call the API (AppContext). */
type Sender = (events: LoggedEvent[]) => Promise<void>;
let sender: Sender | null = null;
let flushing = false;
let timer: number | undefined;

export const setAnalyticsSender = (send: Sender | null) => {
  sender = send;
  if (send) void flushAnalytics();
};

export async function flushAnalytics(): Promise<void> {
  if (!sender || flushing) return;
  flushing = true;
  try {
    for (;;) {
      const batch = load().outbox.slice(0, BATCH);
      if (!batch.length) return;
      await sender(batch);
      const state = load();
      // Only what was sent: events tracked meanwhile stay.
      state.outbox = state.outbox.filter((e) => !batch.some((b) => b.at === e.at && b.name === e.name));
      save(state);
    }
  } catch {
    // offline or signed out: the events wait for the next try
  } finally {
    flushing = false;
  }
}

let lang = 'uz';
const sendToApi: Sender = async (events) => {
  await callApi('/api/events', { events, v: __APP_VERSION__, lang, platform: Capacitor.getPlatform() });
};

/** On while signed in and online; the language goes with each batch. */
export const enableAnalytics = (on: boolean, language?: string) => {
  if (language) lang = language;
  setAnalyticsSender(on ? sendToApi : null);
};

const scheduleFlush = () => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void flushAnalytics(), 3000);
};

export const track = (name: AnalyticsEventName, props?: Props) => {
  const state = load();
  if (ONCE.has(name)) {
    if (state.fired.includes(name)) return;
    state.fired.push(name);
  }
  const entry: LoggedEvent = { name, ...(props ? { props } : {}), at: new Date().toISOString() };
  state.outbox = [...state.outbox, entry].slice(-MAX_OUTBOX);
  state.recent = [...state.recent, entry].slice(-20);
  save(state);
  scheduleFlush();
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) {
    console.info('[analytics]', name, props ?? '');
  }
};

/** The day in Tashkent, as the server counts days. */
const tashkentDay = () => new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);

/** Call on start and whenever the app comes back to the screen: one app_open a day. */
export const trackAppOpen = () => {
  const day = tashkentDay();
  const state = load();
  if (state.openedOn === day) return;
  state.openedOn = day;
  save(state);
  track(AnalyticsEvent.AppOpened);
};

export const getAnalyticsLog = (): { event: string; ts: string }[] =>
  load().recent.map((e) => ({ event: e.name, ts: e.at }));
