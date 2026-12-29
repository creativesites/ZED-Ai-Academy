import type { AppConfig, T } from "./contract";
import { activeGateway } from "@/lib/payments/gateway";

/** Raise this only when an older app would lose or damage someone's work. */
const MIN_APP_VERSION = "0.1.0";

export function getConfig(channel?: string): T<typeof AppConfig> {
  return {
    minVersion: MIN_APP_VERSION,
    // Google and Apple have their own rules for selling courses, so the store versions sell nothing.
    selling: channel === "direct",
    gateway: activeGateway() !== null,
    liveClass: false,
  };
}
