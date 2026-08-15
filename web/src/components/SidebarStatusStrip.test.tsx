import { describe, expect, it } from "vitest";

import { accountUsageLabel } from "@/lib/account-usage";

const snapshot = {
  available: true,
  details: [],
  fetched_at: "2026-08-15T00:00:00Z",
  plan: "Pro",
  provider: "openai-codex",
  rendered_lines: [],
  source: "codex",
  title: "Account limits",
  unavailable_reason: null,
  windows: [
    { detail: null, label: "5 hour", reset_at: null, used_percent: 25 },
  ],
};

describe("accountUsageLabel", () => {
  it("shows provider remaining percentage", () => {
    expect(accountUsageLabel(snapshot)).toBe("Codex 75%");
  });

  it("hides unavailable snapshots", () => {
    expect(accountUsageLabel({ ...snapshot, available: false })).toBe("");
  });
});
