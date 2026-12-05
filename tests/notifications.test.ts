import { describe, expect, it, vi } from "vitest";
import { CHANNELS, notify, type NotificationChannel } from "@/lib/notifications";

describe("notifications", () => {
  it("only the staff board is active; SMS and Messenger stay off", () => {
    const active = CHANNELS.filter((c) => c.disabledReason() === null).map((c) => c.id);
    expect(active).toEqual(["staff-board"]);
  });

  it("keeps SMS off even when its flag is set, because no provider is installed", () => {
    vi.stubEnv("NOTIFY_SMS_ENABLED", "true");
    const sms = CHANNELS.find((c) => c.id === "sms")!;
    expect(sms.disabledReason()).toMatch(/no provider/);
    vi.unstubAllEnvs();
  });

  it("never throws when a channel fails, and skips channels that are off", async () => {
    const failing: NotificationChannel = { id: "broken", disabledReason: () => null, send: async () => Promise.reject(new Error("down")) };
    const off: NotificationChannel = { id: "off", disabledReason: () => "off", send: vi.fn() };
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await notify({ type: "order_status", orderId: "x", status: "ready" }, [failing, off]);
    expect(res.sent).toEqual(["broken"]);
    expect(off.send).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
