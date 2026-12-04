"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import * as api from "@/lib/api";
import {
  Eye,
  Users,
  Activity,
  Globe,
  MonitorSmartphone,
  FileText,
  Link2,
  Sparkles,
  ArrowRight,
  Plus,
  X,
  Download,
  Search,
  RefreshCw,
  MapPin,
  Compass,
  Cpu,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Layers,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Brush,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

export function StatCard({
  icon: Icon,
  label,
  value,
  color,
  delta,
  invertDelta = false,
  live = false,
  delay = 0,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
  delta?: number | null;
  invertDelta?: boolean;
  live?: boolean;
  delay?: number;
}) {
  return (
    <div className="card p-3.5 md:p-5 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3">
        <div
          className="w-8 h-8 md:w-9 md:h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${color}20`, color }}
        >
          <Icon className="w-4 md:w-4.5 h-4 md:h-4.5" />
        </div>
        <span className="text-[10px] md:text-xs font-medium truncate" style={{ color: "var(--text-muted)" }}>
          {label}
        </span>
        {live && (
          <span className="ml-auto relative flex w-2 h-2">
            <span className="absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping" style={{ background: "var(--live)" }} />
            <span className="relative inline-flex w-2 h-2 rounded-full" style={{ background: "var(--live)" }} />
          </span>
        )}
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-xl md:text-3xl font-bold tracking-tight tabular-nums" style={{ color: "var(--text-primary)" }}>
          {typeof value === "number" ? value.toLocaleString() : value}
        </p>
        {delta != null && Number.isFinite(delta) && <DeltaBadge delta={delta} invert={invertDelta} />}
      </div>
    </div>
  );
}

export function DeltaBadge({ delta, invert = false }: { delta: number; invert?: boolean }) {
  const Icon = delta >= 0 ? ArrowUpRight : ArrowDownRight;
  const up = invert ? delta <= 0 : delta >= 0;
  return (
    <span
      className="flex items-center gap-0.5 text-[10px] md:text-xs font-semibold px-1.5 py-0.5 rounded-md mb-1"
      style={{
        background: up ? "var(--success-muted)" : "var(--danger-muted)",
        color: up ? "var(--success)" : "var(--danger)",
      }}
      title="Compared with the previous period"
    >
      <Icon className="w-3 h-3" />
      {Math.abs(delta).toFixed(0)}%
    </span>
  );
}

export function pctChange(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return ((current - previous) / previous) * 100;
}

export const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export function countryFlag(code: string) {
  if (!/^[A-Z]{2}$/.test(code)) return "🌐";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

export function countryName(code: string) {
  const cc = (code || "").toUpperCase();
  if (!cc || cc === "UNKNOWN" || cc === "XX" || cc === "T1") return "Unknown";
  try {
    return regionNames?.of(cc) ?? cc;
  } catch {
    return cc;
  }
}

export function countryLabel(code: string) {
  return `${countryFlag((code || "").toUpperCase())} ${countryName(code)}`;
}

export function RankList({
  title,
  icon: Icon,
  items,
  labelKey,
  valueKey,
  delay = 0,
  renderIcon,
  formatLabel,
  onItemClick,
  emptyText = "No data yet",
}: {
  title: string;
  icon: React.ElementType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  items: any[];
  labelKey: string;
  valueKey: string;
  delay?: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  renderIcon?: (item: any) => React.ReactNode;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formatLabel?: (item: any) => string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onItemClick?: (item: any) => void;
  emptyText?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const maxVal = Math.max(...items.map((i) => Number(i[valueKey]) || 0), 1);
  const total = items.reduce((sum, i) => sum + (Number(i[valueKey]) || 0), 0);
  const visible = expanded ? items : items.slice(0, 5);

  return (
    <div className="card p-5 animate-fade-in flex flex-col" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4" style={{ color: "var(--accent)" }} />
        <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          {title}
        </h3>
        {items.length > 0 && (
          <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
            Views
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <p className="text-sm py-6 text-center" style={{ color: "var(--text-muted)" }}>
          {emptyText}
        </p>
      ) : (
        <div className="space-y-3">
          {visible.map((item, i) => {
            const val = Number(item[valueKey]) || 0;
            const label = formatLabel ? formatLabel(item) : String(item[labelKey] || "—");
            return (
              <div
                key={i}
                className={onItemClick ? "cursor-pointer group" : undefined}
                onClick={onItemClick ? () => onItemClick(item) : undefined}
                title={label}
              >
                <div className="flex justify-between mb-1 items-center gap-2">
                  <span
                    className="text-sm truncate max-w-[70%] flex items-center gap-2 group-hover:text-[var(--text-primary)] transition-colors"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {renderIcon ? renderIcon(item) : null}
                    <span className="truncate">{label}</span>
                  </span>
                  <span className="text-sm font-medium flex-shrink-0 tabular-nums" style={{ color: "var(--text-primary)" }}>
                    {val.toLocaleString()}
                    <span className="ml-2 text-xs font-normal" style={{ color: "var(--text-muted)" }}>
                      {total ? Math.round((val / total) * 100) : 0}%
                    </span>
                  </span>
                </div>
                <div className="h-1.5 rounded-full" style={{ background: "var(--bg-surface)" }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${(val / maxVal) * 100}%`,
                      background: "var(--accent)",
                      opacity: Math.max(0.35, 1 - i * 0.12),
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
      {items.length > 5 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-4 text-xs font-semibold self-start cursor-pointer hover:underline"
          style={{ color: "var(--accent)" }}
        >
          {expanded ? "Show less" : `Show all ${items.length}`}
        </button>
      )}
    </div>
  );
}

export function ChartTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card p-3" style={{ background: "var(--bg-card)", border: "1px solid var(--border-default)" }}>
      <p className="text-xs mb-1" style={{ color: "var(--text-muted)" }}>{label}</p>
      {payload.map((entry) => (
        <p key={entry.name} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {entry.value.toLocaleString()}
        </p>
      ))}
    </div>
  );
}

export function ReferrerLogo({ referrer }: { referrer: string }) {
  const refLower = referrer.toLowerCase();
  
  if (refLower.includes("linkedin")) {
    return (
      <svg className="w-4 h-4 text-[#0a66c2] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.779-1.75-1.75s.784-1.75 1.75-1.75 1.75.779 1.75 1.75-.784 1.75-1.75 1.75zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
      </svg>
    );
  }
  if (refLower.includes("github")) {
    return (
      <svg className="w-4 h-4 text-[#f0f6fc] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
      </svg>
    );
  }
  if (refLower.includes("twitter") || refLower.includes("x.com")) {
    return (
      <svg className="w-4 h-4 text-[#1d9bf0] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    );
  }
  if (refLower.includes("google")) {
    return (
      <svg className="w-4 h-4 text-[#ea4335] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-7.989 0-4.41 3.529-7.989 7.859-7.989 2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C17.955.577 15.342 0 12.24 0 5.48 0 0 5.48 0 12.24s5.48 12.24 12.24 12.24c7.055 0 11.75-4.943 11.75-11.964 0-.807-.087-1.422-.192-2.231H12.24z"/>
      </svg>
    );
  }
  if (refLower.includes("reddit")) {
    return (
      <svg className="w-4 h-4 text-[#ff4500] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
        <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.75-1.64-5.99-1.72l1.24-3.91 4 1.15c.08.67.66 1.21 1.37 1.21 1.1 0 2-1.07 2-2 0-.93-.9-2-2-2-.76 0-1.38.49-1.62 1.22l-4.5-1.2c-.3-.1-.61.1-.69.41l-1.46 4.6C6.18 7.37 3.97 8 1.66 8.08c-.53-.73-1.4-1.18-2.34-1.18-1.65 0-3 1.35-3 3 0 1.1.6 2.05 1.48 2.58-.04.28-.06.56-.06.84 0 3.42 4.03 6.2 9 6.2s9-2.78 9-6.2c0-.28-.02-.56-.06-.84.88-.53 1.48-1.48 1.48-2.58zM4.5 13.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm12 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
      </svg>
    );
  }
  if (referrer === "(direct)") return <ArrowRight className="w-4 h-4 text-[#6366f1] flex-shrink-0" />;
  
  let hostname = referrer;
  try {
    if (referrer.startsWith("http://") || referrer.startsWith("https://")) {
      hostname = new URL(referrer).hostname;
    }
  } catch {
    // ignore
  }

  if (hostname && hostname !== "(direct)") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={`https://www.google.com/s2/favicons?sz=32&domain=${hostname}`}
        alt=""
        className="w-4 h-4 rounded-sm flex-shrink-0"
        onError={(e) => {
          (e.target as HTMLElement).style.display = "none";
        }}
      />
    );
  }
  
  return <Globe className="w-4 h-4 text-zinc-500 flex-shrink-0" />;
}

export function CountryBarChart({
  countries,
  delay = 0,
}: {
  countries: api.CountryData[];
  delay?: number;
}) {
  const data = countries.slice(0, 8).map(c => {
    return {
      name: countryLabel(c.country),
      views: c.views,
    };
  });

  return (
    <div className="card p-5 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2 mb-4">
        <Globe className="w-4 h-4" style={{ color: "var(--accent)" }} />
        <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          Countries
        </h3>
      </div>
      {data.length === 0 ? (
        <p className="text-sm py-12 text-center" style={{ color: "var(--text-muted)" }}>
          No data yet
        </p>
      ) : (
        <ResponsiveContainer width="100%" height={Math.max(160, data.length * 32)}>
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 10, left: 10, bottom: 0 }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              stroke="var(--text-secondary)"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              width={130}
            />
            <Tooltip
              cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const item = payload[0];
                return (
                  <div className="card p-2 px-3 text-xs" style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}>
                    <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                      {item.name}: <span style={{ color: "var(--accent)" }}>{Number(item.value).toLocaleString()} views</span>
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="views"
              fill="var(--accent)"
              radius={[0, 4, 4, 0]}
              barSize={10}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

export function DevicesDonut({
  devices,
  delay = 0,
}: {
  devices: api.DeviceEntry[];
  delay?: number;
}) {
  const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444"];
  
  const data = devices.map((d, index) => ({
    name: d.name.charAt(0).toUpperCase() + d.name.slice(1),
    value: d.views,
    color: COLORS[index % COLORS.length],
  }));

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="card p-5 animate-fade-in" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-2 mb-4">
        <MonitorSmartphone className="w-4 h-4" style={{ color: "var(--accent)" }} />
        <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
          Devices
        </h3>
      </div>
      {data.length === 0 ? (
        <p className="text-sm py-12 text-center" style={{ color: "var(--text-muted)" }}>
          No data yet
        </p>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <div className="relative w-32 h-32 flex-shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={52}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0];
                    const percent = total > 0 ? ((Number(item.value) / total) * 100).toFixed(1) : 0;
                    return (
                      <div className="card p-2 px-3 text-xs" style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)" }}>
                        <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                          {item.name}: <span style={{ color: item.payload.color }}>{Number(item.value).toLocaleString()} ({percent}%)</span>
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] text-[var(--text-muted)] font-medium leading-none">Total Views</span>
              <span className="text-base font-bold mt-1 leading-none text-[var(--text-primary)]">{total.toLocaleString()}</span>
            </div>
          </div>
          
          <div className="flex-1 w-full space-y-1.5">
            {data.map((item, i) => {
              const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0";
              return (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: item.color }} />
                    <span style={{ color: "var(--text-secondary)" }}>{item.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-medium" style={{ color: "var(--text-primary)" }}>
                      {item.value.toLocaleString()}
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>{pct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function formatLogDate(dateString: string) {
  const d = new Date(dateString);
  const day = d.getDate();
  const month = d.toLocaleString("default", { month: "short" });
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12;
  
  // Custom timezone offset formatting
  const offset = d.getTimezoneOffset();
  const absOffset = Math.abs(offset);
  const offsetHours = Math.floor(absOffset / 60);
  const offsetMinutes = absOffset % 60;
  const offsetSign = offset <= 0 ? "+" : "-";
  const tzAbbr = offset === 0 ? "UTC" : `GMT${offsetSign}${offsetHours}:${offsetMinutes.toString().padStart(2, "0")}`;

  return {
    dateTime: `${day} ${month} ${hours}:${minutes} ${ampm}`,
    tzAbbr: ` ${tzAbbr}`,
  };
}

export type Range = "1d" | "7d" | "30d" | "90d";
export const RANGES: { key: Range; label: string; days: number }[] = [
  { key: "1d", label: "Today", days: 1 },
  { key: "7d", label: "7D", days: 7 },
  { key: "30d", label: "30D", days: 30 },
  { key: "90d", label: "90D", days: 90 },
];

export function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function rangeDates(range: Range) {
  const days = RANGES.find((r) => r.key === range)!.days;
  const day = 86_400_000;
  const now = Date.now();
  return {
    days,
    from: isoDay(new Date(now - (days - 1) * day)),
    to: isoDay(new Date(now)),
    prevFrom: isoDay(new Date(now - (2 * days - 1) * day)),
    prevTo: isoDay(new Date(now - days * day)),
  };
}

export function fillDays(points: api.TimeseriesPoint[], from: string, days: number) {
  const byDate = new Map(points.map((p) => [p.date.slice(0, 10), p]));
  const start = new Date(`${from}T00:00:00Z`).getTime();
  return Array.from({ length: days }, (_, i) => {
    const date = isoDay(new Date(start + i * 86_400_000));
    return byDate.get(date) ?? { date, views: 0, visitors: 0 };
  });
}

export function timeAgo(date: Date | null, now: number) {
  if (!date) return "";
  const s = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.round(s / 60)}m ago`;
}

export function readStoredRange(): Range {
  if (typeof window === "undefined") return "7d";
  try {
    const v = localStorage.getItem("traco:range");
    if (v && RANGES.some((r) => r.key === v)) return v as Range;
  } catch {}
  return "7d";
}


export function TrafficChart({
  chartData,
  days,
  rangeLabel,
  empty,
}: {
  chartData: api.TimeseriesPoint[];
  days: number;
  rangeLabel: string;
  empty: boolean;
}) {
  const peakDay = chartData.reduce<api.TimeseriesPoint | null>((best, p) => (!best || p.views > best.views ? p : best), null);
  return (
      <div className="card p-4 md:p-5 animate-fade-in" style={{ animationDelay: "200ms" }}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Traffic — {rangeLabel}
          </h3>
          <div className="flex items-center gap-4 text-xs" style={{ color: "var(--text-muted)" }}>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: "#6366f1" }} />Views</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: "#22c55e" }} />Visitors</span>
            {peakDay && peakDay.views > 0 && days > 1 && (
              <span className="hidden sm:inline">Peak {peakDay.date.slice(5)} · {peakDay.views.toLocaleString()} views</span>
            )}
          </div>
        </div>
    
        {empty ? (
          <p className="text-sm py-16 text-center" style={{ color: "var(--text-muted)" }}>
            No data yet. Pageviews will appear here once visitors arrive.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="visitorsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis
                dataKey="date"
                tickFormatter={(d: string) => d.slice(5)}
                stroke="var(--text-muted)"
                fontSize={12}
              />
              <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
              <Tooltip content={<ChartTooltip />} />
              <Area
                type="monotone"
                dataKey="views"
                name="Views"
                stroke="#6366f1"
                strokeWidth={2}
                fill="url(#viewsGrad)"
              />
              <Area
                type="monotone"
                dataKey="visitors"
                name="Visitors"
                stroke="#22c55e"
                strokeWidth={2}
                fill="url(#visitorsGrad)"
              />
              {days > 30 && (
                <Brush
                  dataKey="date"
                  height={20}
                  stroke="var(--border-default)"
                  fill="var(--bg-secondary)"
                  tickFormatter={(d: string) => d ? d.slice(5) : ""}
                  travellerWidth={6}
                  className="recharts-brush"
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    
  );
}
