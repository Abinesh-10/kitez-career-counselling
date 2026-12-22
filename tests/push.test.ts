import { describe, expect, it } from "vitest";
import { buildMessages, deadTokens } from "../src/lib/push-core";

describe("phone alerts", () => {
  it("makes one message per phone and trims long text", () => {
    const messages = buildMessages(["ExponentPushToken[a]", "ExponentPushToken[b]"], {
      title: "t".repeat(300), body: "b".repeat(500), data: { screen: "enquiries" },
    });
    expect(messages).toHaveLength(2);
    expect(messages[0]).toMatchObject({ to: "ExponentPushToken[a]", sound: "default", channelId: "alerts", data: { screen: "enquiries" } });
    expect(messages[0].title).toHaveLength(100);
    expect(messages[0].body).toHaveLength(240);
  });

  it("sends nothing when no phone is signed in", () => {
    expect(buildMessages([], { title: "x", body: "y" })).toEqual([]);
  });

  it("finds only phones Expo says are gone", () => {
    const tokens = ["a", "b", "c"];
    const tickets = [
      { status: "ok", id: "1" },
      { status: "error", details: { error: "DeviceNotRegistered" } },
      { status: "error", details: { error: "MessageRateExceeded" } },
    ];
    expect(deadTokens(tokens, tickets)).toEqual(["b"]);
  });

  it("copes with an unexpected answer", () => {
    expect(deadTokens(["a"], undefined)).toEqual([]);
    expect(deadTokens(["a"], { error: "boom" })).toEqual([]);
    expect(deadTokens(["a"], [null])).toEqual([]);
  });
});
