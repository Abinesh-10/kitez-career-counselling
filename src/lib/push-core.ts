/** The parts of phone alerts that need no network or database, so they can be tested alone. */

export type Alert = {
  title: string;
  body: string;
  /** Where the app opens when the alert is tapped, e.g. { screen: "enquiries" }. */
  data?: Record<string, string>;
};

/** One Firebase Cloud Messaging (v1) message for one phone. */
export function buildMessage(token: string, alert: Alert) {
  return {
    message: {
      token,
      notification: { title: alert.title.slice(0, 100), body: alert.body.slice(0, 240) },
      data: alert.data ?? {},
      android: {
        priority: "HIGH",
        notification: { channel_id: "alerts", sound: "default", color: "#0e4a4d" },
      },
    },
  };
}

/** True when Firebase says this phone will never receive alerts again (app removed, token replaced). */
export function isDeadToken(status: number, body: unknown): boolean {
  if (status === 404) return true;
  const error = (body as { error?: { status?: string; details?: { errorCode?: string }[] } } | null)?.error;
  return error?.details?.some((d) => d.errorCode === "UNREGISTERED") === true || error?.status === "NOT_FOUND";
}
