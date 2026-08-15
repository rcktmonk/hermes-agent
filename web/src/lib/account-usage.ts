import type { AccountUsageResponse } from "@/lib/api";

export function accountUsageLabel(
  snapshot: AccountUsageResponse | null | undefined,
): string {
  if (!snapshot?.available) return "";
  const window = snapshot.windows.find(
    (item) => typeof item.used_percent === "number",
  );
  if (!window || typeof window.used_percent !== "number") return "";
  const remaining = Math.max(
    0,
    Math.min(100, Math.round(100 - window.used_percent)),
  );
  const provider =
    snapshot.provider === "openai-codex" ? "Codex" : snapshot.provider;
  return `${provider} ${remaining}%`;
}
