import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { api, type AccountUsageResponse, type StatusResponse } from "@/lib/api";
import { accountUsageLabel } from "@/lib/account-usage";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n";

/** Gateway + session summary for the System sidebar block (no separate strip chrome). */
const ACCOUNT_USAGE_REFRESH_MS = 15 * 60 * 1000;

export function SidebarStatusStrip({ status }: SidebarStatusStripProps) {
  const { t } = useI18n();
  const [accountUsage, setAccountUsage] =
    useState<AccountUsageResponse | null>(null);
  const [accountUsageRefreshing, setAccountUsageRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let generation = 0;

    const refresh = async () => {
      const requestGeneration = ++generation;
      setAccountUsageRefreshing(true);
      try {
        const snapshot = await api.getAccountUsage();
        if (!cancelled && requestGeneration === generation) {
          setAccountUsage(snapshot);
        }
      } catch {
        if (!cancelled && requestGeneration === generation) {
          setAccountUsage(null);
        }
      } finally {
        if (!cancelled && requestGeneration === generation) {
          setAccountUsageRefreshing(false);
        }
      }
    };

    const initial = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(
      () => void refresh(),
      ACCOUNT_USAGE_REFRESH_MS,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [status?.config_path]);

  const accountLabel = useMemo(
    () => accountUsageLabel(accountUsage),
    [accountUsage],
  );

  if (status === null) {
    return (
      <div className="px-5 py-1.5" aria-hidden>
        <div className="h-2 w-[80%] max-w-full animate-pulse rounded-sm bg-midground/10" />
      </div>
    );
  }

  const gw = gatewayLine(status, t);
  const { activeSessionsLabel, gatewayStatusLabel } = t.app;

  return (
    <Link
      to="/sessions"
      title={t.app.statusOverview}
      className={cn(
        "block text-left",
        "px-5 pb-2 pt-0.5",
        "text-text-secondary",
        "transition-colors hover:text-midground",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-midground/40",
        "focus-visible:ring-inset",
      )}
    >
      <div className="flex flex-col gap-1 font-sans text-xs leading-snug tracking-[0.08em]">
        <p className="break-words">
          <span className="text-text-tertiary">{gatewayStatusLabel}</span>{" "}
          <span className={cn("font-medium", gw.tone)}>{gw.label}</span>
        </p>

        {(accountLabel || accountUsageRefreshing) && (
          <p
            className="break-words"
            title={
              accountUsage?.rendered_lines.length
                ? accountUsage.rendered_lines.join("\n")
                : undefined
            }
          >
            <span className="text-text-tertiary">Account:</span>{" "}
            <span className="font-medium text-text-secondary">
              {accountUsageRefreshing ? "Checking…" : accountLabel}
            </span>
          </p>
        )}

        <p className="break-words">
          <span className="text-text-tertiary">{activeSessionsLabel}</span>{" "}
          <span className="tabular-nums text-text-secondary">
            {status.active_sessions}
          </span>
        </p>
      </div>
    </Link>
  );
}

export function gatewayLine(
  status: StatusResponse,
  t: ReturnType<typeof useI18n>["t"],
): { label: string; tone: string } {
  const g = t.app.gatewayStrip;
  const byState: Record<string, { label: string; tone: string }> = {
    running: { label: g.running, tone: "text-success" },
    starting: { label: g.starting, tone: "text-warning" },
    startup_failed: { label: g.failed, tone: "text-destructive" },
    stopped: { label: g.stopped, tone: "text-muted-foreground" },
  };
  if (status.gateway_state && byState[status.gateway_state]) {
    return byState[status.gateway_state];
  }
  return status.gateway_running
    ? { label: g.running, tone: "text-success" }
    : { label: g.off, tone: "text-muted-foreground" };
}

interface SidebarStatusStripProps {
  status: StatusResponse | null;
}
