"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Check,
  Copy,
  Code2,
  ExternalLink,
  HeartPulse,
  Link2,
  Mail,
  Send,
  Target,
  Trash2,
  Plus,
} from "lucide-react";
import { useAuth } from "@/lib/hooks/use-auth";
import * as api from "@/lib/api";

type Tab = "alerts" | "uptime" | "goals" | "share" | "setup";
const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
  { key: "alerts", label: "Reports & alerts", icon: Bell },
  { key: "uptime", label: "Uptime", icon: HeartPulse },
  { key: "goals", label: "Goals", icon: Target },
  { key: "share", label: "Public link", icon: Link2 },
  { key: "setup", label: "Tracking setup", icon: Code2 },
];

const inputStyle = {
  background: "var(--bg-surface)",
  border: "1px solid var(--border-subtle)",
  color: "var(--text-primary)",
};

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex items-start gap-3 py-3 cursor-pointer">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative w-10 h-6 rounded-full flex-shrink-0 transition-colors cursor-pointer mt-0.5"
        style={{ background: checked ? "var(--accent)" : "var(--border-default)" }}
      >
        <span
          className="absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all"
          style={{ left: checked ? "18px" : "2px" }}
        />
      </button>
      <span>
        <span className="block text-sm font-medium" style={{ color: "var(--text-primary)" }}>{label}</span>
        <span className="block text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{hint}</span>
      </span>
    </label>
  );
}

function Button({ children, onClick, disabled, variant = "primary" }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "ghost" | "danger" }) {
  const styles = {
    primary: { background: "var(--accent)", color: "#fff" },
    ghost: { background: "var(--bg-surface)", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" },
    danger: { background: "var(--danger-muted)", color: "var(--danger)" },
  }[variant];
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 hover:brightness-110"
      style={styles}
    >
      {children}
    </button>
  );
}

function useCopy() {
  const [copied, setCopied] = useState("");
  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(""), 2000);
  };
  return { copied, copy };
}

