/** The parts of phone alerts that need no network or database, so they can be tested alone. */

export type Alert = {
  title: string;
  body: string;
  /** Where the app opens when the alert is tapped, e.g. { screen: "enquiries" }. */
  data?: Record<string, string>;
};

export type ExpoMessage = { to: string; title: string; body: string; sound: "default"; channelId: string; data: Record<string, string> };

/** One message per phone. */
export function buildMessages(tokens: string[], alert: Alert): ExpoMessage[] {
  return tokens.map((to) => ({
    to,
    title: alert.title.slice(0, 100),
    body: alert.body.slice(0, 240),
    sound: "default",
    channelId: "alerts",
    data: alert.data ?? {},
  }));
}

/** Tokens Expo says will never work again (app removed, signed out): worth deleting. */
export function deadTokens(tokens: string[], tickets: unknown): string[] {
  if (!Array.isArray(tickets)) return [];
  return tickets.flatMap((t, i) => {
    const ticket = t as { status?: string; details?: { error?: string } } | null;
    return ticket?.status === "error" && ticket.details?.error === "DeviceNotRegistered" && tokens[i] ? [tokens[i]] : [];
  });
}
