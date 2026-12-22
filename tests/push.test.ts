import { describe, expect, it } from "vitest";
import { buildMessage, isDeadToken } from "../src/lib/push-core";

describe("phone alerts", () => {
  it("builds a high-priority Firebase message for the alerts channel and trims long text", () => {
    const { message } = buildMessage("tok", { title: "t".repeat(300), body: "b".repeat(500), data: { screen: "enquiries" } });
    expect(message.token).toBe("tok");
    expect(message.notification.title).toHaveLength(100);
    expect(message.notification.body).toHaveLength(240);
    expect(message.data).toEqual({ screen: "enquiries" });
    expect(message.android).toMatchObject({ priority: "HIGH", notification: { channel_id: "alerts" } });
  });

  it("sends an empty data object when the alert has none (Firebase rejects undefined)", () => {
    expect(buildMessage("tok", { title: "x", body: "y" }).message.data).toEqual({});
  });

  it("treats only an unregistered phone as gone", () => {
    expect(isDeadToken(404, null)).toBe(true);
    expect(isDeadToken(404, { error: { status: "NOT_FOUND" } })).toBe(true);
    expect(isDeadToken(400, { error: { status: "NOT_FOUND" } })).toBe(true);
    expect(isDeadToken(400, { error: { details: [{ errorCode: "UNREGISTERED" }] } })).toBe(true);
    expect(isDeadToken(500, { error: { status: "INTERNAL" } })).toBe(false);
    expect(isDeadToken(429, null)).toBe(false);
    expect(isDeadToken(403, undefined)).toBe(false);
  });
});