function AlertsTab({ siteId, token }: { siteId: string; token: () => Promise<string> }) {
  const [s, setS] = useState<api.SiteSettings | null>(null);
  const [emailDraft, setEmailDraft] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    token()
      .then((t) => api.getSiteSettings(t, siteId))
      .then((r) => {
        setS(r.settings);
        setEmailDraft(r.settings.email ?? "");
      })
      .catch(() => setMsg("Couldn't load settings. Make sure the latest tracker is deployed."));
  }, [siteId, token]);

  const save = async (patch: Parameters<typeof api.updateSiteSettings>[2]) => {
    setBusy(true);
    setMsg("");
    try {
      const r = await api.updateSiteSettings(await token(), siteId, patch);
      setS(r.settings);
      setMsg("Saved");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setBusy(true);
    setMsg("");
    try {
      const r = await api.sendTestReport(await token(), siteId);
      setMsg(`Report sent to ${r.sentTo}`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setBusy(false);
    }
  };

  const hours = useMemo(
    () =>
      Array.from({ length: 24 }, (_, h) => ({
        h,
        label: new Date(Date.UTC(2026, 0, 5, h)).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
      })),
    [],
  );

  if (!s) return <div className="skeleton h-64 rounded-2xl">{msg && <p className="p-5 text-sm" style={{ color: "var(--danger)" }}>{msg}</p>}</div>;

  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4" style={{ color: "var(--accent)" }} />
          <h3 className="text-sm font-semibold">Email digest</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(["off", "daily", "weekly"] as const).map((f) => (
            <button
              key={f}
              onClick={() => save({ reportFrequency: f })}
              disabled={busy}
              className="p-3 rounded-xl text-left cursor-pointer transition-all"
              style={{
                background: s.reportFrequency === f ? "var(--accent-muted)" : "var(--bg-surface)",
                border: `1px solid ${s.reportFrequency === f ? "var(--accent)" : "var(--border-subtle)"}`,
              }}
            >
              <span className="block text-sm font-semibold capitalize">{f === "off" ? "Off" : f}</span>
              <span className="block text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                {f === "off" ? "No digest emails" : f === "daily" ? "Yesterday's numbers every morning" : "Last week's numbers every Monday"}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <label className="flex-1">
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Send to</span>
            <input
              type="email"
              value={emailDraft}
              placeholder={s.effectiveEmail ?? "you@example.com"}
              onChange={(e) => setEmailDraft(e.target.value)}
              className="mt-1 w-full h-10 px-3 rounded-lg text-sm outline-none"
              style={inputStyle}
            />
          </label>
          <label>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>Delivery time (your time)</span>
            <select
              value={s.reportHourUtc}
              onChange={(e) => save({ reportHourUtc: Number(e.target.value) })}
              className="mt-1 w-full sm:w-40 h-10 px-3 rounded-lg text-sm outline-none cursor-pointer"
              style={inputStyle}
            >
              {hours.map((o) => (
                <option key={o.h} value={o.h}>{o.label}</option>
              ))}
            </select>
          </label>
          <Button onClick={() => save({ email: emailDraft })} disabled={busy || emailDraft === (s.email ?? "")}>Save email</Button>
        </div>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Leave the address empty to use your account email{s.effectiveEmail ? ` (${s.effectiveEmail})` : ""}.
          {s.lastReportAt && ` Last report sent ${new Date(s.lastReportAt).toLocaleString()}.`}
        </p>
        <Button variant="ghost" onClick={test} disabled={busy}>
          <Send className="w-3.5 h-3.5" /> Send me a report now
        </Button>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 mb-1">
          <Bell className="w-4 h-4" style={{ color: "var(--accent)" }} />
          <h3 className="text-sm font-semibold">Smart alerts</h3>
        </div>
        <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
          <Toggle
            checked={s.spikeAlerts}
            onChange={(v) => save({ spikeAlerts: v })}
            label="Traffic spikes"
            hint="Email me when an hour brings 4× my usual traffic (at least 30 views), with the pages and sources behind it."
          />
          <Toggle
            checked={s.dropAlerts}
            onChange={(v) => save({ dropAlerts: v })}
            label="Tracking stopped"
            hint="Email me if a normally busy site records zero pageviews for 24 hours, which usually means the script broke."
          />
        </div>
      </div>
      {msg && <p className="text-sm" style={{ color: msg === "Saved" || msg.startsWith("Report sent") ? "var(--success)" : "var(--danger)" }}>{msg}</p>}
    </div>
  );
}

function UptimeTab({ siteId, domain, token }: { siteId: string; domain: string; token: () => Promise<string> }) {
  const [s, setS] = useState<api.SiteSettings | null>(null);
  const [mon, setMon] = useState<api.Monitoring | null>(null);
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const t = await token();
      const [a, b] = await Promise.all([api.getSiteSettings(t, siteId), api.getMonitoring(t, siteId)]);
      setS(a.settings);
      setUrl(a.settings.uptimeUrl ?? "");
      setMon(b);
    } catch {
      setMsg("Couldn't load uptime data. Make sure the latest tracker is deployed.");
    }
  }, [siteId, token]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const save = async (patch: Parameters<typeof api.updateSiteSettings>[2]) => {
    setMsg("");
    try {
      const r = await api.updateSiteSettings(await token(), siteId, patch);
      setS(r.settings);
      setMsg("Saved");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
  };

  if (!s || !mon) return <div className="skeleton h-64 rounded-2xl">{msg && <p className="p-5 text-sm" style={{ color: "var(--danger)" }}>{msg}</p>}</div>;
  const u = mon.uptime;
  const statusColor = u.status === "up" ? "var(--success)" : u.status === "down" ? "var(--danger)" : "var(--text-muted)";

  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-3">
        <Toggle
          checked={s.uptimeEnabled}
          onChange={(v) => save({ uptimeEnabled: v })}
          label="Monitor this site every 10 minutes"
          hint="We email you when it fails two checks in a row and again when it recovers. Free, running on your Cloudflare Worker."
        />
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <label className="flex-1">
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>URL to check</span>
            <input
              value={url}
              placeholder={`https://${domain}`}
              onChange={(e) => setUrl(e.target.value)}
              className="mt-1 w-full h-10 px-3 rounded-lg text-sm outline-none"
              style={inputStyle}
            />
          </label>
          <Button onClick={() => save({ uptimeUrl: url })} disabled={url === (s.uptimeUrl ?? "")}>Save URL</Button>
        </div>
        {msg && <p className="text-sm" style={{ color: msg === "Saved" ? "var(--success)" : "var(--danger)" }}>{msg}</p>}
      </div>

      {u.enabled && (
        <div className="card p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Status</p>
              <p className="text-lg font-bold capitalize flex items-center gap-2" style={{ color: statusColor }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: statusColor }} />
                {u.status === "unknown" ? "Waiting" : u.status}
              </p>
            </div>
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Uptime (7 days)</p>
              <p className="text-lg font-bold">{u.uptime7d != null ? `${u.uptime7d.toFixed(2)}%` : "—"}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Avg response</p>
              <p className="text-lg font-bold">{u.avgMs7d != null ? `${Math.round(u.avgMs7d)} ms` : "—"}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Last check</p>
              <p className="text-sm font-semibold mt-1">{u.lastCheckedAt ? new Date(u.lastCheckedAt).toLocaleTimeString() : "within 10 min"}</p>
            </div>
          </div>
          {u.checks.length > 0 && (
            <div>
              <p className="text-xs mb-2" style={{ color: "var(--text-muted)" }}>Last {u.checks.length} checks</p>
              <div className="flex gap-[2px] h-8 items-end">
                {u.checks.map((c) => (
                  <div
                    key={c.checked_at}
                    title={`${new Date(c.checked_at).toLocaleString()} · ${c.ok ? "up" : "down"} · ${c.status || "timeout"} · ${c.ms} ms`}
                    className="flex-1 rounded-sm min-w-[2px]"
                    style={{ height: c.ok ? "100%" : "60%", background: c.ok ? "var(--success)" : "var(--danger)", opacity: c.ok ? 0.75 : 1 }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-3">Alert history</h3>
        {mon.alerts.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>No alerts yet. That&apos;s a good thing.</p>
        ) : (
          <ul className="space-y-2">
            {mon.alerts.map((a, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="text-xs w-36 flex-shrink-0" style={{ color: "var(--text-muted)" }}>{new Date(a.created_at).toLocaleString()}</span>
                <span className="text-xs font-semibold uppercase px-1.5 rounded" style={{ background: "var(--bg-surface)", color: "var(--accent)" }}>{a.kind}</span>
                <span style={{ color: "var(--text-secondary)" }}>{a.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function GoalsTab({ siteId, token }: { siteId: string; token: () => Promise<string> }) {
  const [goals, setGoals] = useState<api.GoalStat[]>([]);
  const [kind, setKind] = useState<"event" | "path">("event");
  const [name, setName] = useState("");
  const [match, setMatch] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const to = new Date().toISOString().slice(0, 10);
      const from = new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);
      const r = await api.getGoals(await token(), siteId, from, to);
      setGoals(r.goals);
    } catch {
      setMsg("Couldn't load goals. Make sure the latest tracker is deployed.");
    }
  }, [siteId, token]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const add = async () => {
    setMsg("");
    try {
      await api.createGoal(await token(), siteId, { name: name || match, kind, match });
      setName("");
      setMatch("");
      load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed to add goal");
    }
  };

  const remove = async (id: number) => {
    await api.deleteGoal(await token(), siteId, id);
    setGoals((g) => g.filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-3">
        <h3 className="text-sm font-semibold">Add a goal</h3>
        <div className="flex gap-2">
          {(["event", "path"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setKind(k)}
              className="text-xs font-semibold px-3 h-8 rounded-lg cursor-pointer"
              style={{ background: kind === k ? "var(--accent)" : "var(--bg-surface)", color: kind === k ? "#fff" : "var(--text-secondary)" }}
            >
              {k === "event" ? "Custom event" : "Page visit"}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={match}
            onChange={(e) => setMatch(e.target.value)}
            placeholder={kind === "event" ? "Event name, e.g. Signup" : "Path, e.g. /thank-you or /blog/*"}
            className="flex-1 h-10 px-3 rounded-lg text-sm outline-none"
            style={inputStyle}
          />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Display name (optional)"
            className="flex-1 h-10 px-3 rounded-lg text-sm outline-none"
            style={inputStyle}
          />
          <Button onClick={add} disabled={!match.trim()}>
            <Plus className="w-3.5 h-3.5" /> Add
          </Button>
        </div>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Conversion rate is the share of unique visitors who completed the goal. Use <code>*</code> as a wildcard in paths.
        </p>
        {msg && <p className="text-sm" style={{ color: "var(--danger)" }}>{msg}</p>}
      </div>
      <div className="card p-5">
        <h3 className="text-sm font-semibold mb-3">Your goals · last 30 days</h3>
        {goals.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>No goals yet.</p>
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
            {goals.map((g) => (
              <li key={g.id} className="flex items-center gap-3 py-3">
                <Target className="w-4 h-4 flex-shrink-0" style={{ color: "var(--accent)" }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{g.name}</p>
                  <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>{g.kind === "event" ? "Event" : "Page"} · {g.match}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold" style={{ color: "var(--success)" }}>{g.rate.toFixed(1)}%</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>{g.conversions.toLocaleString()} visitors</p>
                </div>
                <button onClick={() => remove(g.id)} className="p-2 rounded-lg cursor-pointer hover:bg-white/5" aria-label={`Delete ${g.name}`}>
                  <Trash2 className="w-4 h-4" style={{ color: "var(--danger)" }} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ShareTab({ siteId, token }: { siteId: string; token: () => Promise<string> }) {
  const [shares, setShares] = useState<api.ShareLink[]>([]);
  const [msg, setMsg] = useState("");
  const { copied, copy } = useCopy();
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  useEffect(() => {
    token()
      .then((t) => api.listShares(t, siteId))
      .then((r) => setShares(r.shares))
      .catch(() => setMsg("Couldn't load links. Make sure the latest tracker is deployed."));
  }, [siteId, token]);

  const create = async () => {
    const r = await api.createShare(await token(), siteId);
    setShares((s) => [r.share, ...s]);
  };
  const revoke = async (t: string) => {
    if (!confirm("Revoke this link? Anyone using it loses access immediately.")) return;
    await api.deleteShare(await token(), siteId, t);
    setShares((s) => s.filter((x) => x.token !== t));
  };

  return (
    <div className="card p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold">Public dashboard links</h3>
        <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
          Anyone with a link sees a read-only dashboard for this site: traffic, pages, sources, locations, devices, campaigns, events and goals. IP addresses, visitor logs and settings stay private.
        </p>
      </div>
      <Button onClick={create}>
        <Plus className="w-3.5 h-3.5" /> Create link
      </Button>
      {msg && <p className="text-sm" style={{ color: "var(--danger)" }}>{msg}</p>}
      <ul className="space-y-2">
        {shares.map((s) => {
          const url = `${origin}/share/${s.token}`;
          return (
            <li key={s.token} className="flex items-center gap-2 p-3 rounded-lg" style={{ background: "var(--bg-surface)" }}>
              <code className="text-xs flex-1 truncate" style={{ color: "var(--accent)" }}>{url}</code>
              <button onClick={() => copy(url, s.token)} className="p-1.5 rounded cursor-pointer hover:bg-white/10" aria-label="Copy link">
                {copied === s.token ? <Check className="w-4 h-4" style={{ color: "var(--success)" }} /> : <Copy className="w-4 h-4" style={{ color: "var(--text-muted)" }} />}
              </button>
              <a href={url} target="_blank" rel="noreferrer" className="p-1.5 rounded hover:bg-white/10" aria-label="Open link">
                <ExternalLink className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
              </a>
              <button onClick={() => revoke(s.token)} className="p-1.5 rounded cursor-pointer hover:bg-white/10" aria-label="Revoke link">
                <Trash2 className="w-4 h-4" style={{ color: "var(--danger)" }} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function OwnVisitsCard({ siteId, domain, token }: { siteId: string; domain: string; token: () => Promise<string> }) {
  const [on, setOn] = useState<boolean | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    token()
      .then((t) => api.getSiteSettings(t, siteId))
      .then((r) => setOn(r.settings.excludeOwner !== false))
      .catch(() => setMsg("Couldn't load this setting."));
  }, [siteId, token]);

  const toggle = async (v: boolean) => {
    setOn(v);
    setMsg("");
    try {
      const r = await api.updateSiteSettings(await token(), siteId, { excludeOwner: v });
      setOn(r.settings.excludeOwner !== false);
      setMsg("Saved");
    } catch (e) {
      setOn(!v);
      setMsg(e instanceof Error ? e.message : "Save failed");
    }
  };

  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold">Your own visits</h3>
      {on !== null && (
        <Toggle
          checked={on}
          onChange={toggle}
          label="Don't count my own visits"
          hint="Visits from any network you've opened this dashboard on in the last 7 days are skipped, and that browser stays skipped after your IP changes. Turn off to count everything again, including past visits we hid."
        />
      )}
      <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
        On a phone or another browser you haven&apos;t used the dashboard on? Open{" "}
        <a className="underline" style={{ color: "var(--accent)" }} href={`https://${domain}/?traco_ignore=1`} target="_blank" rel="noreferrer">
          {domain}/?traco_ignore=1
        </a>{" "}
        once in it. Visit <code>?traco_ignore=0</code> to undo.
      </p>
      {msg && <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>{msg}</p>}
    </div>
  );
}

function SetupTab({ siteId, domain, token }: { siteId: string; domain: string; token: () => Promise<string> }) {
  const { copied, copy } = useCopy();
  const snippets = [
    { id: "embed", title: "1. Add the script to every page's <head>", code: `<script defer src="${api.API_BASE}/js/v/${siteId}"></script>` },
    {
      id: "events",
      title: "2. Track custom events (optional)",
      code: `<!-- queue events fired before the script loads -->\n<script>window.traco=window.traco||function(){(traco.q=traco.q||[]).push(arguments)}</script>\n\n<script>\n  traco("Signup", { plan: "pro" });     // up to 3 properties\n  traco("Purchase", { value: 49 });     // "value" is summed in reports\n</script>\n\n<!-- or without JavaScript -->\n<button data-traco-event="Get started" data-traco-prop-place="hero">Get started</button>`,
    },
    {
      id: "privacy",
      title: "3. Respect Do Not Track (optional)",
      code: `<script defer data-respect-dnt="true" src="${api.API_BASE}/js/v/${siteId}"></script>`,
    },
  ];
  return (
    <div className="space-y-4">
      <div className="card p-5 space-y-2">
        <h3 className="text-sm font-semibold">What&apos;s tracked automatically</h3>
        <ul className="text-sm space-y-1 list-disc pl-5" style={{ color: "var(--text-secondary)" }}>
          <li>Pageviews, including client-side navigation in Next.js, React, Vue and other single-page apps</li>
          <li>Engaged time on each page and bounce rate</li>
          <li>Outbound link clicks and file downloads (PDF, ZIP, DOCX and more)</li>
          <li>UTM campaign tags and <code>?ref=</code> links</li>
        </ul>
      </div>
      {snippets.map((s) => (
        <div key={s.id} className="card p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold">{s.title}</h3>
            <button onClick={() => copy(s.code, s.id)} className="p-1.5 rounded cursor-pointer hover:bg-white/10" aria-label="Copy code">
              {copied === s.id ? <Check className="w-4 h-4" style={{ color: "var(--success)" }} /> : <Copy className="w-4 h-4" style={{ color: "var(--text-muted)" }} />}
            </button>
          </div>
          <pre className="text-xs p-3 rounded-lg overflow-x-auto whitespace-pre-wrap break-all" style={{ background: "var(--bg-surface)", color: "var(--accent-hover)" }}>{s.code}</pre>
        </div>
      ))}
      <OwnVisitsCard siteId={siteId} domain={domain} token={token} />
    </div>
  );
}

function SiteSettingsInner() {
  const { siteId } = useParams<{ siteId: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { getToken } = useAuth();
  const [site, setSite] = useState<api.Site | null>(null);
  const [error, setError] = useState("");
  const tabParam = params.get("tab") as Tab | null;
  const tab: Tab = TABS.some((t) => t.key === tabParam) ? (tabParam as Tab) : "alerts";

  useEffect(() => {
    getToken()
      .then((t) => api.listSites(t))
      .then(({ sites }) => {
        const s = sites.find((x) => x.id === siteId);
        if (s) setSite(s);
        else setError("Site not found");
      })
      .catch(() => setError("Failed to load site"));
  }, [getToken, siteId]);

  if (error) return <p className="text-sm" style={{ color: "var(--danger)" }}>{error}</p>;
  if (!site) return <div className="skeleton h-40 rounded-2xl" />;

  return (
    <div className="space-y-6 pb-24 md:pb-6 animate-fade-in">
      <div>
        <Link href="/dashboard/sites" className="inline-flex items-center gap-1 text-xs mb-2 hover:underline" style={{ color: "var(--text-muted)" }}>
          <ArrowLeft className="w-3.5 h-3.5" /> My Sites
        </Link>
        <h1 className="text-2xl font-bold">{site.name}</h1>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>{site.domain}</p>
      </div>
      <div className="flex gap-1 p-1 rounded-xl overflow-x-auto" style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }} role="tablist">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => router.replace(`/dashboard/sites/${siteId}?tab=${key}`)}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 h-9 rounded-lg whitespace-nowrap cursor-pointer transition-all"
            style={{ background: tab === key ? "var(--accent)" : "transparent", color: tab === key ? "#fff" : "var(--text-secondary)" }}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>
      {tab === "alerts" && <AlertsTab siteId={site.id} token={getToken} />}
      {tab === "uptime" && <UptimeTab siteId={site.id} domain={site.domain} token={getToken} />}
      {tab === "goals" && <GoalsTab siteId={site.id} token={getToken} />}
      {tab === "share" && <ShareTab siteId={site.id} token={getToken} />}
      {tab === "setup" && <SetupTab siteId={site.id} domain={site.domain} token={getToken} />}
    </div>
  );
}

export default function SiteSettingsPage() {
  return (
    <Suspense fallback={<div className="skeleton h-40 rounded-2xl" />}>
      <SiteSettingsInner />
    </Suspense>
  );
}
