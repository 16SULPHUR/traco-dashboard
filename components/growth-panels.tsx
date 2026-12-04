"use client";

import { useState } from "react";
import Link from "next/link";
import { Megaphone, MousePointerClick, Target, Timer, Radio, Settings2, X } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import type * as api from "@/lib/api";
import { ChartTooltip, countryLabel } from "@/components/dashboard-ui";

export function formatDuration(sec: number | null | undefined) {
  if (sec == null || !Number.isFinite(sec)) return "—";
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m ${s % 60}s` : `${Math.floor(m / 60)}h ${m % 60}m`;
}

function PanelHeader({
  icon: Icon,
  title,
  right,
}: {
  icon: React.ElementType;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 mb-4 min-h-8">
      <Icon className="w-4 h-4 flex-shrink-0" style={{ color: "var(--accent)" }} />
      <h3 className="text-sm font-semibold truncate" style={{ color: "var(--text-primary)" }}>
        {title}
      </h3>
      <div className="ml-auto flex items-center gap-1">{right}</div>
    </div>
  );
}

function Tabs<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex items-center gap-0.5 p-0.5 rounded-lg" style={{ background: "var(--bg-surface)" }}>
      {options.map((o) => (
        <button
          key={o.key}
          onClick={() => onChange(o.key)}
          className="text-[11px] font-semibold px-2 h-6 rounded-md cursor-pointer transition-all"
          style={{
            background: value === o.key ? "var(--accent)" : "transparent",
            color: value === o.key ? "#fff" : "var(--text-secondary)",
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Bars({
  rows,
  emptyText,
  unit = "",
  onClick,
  active,
}: {
  rows: { label: string; value: number; sub?: string; icon?: React.ReactNode }[];
  emptyText: React.ReactNode;
  unit?: string;
  onClick?: (label: string) => void;
  active?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!rows.length) {
    return (
      <div className="text-sm py-6 text-center" style={{ color: "var(--text-muted)" }}>
        {emptyText}
      </div>
    );
  }
  const max = Math.max(...rows.map((r) => r.value), 1);
  const visible = expanded ? rows : rows.slice(0, 6);
  return (
    <div className="space-y-2.5">
      {visible.map((r) => (
        <div
          key={r.label}
          onClick={onClick ? () => onClick(r.label) : undefined}
          className={onClick ? "cursor-pointer group" : undefined}
          title={r.label}
        >
          <div className="flex justify-between items-center gap-2 mb-1">
            <span
              className="text-sm truncate flex items-center gap-1.5 min-w-0"
              style={{ color: active === r.label ? "var(--accent)" : "var(--text-secondary)" }}
            >
              {r.icon}
              <span className="truncate group-hover:underline">{r.label}</span>
            </span>
            <span className="text-sm font-semibold tabular-nums flex-shrink-0" style={{ color: "var(--text-primary)" }}>
              {r.sub && (
                <span className="text-xs font-normal mr-2" style={{ color: "var(--text-muted)" }}>
                  {r.sub}
                </span>
              )}
              {r.value.toLocaleString()}
              {unit}
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "var(--bg-surface)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${(r.value / max) * 100}%`, background: active === r.label ? "var(--accent)" : "var(--accent-hover)", opacity: 0.85 }}
            />
          </div>
        </div>
      ))}
      {rows.length > 6 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="text-xs font-medium cursor-pointer hover:underline"
          style={{ color: "var(--accent)" }}
        >
          {expanded ? "Show less" : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
}

type CampaignTab = "sources" | "mediums" | "campaigns";

export function CampaignsPanel({ data }: { data: { sources: api.NamedCount[]; mediums: api.NamedCount[]; campaigns: api.NamedCount[] } | null }) {
  const [tab, setTab] = useState<CampaignTab>("sources");
  const rows = (data?.[tab] ?? []).map((r) => ({ label: r.name, value: r.visitors, sub: `${r.views.toLocaleString()} views` }));
  return (
    <div className="card p-5 animate-fade-in flex flex-col">
      <PanelHeader
        icon={Megaphone}
        title="Campaigns (UTM)"
        right={
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { key: "sources", label: "Source" },
              { key: "mediums", label: "Medium" },
              { key: "campaigns", label: "Campaign" },
            ]}
          />
        }
      />
      <Bars
        rows={rows}
        unit=""
        emptyText={
          <>
            No tagged traffic yet. Add <code className="text-xs">?utm_source=twitter&amp;utm_campaign=launch</code> to links you share.
          </>
        }
      />
      {rows.length > 0 && (
        <p className="text-[10px] mt-3 uppercase tracking-wider font-semibold text-right" style={{ color: "var(--text-muted)" }}>
          Visitors
        </p>
      )}
    </div>
  );
}

