/**
 * Product analytics — provider-agnostic.
 *
 * Events are queued in localStorage and forwarded to `window.dataLayer` when present
 * (GTM / Segment / Amplitude adapters can subscribe there). "First …" events and
 * retention milestones fire only once per install.
 */

export const AnalyticsEvent = {
  SignUpCompleted: 'Sign Up Completed',
  OnboardingCompleted: 'Onboarding Completed',
  FirstGoalCreated: 'First Goal Created',
  FirstAiPlanGenerated: 'First AI Plan Generated',
  FirstTaskCompleted: 'First Task Completed',
  FirstMatchViewed: 'First Match Viewed',
  ConnectionRequestSent: 'Connection Request Sent',
  FirstPartnerConnected: 'First Partner Connected',
  FirstTeamJoined: 'First Team Joined',
  FirstSharedGoalCreated: 'First Shared Goal Created',
  Day7Retention: 'Day 7 Retention',
  Day30Retention: 'Day 30 Retention',
} as const;

export type AnalyticsEventName = (typeof AnalyticsEvent)[keyof typeof AnalyticsEvent];

/** Every event except connection requests is a one-time milestone. */
const REPEATABLE = new Set<AnalyticsEventName>([AnalyticsEvent.ConnectionRequestSent]);

interface LoggedEvent {
  event: AnalyticsEventName;
  props?: Record<string, unknown>;
  ts: string;
}

interface AnalyticsState {
  firstOpenAt: string;
  fired: AnalyticsEventName[];
  queue: LoggedEvent[];
}

const STORAGE_KEY = 'growmate_analytics_v1';
const MAX_QUEUE = 200;
const DAY_MS = 24 * 60 * 60 * 1000;

const load = (): AnalyticsState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AnalyticsState;
  } catch {
    // corrupted storage — start fresh
  }
  return { firstOpenAt: new Date().toISOString(), fired: [], queue: [] };
};

const save = (state: AnalyticsState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full / private mode — analytics must never break the app
  }
};

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export const track = (event: AnalyticsEventName, props?: Record<string, unknown>) => {
  const state = load();
  if (!REPEATABLE.has(event) && state.fired.includes(event)) return;

  const entry: LoggedEvent = { event, props, ts: new Date().toISOString() };
  if (!REPEATABLE.has(event)) state.fired.push(event);
  state.queue = [...state.queue, entry].slice(-MAX_QUEUE);
  save(state);

  window.dataLayer?.push({ event, ...props });
  if ((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) {
    console.info('[analytics]', event, props ?? '');
  }
};

/** Call once on app start. Fires Day 7 / Day 30 retention when the user comes back. */
export const trackRetention = () => {
  const state = load();
  save(state); // persists firstOpenAt on the very first launch
  const days = Math.floor((Date.now() - new Date(state.firstOpenAt).getTime()) / DAY_MS);
  if (days >= 7) track(AnalyticsEvent.Day7Retention, { days });
  if (days >= 30) track(AnalyticsEvent.Day30Retention, { days });
};

export const getAnalyticsLog = (): LoggedEvent[] => load().queue;