export function EventsPanel({
  events,
  selected,
  properties,
  onSelect,
}: {
  events: api.EventEntry[];
  selected: string;
  properties: api.EventProperty[];
  onSelect: (name: string) => void;
}) {
  const rows = events.map((e) => ({
    label: e.name,
    value: e.count,
    sub: `${e.visitors.toLocaleString()} visitors${e.value ? ` · Σ ${e.value.toLocaleString()}` : ""}`,
  }));
  return (
    <div className="card p-5 animate-fade-in flex flex-col">
      <PanelHeader
        icon={MousePointerClick}
        title={selected ? `Event · ${selected}` : "Custom Events"}
        right={
          selected ? (
            <button onClick={() => onSelect("")} className="p-1 rounded-md cursor-pointer hover:bg-white/5" aria-label="Back to all events">
              <X className="w-4 h-4" style={{ color: "var(--text-muted)" }} />
            </button>
          ) : null
        }
      />
      {selected ? (
        <Bars
          rows={properties.map((p) => ({ label: `${p.prop}: ${p.value}`, value: p.count }))}
          emptyText="This event has no properties."
        />
      ) : (
        <Bars
          rows={rows}
          onClick={onSelect}
          emptyText={
            <>
              Outbound links and file downloads are tracked automatically. Track your own with{" "}
              <code className="text-xs">traco(&quot;Signup&quot;)</code>.
            </>
          }
        />
      )}
    </div>
  );
}

export function GoalsPanel({
  goals,
  manageHref,
}: {
  goals: api.GoalStat[];
  manageHref?: string;
}) {
  return (
    <div className="card p-5 animate-fade-in flex flex-col">
      <PanelHeader
        icon={Target}
        title="Goals & Conversions"
        right={
          manageHref ? (
            <Link
              href={manageHref}
              className="flex items-center gap-1 text-xs font-medium px-2 h-7 rounded-lg hover:bg-white/5"
              style={{ color: "var(--accent)" }}
            >
              <Settings2 className="w-3.5 h-3.5" /> Manage
            </Link>
          ) : null
        }
      />
      {goals.length === 0 ? (
        <div className="text-sm py-6 text-center" style={{ color: "var(--text-muted)" }}>
          No goals yet.{" "}
          {manageHref && (
            <Link href={manageHref} className="underline" style={{ color: "var(--accent)" }}>
              Add one
            </Link>
          )}{" "}
          for a signup event or a thank-you page to see your conversion rate.
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map((g) => (
            <div key={g.id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate" style={{ color: "var(--text-primary)" }}>
                  {g.name}
                </p>
                <p className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                  {g.kind === "event" ? "Event" : "Page"} · {g.match}
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-sm font-bold tabular-nums" style={{ color: "var(--success)" }}>
                  {g.rate.toFixed(g.rate < 10 ? 1 : 0)}%
                </p>
                <p className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
                  {g.conversions.toLocaleString()} converted
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TimeOnPagePanel({ pages }: { pages: api.Engagement["pages"] }) {
  const rows = pages
    .filter((p) => p.samples > 0)
    .map((p) => ({ label: p.path || "/", value: Math.round(p.avgSeconds), sub: `${p.samples.toLocaleString()} visits` }));
  return (
    <div className="card p-5 animate-fade-in flex flex-col">
      <PanelHeader icon={Timer} title="Time on Page" />
      <Bars rows={rows} unit="s" emptyText="Engaged time appears here once the updated script is collecting data." />
    </div>
  );
}

export function RealtimePanel({ data }: { data: api.Realtime | null }) {
  const perMinute = (data?.perMinute ?? []).map((p) => ({ t: p.t.slice(11, 16), views: p.views }));
  return (
    <div className="card p-5 animate-fade-in">
      <PanelHeader
        icon={Radio}
        title="Realtime"
        right={
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            last {data?.windowMinutes ?? 5} min · views per minute, last 30 min
          </span>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 h-36">
          {perMinute.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perMinute} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                <XAxis dataKey="t" stroke="var(--text-muted)" fontSize={10} interval="preserveStartEnd" />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
                <Bar dataKey="views" name="Views" fill="var(--live)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm py-12 text-center" style={{ color: "var(--text-muted)" }}>
              Quiet right now
            </p>
          )}
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-muted)" }}>
            Active pages
          </p>
          <Bars rows={(data?.pages ?? []).map((p) => ({ label: p.name, value: p.visitors }))} emptyText="No one on the site" />
        </div>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--text-muted)" }}>
            Where they are
          </p>
          <Bars rows={(data?.countries ?? []).map((p) => ({ label: countryLabel(p.name), value: p.visitors }))} emptyText="—" />
        </div>
      </div>
    </div>
  );
}
