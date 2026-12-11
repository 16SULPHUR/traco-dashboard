"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { readCache, writeCache } from "@/lib/cache";
import { useAuth } from "@/lib/hooks/use-auth";
import * as api from "@/lib/api";
import Link from "next/link";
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
  LogOut,
  Timer,
  Settings2,
  FileDown,
} from "lucide-react";
import {
  CampaignsPanel,
  EventsPanel,
  GoalsPanel,
  RealtimePanel,
  TimeOnPagePanel,
  formatDuration,
} from "@/components/growth-panels";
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

import {
  StatCard,
  pctChange,
  countryLabel,
  countryName,
  countryFlag,
  TrafficChart,
  RankList,
  ChartTooltip,
  ReferrerLogo,
  CountryBarChart,
  DevicesDonut,
  formatLogDate,
  RANGES,
  rangeDates,
  fillDays,
  timeAgo,
  readStoredRange,
  type Range,
} from "@/components/dashboard-ui";

type Snap = Partial<{
  ov: api.OverviewData | null;
  prev: api.OverviewData | null;
  ts: api.TimeseriesPoint[];
  pg: api.PageData[];
  ref: api.ReferrerData[];
  geo: { countries: api.CountryData[]; cities: api.CityData[] };
  dev: { devices: api.DeviceEntry[]; browsers: api.DeviceEntry[]; operatingSystems: api.DeviceEntry[] };
  lv: api.LiveData | null;
  cmp: Awaited<ReturnType<typeof api.getCampaigns>> | null;
  ev: api.EventEntry[];
  eng: api.Engagement | null;
  prevEng: api.Engagement | null;
  gl: api.GoalStat[];
  rt: api.Realtime | null;
}>;

const EMPTY_SNAP: Snap = {
  ov: null, prev: null, ts: [], pg: [], ref: [], geo: undefined, dev: undefined,
  lv: null, cmp: null, ev: [], eng: null, prevEng: null, gl: [], rt: null,
};

function initialSiteId() {
  const sites = readCache<api.Site[]>("sites") ?? [];
  const saved = readCache<string>("site");
  return sites.some((s) => s.id === saved) ? saved! : sites[0]?.id ?? "";
}

export default function DashboardPage() {
  const { getToken } = useAuth();
  const [sites, setSites] = useState<api.Site[]>(() => readCache<api.Site[]>("sites") ?? []);
  const [activeSiteId, setActiveSiteId] = useState<string>(initialSiteId);
  const loadId = useRef(0);
  const [overview, setOverview] = useState<api.OverviewData | null>(null);
  const [timeseries, setTimeseries] = useState<api.TimeseriesPoint[]>([]);
  const [pages, setPages] = useState<api.PageData[]>([]);
  const [referrers, setReferrers] = useState<api.ReferrerData[]>([]);
  const [countries, setCountries] = useState<api.CountryData[]>([]);
  const [devices, setDevices] = useState<api.DeviceEntry[]>([]);
  const [cities, setCities] = useState<api.CityData[]>([]);
  const [browsers, setBrowsers] = useState<api.DeviceEntry[]>([]);
  const [operatingSystems, setOperatingSystems] = useState<api.DeviceEntry[]>([]);
  const [prevOverview, setPrevOverview] = useState<api.OverviewData | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [live, setLive] = useState<api.LiveData | null>(null);
  const [insight, setInsight] = useState<string>("");
  const [campaigns, setCampaigns] = useState<Awaited<ReturnType<typeof api.getCampaigns>> | null>(null);
  const [events, setEvents] = useState<api.EventEntry[]>([]);
  const [eventName, setEventName] = useState("");
  const [eventProps, setEventProps] = useState<api.EventProperty[]>([]);
  const [engagement, setEngagement] = useState<api.Engagement | null>(null);
  const [prevEngagement, setPrevEngagement] = useState<api.Engagement | null>(null);
  const [goals, setGoals] = useState<api.GoalStat[]>([]);
  const [realtime, setRealtime] = useState<api.Realtime | null>(null);
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [insightLoading, setInsightLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const [range, setRange] = useState<Range>(readStoredRange);
  const dates = useMemo(() => rangeDates(range), [range]);
  const chartData = useMemo(() => fillDays(timeseries, dates.from, dates.days), [timeseries, dates]);

  const changeRange = (r: Range) => {
    setRange(r);
    try { localStorage.setItem("traco:range", r); } catch {}
  };

  // Visitor Logs States
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState<api.LogEntry[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logsLimit] = useState(10);
  const [logsSearch, setLogsSearch] = useState("");
  const [logsSearchInput, setLogsSearchInput] = useState("");
  const [logsCountry, setLogsCountry] = useState("");
  const [logsDevice, setLogsDevice] = useState("");
  const [logsPath, setLogsPath] = useState("");
  const [logsLoading, setLogsLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<api.LogEntry | null>(null);
  const [showRawJson, setShowRawJson] = useState(false);

  const loadSites = useCallback(async () => {
    try {
      const token = await getToken();
      const { sites: s } = await api.listSites(token);
      setSites(s);
      writeCache("sites", s);
      setActiveSiteId((cur) => (s.some((x) => x.id === cur) ? cur : s[0]?.id ?? ""));
      if (s.length === 0) setLoading(false);
    } catch (e) {
      console.error("Failed to load sites:", e);
      if (!readCache("sites")) {
        setError("Failed to load sites. Please ensure the backend server is running and reachable.");
        setLoading(false);
      }
    }
  }, [getToken]);

  const applySnap = useCallback((s: Snap) => {
    if ("ov" in s) setOverview(s.ov ?? null);
    if ("prev" in s) setPrevOverview(s.prev ?? null);
    if ("ts" in s) setTimeseries(s.ts ?? []);
    if ("pg" in s) setPages(s.pg ?? []);
    if ("ref" in s) setReferrers(s.ref ?? []);
    if ("geo" in s) {
      setCountries(s.geo?.countries ?? []);
      setCities(s.geo?.cities ?? []);
    }
    if ("dev" in s) {
      setDevices(s.dev?.devices ?? []);
      setBrowsers(s.dev?.browsers ?? []);
      setOperatingSystems(s.dev?.operatingSystems ?? []);
    }
    if ("lv" in s) setLive(s.lv ?? null);
    if ("cmp" in s) setCampaigns(s.cmp ?? null);
    if ("ev" in s) setEvents(s.ev ?? []);
    if ("eng" in s) setEngagement(s.eng ?? null);
    if ("prevEng" in s) setPrevEngagement(s.prevEng ?? null);
    if ("gl" in s) setGoals(s.gl ?? []);
    if ("rt" in s) setRealtime(s.rt ?? null);
  }, []);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!activeSiteId) return;
    const id = ++loadId.current;
    const key = `dash:${activeSiteId}:${range}`;
    if (!silent) {
      const cached = readCache<{ at: number; snap: Snap }>(key);
      if (cached) {
        applySnap({ ...EMPTY_SNAP, ...cached.snap });
        setLastUpdated(new Date(cached.at));
        silent = true;
      } else {
        applySnap(EMPTY_SNAP);
      }
    }
    if (silent) {
      setLoading(false);
      setRefreshing(true);
    } else setLoading(true);
    setError("");
    setEventName("");
    setEventProps([]);

    const snap: Snap = {};
    const put = <K extends keyof Snap>(k: K) => (v: Snap[K]) => {
      if (loadId.current !== id) return;
      snap[k] = v;
      applySnap({ [k]: v } as Snap);
    };
    const optional = <T,>(p: Promise<T>) => p.catch(() => null);
    try {
      const token = await getToken();
      const { from, to, prevFrom, prevTo } = dates;
      const extras = Promise.all([
        optional(api.getCampaigns(token, activeSiteId, from, to)).then(put("cmp")),
        optional(api.getEvents(token, activeSiteId, from, to)).then((r) => put("ev")(r?.events ?? [])),
        optional(api.getEngagement(token, activeSiteId, from, to)).then((r) => put("eng")(r?.engagement ?? null)),
        optional(api.getEngagement(token, activeSiteId, prevFrom, prevTo)).then((r) => put("prevEng")(r?.engagement ?? null)),
        optional(api.getGoals(token, activeSiteId, from, to)).then((r) => put("gl")(r?.goals ?? [])),
        optional(api.getRealtime(token, activeSiteId)).then(put("rt")),
      ]);
      const core = Promise.all([
        api.getOverview(token, activeSiteId, from, to).then((r) => {
          put("ov")(r.overview);
          if (loadId.current === id) setLoading(false);
        }),
        optional(api.getOverview(token, activeSiteId, prevFrom, prevTo)).then((r) => put("prev")(r?.overview ?? null)),
        api.getTimeseries(token, activeSiteId, from, to).then((r) => put("ts")(r.timeseries)),
        api.getTopPages(token, activeSiteId, from, to).then((r) => put("pg")(r.pages)),
        api.getTopReferrers(token, activeSiteId, from, to).then((r) => put("ref")(r.referrers)),
        api.getGeo(token, activeSiteId, from, to).then((r) => put("geo")({ countries: r.countries, cities: r.cities })),
        api.getDevices(token, activeSiteId, from, to).then((r) => put("dev")({ devices: r.devices, browsers: r.browsers, operatingSystems: r.operatingSystems })),
        api.getLive(token, activeSiteId).then((r) => put("lv")(r.live)),
      ]);
      await core;
      await extras;
      if (loadId.current !== id) return;
      writeCache(key, { at: Date.now(), snap });
      setLastUpdated(new Date());
    } catch (e) {
      console.error("Dashboard load failed:", e);
      if (loadId.current === id) setError("Failed to load dashboard data. Please try again later.");
    } finally {
      if (loadId.current === id) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [activeSiteId, getToken, dates, range, applySnap]);

  const loadInsight = useCallback(async () => {
    if (!activeSiteId) return;
    setInsightLoading(true);
    setError("");
    try {
      const token = await getToken();
      const { insight: i } = await api.getInsights(token, activeSiteId);
      setInsight(i);
    } catch (e) {
      console.error("Insight load failed:", e);
      setError("Insight load failed. Please try again later.");
    } finally {
      setInsightLoading(false);
    }
  }, [activeSiteId, getToken]);

  const loadLogs = useCallback(async () => {
    if (!activeSiteId || !showLogs) return;
    setLogsLoading(true);
    try {
      const token = await getToken();
      const res = await api.getLogs(token, activeSiteId, {
        page: logsPage,
        limit: logsLimit,
        search: logsSearch,
        country: logsCountry,
        device: logsDevice,
        path: logsPath,
      });
      setLogs(res.logs);
      setLogsTotal(res.pagination.total);
    } catch (e) {
      console.error("Failed to load logs:", e);
    } finally {
      setLogsLoading(false);
    }
  }, [activeSiteId, showLogs, logsPage, logsLimit, logsSearch, logsCountry, logsDevice, logsPath, getToken]);

  const exportToCSV = () => {
    if (logs.length === 0) return;
    const headers = [
      "ID",
      "Date/Time",
      "IP Address",
      "Country",
      "City",
      "Region",
      "Timezone",
      "Path",
      "Referrer",
      "UTM Source",
      "Device Type",
      "Browser",
      "OS",
      "Screen Resolution",
      "User Agent",
    ];
    
    const rows = logs.map((log) => [
      log.id,
      new Date(log.created_at).toLocaleString(),
      log.ip_address,
      log.country,
      log.city,
      log.region,
      log.timezone,
      log.path,
      log.referrer,
      log.utm_source || "",
      log.device_type,
      log.browser,
      log.os,
      `${log.screen_w}x${log.screen_h}`,
      `"${log.user_agent.replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `visitor_logs_${activeSiteId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  useEffect(() => { loadSites(); }, [loadSites]);
  useEffect(() => { if (activeSiteId) writeCache("site", activeSiteId); }, [activeSiteId]);
  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  useEffect(() => {
    const t = setTimeout(() => setLogsSearch(logsSearchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [logsSearchInput]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!selectedLog) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSelectedLog(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedLog]);

  const activeSite = sites.find((s) => s.id === activeSiteId);
  const totalViews = overview?.totalViews ?? 0;
  const uniqueVisitors = overview?.uniqueVisitors ?? 0;
  const viewsPerVisitor = uniqueVisitors ? totalViews / uniqueVisitors : 0;
  const prevViewsPerVisitor = prevOverview?.uniqueVisitors ? prevOverview.totalViews / prevOverview.uniqueVisitors : 0;
  const rangeLabel = range === "1d" ? "Today" : `Last ${dates.days} days`;
  const filterLogsBy = (patch: { country?: string; path?: string }) => {
    if (patch.country !== undefined) setLogsCountry(patch.country);
    if (patch.path !== undefined) setLogsPath(patch.path);
    setShowLogs(true);
    requestAnimationFrame(() => document.getElementById("visitor-logs")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  
  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // Reset page when queries change
  useEffect(() => {
    setLogsPage(1);
  }, [logsSearch, logsCountry, logsDevice, logsPath]);

  // Refresh live count every 30s
  useEffect(() => {
    if (!activeSiteId) return;
    const interval = setInterval(async () => {
      try {
        const token = await getToken();
        const [{ live: lv }, rt] = await Promise.all([
          api.getLive(token, activeSiteId),
          api.getRealtime(token, activeSiteId).catch(() => null),
        ]);
        setLive(lv);
        if (rt) setRealtime(rt);
      } catch { /* silent */ }
    }, 30_000);
    return () => clearInterval(interval);
  }, [activeSiteId, getToken]);

  const selectEvent = async (name: string) => {
    setEventName(name);
    setEventProps([]);
    if (!name || !activeSiteId) return;
    try {
      const token = await getToken();
      const res = await api.getEvents(token, activeSiteId, dates.from, dates.to, name);
      setEventProps(res.properties);
    } catch { /* silent */ }
  };

  const exportRaw = async () => {
    if (!activeSiteId) return;
    setExporting(true);
    try {
      const token = await getToken();
      await api.downloadExport(token, activeSiteId, dates.from, dates.to);
    } catch {
      setError("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  // No sites — onboarding
  if (!loading && sites.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div
          className="w-20 h-20 rounded-3xl flex items-center justify-center mb-6"
          style={{ background: "var(--accent-muted)" }}
        >
          <Globe className="w-10 h-10" style={{ color: "var(--accent)" }} />
        </div>
        <h2 className="text-2xl font-bold mb-2">Add your first site</h2>
        <p className="text-sm mb-8 text-center max-w-md" style={{ color: "var(--text-muted)" }}>
          Create a site to get your tracking script. Embed it on your website and start seeing visitor analytics in real-time.
        </p>
        <Link
          href="/dashboard/sites/new"
          className="flex items-center gap-2 h-11 px-6 rounded-xl text-sm font-semibold text-white transition-all hover:brightness-110"
          style={{ background: "var(--accent)" }}
        >
          <Plus className="w-4 h-4" />
          Add Site
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 md:pb-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">Dashboard</h1>
            {sites.length > 1 ? (
              <select
                value={activeSiteId}
                onChange={(e) => setActiveSiteId(e.target.value)}
                className="h-9 px-3 rounded-xl text-sm font-medium outline-none cursor-pointer max-w-[220px]"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-primary)",
                }}
                aria-label="Select site"
              >
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            ) : activeSite ? (
              <span className="text-sm font-medium px-2.5 py-1 rounded-lg" style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                {activeSite.name}
              </span>
            ) : null}
          </div>
          <p className="text-sm mt-1 flex flex-wrap items-center gap-x-3 gap-y-1" style={{ color: "var(--text-muted)" }}>
            {activeSite && (
              <a
                href={`https://${activeSite.domain}`}
                target="_blank"
                rel="noreferrer"
                className="hover:underline inline-flex items-center gap-1"
              >
                {activeSite.domain}
                <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
            <span className="inline-flex items-center gap-1" title="Known bots, headless browsers and cloud/datacenter traffic are not counted">
              <ShieldCheck className="w-3.5 h-3.5" style={{ color: "var(--success)" }} />
              Bot traffic filtered
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" role="tablist" aria-label="Date range">
            {RANGES.map((r) => (
              <button
                key={r.key}
                role="tab"
                aria-selected={range === r.key}
                onClick={() => changeRange(r.key)}
                className="text-xs font-semibold px-3 h-8 rounded-lg transition-all cursor-pointer"
                style={{
                  background: range === r.key ? "var(--accent)" : "transparent",
                  color: range === r.key ? "#fff" : "var(--text-secondary)",
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing || loading}
            className="flex items-center gap-2 h-10 px-3 rounded-xl text-xs font-medium transition-all cursor-pointer disabled:opacity-60"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{lastUpdated ? `Updated ${timeAgo(lastUpdated, now)}` : "Refresh"}</span>
          </button>

          <button
            onClick={exportRaw}
            disabled={exporting || !activeSiteId}
            className="flex items-center gap-2 h-10 px-3 rounded-xl text-xs font-medium transition-all cursor-pointer disabled:opacity-60"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}
            title="Download every pageview in this range as CSV"
          >
            <FileDown className={`w-4 h-4 ${exporting ? "animate-pulse" : ""}`} />
            <span className="hidden sm:inline">Export</span>
          </button>

          {activeSite && (
            <Link
              href={`/dashboard/sites/${activeSite.id}`}
              className="flex items-center gap-2 h-10 px-3 rounded-xl text-xs font-medium transition-all"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}
              title="Email reports, alerts, uptime, goals and sharing"
            >
              <Settings2 className="w-4 h-4" />
              <span className="hidden sm:inline">Site settings</span>
            </Link>
          )}

          <button
            onClick={() => setShowLogs(!showLogs)}
            className="flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-semibold transition-all cursor-pointer"
            style={{
              background: showLogs ? "var(--accent)" : "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              color: showLogs ? "#fff" : "var(--text-primary)",
            }}
          >
            <Activity className="w-4 h-4" />
            {showLogs ? "Hide Visitor Logs" : "Visitor Logs"}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl text-sm animate-fade-in" style={{ background: "var(--danger-muted)", color: "var(--danger)" }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="skeleton h-20 md:h-28 rounded-xl md:rounded-2xl" />
          ))}
          <div className="col-span-full skeleton h-56 md:h-72 rounded-xl md:rounded-2xl" />
        </div>
      ) : (
        <>
          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
            <StatCard
              icon={Users}
              label="Unique Visitors"
              value={uniqueVisitors}
              delta={prevOverview ? pctChange(uniqueVisitors, prevOverview.uniqueVisitors) : null}
              color="#22c55e"
              delay={0}
            />
            <StatCard
              icon={Eye}
              label="Total Views"
              value={totalViews}
              delta={prevOverview ? pctChange(totalViews, prevOverview.totalViews) : null}
              color="#6366f1"
              delay={50}
            />
            <StatCard
              icon={Layers}
              label="Views per Visitor"
              value={viewsPerVisitor ? viewsPerVisitor.toFixed(2) : "0"}
              delta={prevOverview ? pctChange(viewsPerVisitor, prevViewsPerVisitor) : null}
              color="#f59e0b"
              delay={100}
            />
            <StatCard
              icon={LogOut}
              label="Bounce Rate"
              value={engagement?.bounceRate != null ? `${engagement.bounceRate.toFixed(0)}%` : "—"}
              delta={engagement?.bounceRate != null && prevEngagement?.bounceRate != null ? pctChange(engagement.bounceRate, prevEngagement.bounceRate) : null}
              invertDelta
              color="#ef4444"
              delay={125}
            />
            <StatCard
              icon={Timer}
              label="Avg. Visit Time"
              value={formatDuration(engagement?.avgVisitSeconds)}
              delta={engagement?.avgVisitSeconds != null && prevEngagement?.avgVisitSeconds ? pctChange(engagement.avgVisitSeconds, prevEngagement.avgVisitSeconds) : null}
              color="#8b5cf6"
              delay={140}
            />
            <StatCard
              icon={Activity}
              label={`Live Now · ${live?.windowMinutes ?? 5} min`}
              value={live?.activeVisitors ?? 0}
              live={(live?.activeVisitors ?? 0) > 0}
              color="#10b981"
              delay={150}
            />
          </div>

          {/* Visitor Log Records */}
          {showLogs && (
            <div id="visitor-logs" className="card p-4 md:p-5 animate-fade-in space-y-4 scroll-mt-20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5" style={{ color: "var(--accent)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                    Visitor Log Records
                  </h3>
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: "var(--accent-muted)", color: "var(--accent)" }}>
                    {logsTotal} records
                  </span>
                </div>
                <button
                  onClick={() => setShowLogs(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-[var(--bg-secondary)] cursor-pointer"
                  style={{ color: "var(--text-muted)" }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Filters Toolbar */}
              <div className="grid grid-cols-2 md:flex md:flex-row md:items-center gap-2 md:gap-3">
                {/* Search */}
                <div className="relative col-span-2 md:flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search city, country, page, referrer..."
                    value={logsSearchInput}
                    onChange={(e) => setLogsSearchInput(e.target.value)}
                    className="w-full h-10 pl-9 pr-4 rounded-xl text-xs font-medium outline-none transition-all"
                    style={{
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>

                {/* Country Filter */}
                <select
                  value={logsCountry}
                  onChange={(e) => setLogsCountry(e.target.value)}
                  className="col-span-1 h-10 px-2 md:px-3.5 rounded-xl text-xs font-semibold outline-none cursor-pointer"
                  style={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <option value="">All Countries</option>
                  {countries.map((c) => (
                    <option key={c.country} value={c.country}>
                      {countryLabel(c.country)}
                    </option>
                  ))}
                </select>

                {/* Device Filter */}
                <select
                  value={logsDevice}
                  onChange={(e) => setLogsDevice(e.target.value)}
                  className="col-span-1 h-10 px-2 md:px-3.5 rounded-xl text-xs font-semibold outline-none cursor-pointer"
                  style={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <option value="">All Devices</option>
                  <option value="desktop">Desktop</option>
                  <option value="mobile">Mobile</option>
                  <option value="tablet">Tablet</option>
                </select>

                {/* Page Filter */}
                <select
                  value={logsPath}
                  onChange={(e) => setLogsPath(e.target.value)}
                  className="col-span-1 h-10 px-2 md:px-3.5 rounded-xl text-xs font-semibold outline-none cursor-pointer md:max-w-[150px]"
                  style={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <option value="">All Pages</option>
                  {pages.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.path}
                    </option>
                  ))}
                </select>

                {/* CSV Export */}
                <button
                  onClick={exportToCSV}
                  disabled={logs.length === 0}
                  className="col-span-1 flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                  style={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  Export page
                </button>
              </div>

              {/* Logs Table */}
              <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr style={{ background: "var(--bg-secondary)", color: "var(--text-muted)", borderBottom: "1px solid var(--border-subtle)" }}>
                      <th className="p-3 font-semibold w-10">#</th>
                      <th className="p-3 font-semibold">DATE / TIME</th>
                      <th className="p-3 font-semibold">LOCATION</th>
                      <th className="p-3 font-semibold">PAGE</th>
                      <th className="hidden sm:table-cell p-3 font-semibold">SOURCE</th>
                      <th className="hidden md:table-cell p-3 font-semibold">REFERRER</th>
                      <th className="hidden lg:table-cell p-3 font-semibold">SCREEN</th>
                      <th className="hidden lg:table-cell p-3 font-semibold">TIMEZONE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {logsLoading ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center" style={{ color: "var(--text-muted)" }}>
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-4 h-4 rounded-full border-2 border-t-transparent border-[var(--accent)] animate-spin" />
                            Loading visitor logs...
                          </div>
                        </td>
                      </tr>
                    ) : logs.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center" style={{ color: "var(--text-muted)" }}>
                          No visitor logs match your search.
                        </td>
                      </tr>
                    ) : (
                      logs.map((log, index) => {
                        const rowNum = (logsPage - 1) * logsLimit + index + 1;
                        const deviceIcon = log.device_type === "mobile" ? "📱" : log.device_type === "tablet" ? "📟" : "💻";
                        const dateFormatted = formatLogDate(log.created_at);
                        
                        return (
                          <tr
                            key={log.id}
                            onClick={() => {
                              setSelectedLog(log);
                              setShowRawJson(false);
                            }}
                            className="hover:bg-[var(--bg-surface)] transition-all cursor-pointer"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            <td className="p-3 font-medium text-[var(--text-muted)]">{rowNum}</td>
                            <td className="p-3 whitespace-nowrap">
                              {dateFormatted.dateTime}
                              <span className="hidden lg:inline text-[var(--text-muted)] ml-1">{dateFormatted.tzAbbr}</span>
                            </td>
                            <td className="p-3 font-semibold text-[var(--text-primary)]">
                              <span className="mr-1.5">{countryFlag((log.country || "").toUpperCase())}</span>
                              {log.city && log.city !== "Unknown" ? `${log.city}, ` : ""}{log.country}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded font-mono text-[10px]" style={{ background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                                {log.path}
                              </span>
                            </td>
                            <td className="hidden sm:table-cell p-3">
                              {log.utm_source ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold" style={{ background: "var(--success-muted)", color: "var(--success)" }}>
                                  {log.utm_source}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="hidden md:table-cell p-3 truncate max-w-[140px]" title={log.referrer}>
                              {log.referrer === "" || log.referrer === "direct" || log.referrer.toLowerCase() === "(direct)" ? (
                                <span style={{ color: "var(--text-muted)" }}>Direct</span>
                              ) : (
                                log.referrer
                              )}
                            </td>
                            <td className="hidden lg:table-cell p-3 whitespace-nowrap">
                              <span className="flex items-center gap-1">
                                <span>{deviceIcon}</span>
                                <span>{log.screen_w}x{log.screen_h}</span>
                              </span>
                            </td>
                            <td className="hidden lg:table-cell p-3 whitespace-nowrap">{log.timezone}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {logsTotal > logsLimit && (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Showing {Math.min(logsTotal, (logsPage - 1) * logsLimit + 1)}-{Math.min(logsTotal, logsPage * logsLimit)} of {logsTotal}
                  </span>
                  
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setLogsPage(1)}
                      disabled={logsPage === 1}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-[var(--bg-secondary)] border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer text-xs"
                    >
                      «
                    </button>
                    <button
                      onClick={() => setLogsPage(prev => Math.max(1, prev - 1))}
                      disabled={logsPage === 1}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-[var(--bg-secondary)] border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer text-xs"
                    >
                      ‹
                    </button>
                    <span className="h-8 px-3 rounded-lg flex items-center justify-center text-xs font-bold bg-[var(--accent)] text-white">
                      {logsPage}
                    </span>
                    <button
                      onClick={() => setLogsPage(prev => Math.min(Math.ceil(logsTotal / logsLimit), prev + 1))}
                      disabled={logsPage >= Math.ceil(logsTotal / logsLimit)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-[var(--bg-secondary)] border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer text-xs"
                    >
                      ›
                    </button>
                    <button
                      onClick={() => setLogsPage(Math.ceil(logsTotal / logsLimit))}
                      disabled={logsPage >= Math.ceil(logsTotal / logsLimit)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-all bg-[var(--bg-secondary)] border border-[var(--border-subtle)] disabled:opacity-40 cursor-pointer text-xs"
                    >
                      »
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <TrafficChart chartData={chartData} days={dates.days} rangeLabel={rangeLabel} empty={timeseries.length === 0} />

          <RealtimePanel data={realtime} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <GoalsPanel goals={goals} manageHref={activeSite ? `/dashboard/sites/${activeSite.id}?tab=goals` : undefined} />
            <EventsPanel events={events} selected={eventName} properties={eventProps} onSelect={selectEvent} />
            <CampaignsPanel data={campaigns} />
            <TimeOnPagePanel pages={engagement?.pages ?? []} />
          </div>

          {/* Rank lists & visual charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RankList
              title="Top Pages"
              icon={FileText}
              items={pages}
              labelKey="path"
              valueKey="views"
              delay={300}
              onItemClick={(item) => filterLogsBy({ path: item.path })}
              renderIcon={() => <FileText className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />}
            />
            <RankList
              title="Top Referrers"
              icon={Link2}
              items={referrers}
              labelKey="referrer"
              valueKey="views"
              delay={350}
              renderIcon={(item) => <ReferrerLogo referrer={item.referrer} />}
            />
            <CountryBarChart
              countries={countries}
              delay={400}
            />
            <RankList
              title="Top Cities"
              icon={MapPin}
              items={cities.filter((c) => c.city && c.city !== "Unknown")}
              labelKey="city"
              valueKey="views"
              delay={425}
              formatLabel={(item) => `${item.city}, ${countryName(item.country)}`}
              onItemClick={(item) => filterLogsBy({ country: item.country })}
              renderIcon={(item) => <span className="flex-shrink-0">{countryFlag(String(item.country).toUpperCase())}</span>}
              emptyText="No city data yet"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <DevicesDonut
              devices={devices}
              delay={450}
            />
            <RankList
              title="Browsers"
              icon={Compass}
              items={browsers}
              labelKey="name"
              valueKey="views"
              delay={475}
            />
            <RankList
              title="Operating Systems"
              icon={Cpu}
              items={operatingSystems}
              labelKey="name"
              valueKey="views"
              delay={500}
            />
          </div>

          {/* AI Insights */}
          <div className="card p-4 md:p-5 animate-fade-in" style={{ animationDelay: "500ms" }}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" style={{ color: "var(--accent)" }} />
                <h3 className="text-sm font-semibold">AI Insights</h3>
              </div>
              <button
                onClick={loadInsight}
                disabled={insightLoading}
                className="text-xs font-medium px-3 py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-50"
                style={{ background: "var(--accent-muted)", color: "var(--accent)" }}
              >
                {insightLoading ? "Analyzing..." : "Generate"}
              </button>
            </div>
            {insight ? (
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {insight}
              </p>
            ) : (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Click &quot;Generate&quot; for an AI-powered summary of your traffic trends.
              </p>
            )}
          </div>

          {/* Visitor Details Profile Modal */}
          {selectedLog && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              {/* Backdrop */}
              <div
                onClick={() => setSelectedLog(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-all"
              />
              
              {/* Modal Box */}
              <div className="card w-full max-w-2xl relative z-10 overflow-y-auto max-h-[90vh] animate-fade-in flex flex-col" style={{ background: "var(--bg-card)" }}>
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-400" />
                    <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
                      Visitor Details Profile
                    </h3>
                  </div>
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:bg-[var(--bg-secondary)] cursor-pointer"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Body Content */}
                <div className="p-4 md:p-6 space-y-6 overflow-y-auto">
                  {/* Location Information */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                      <Globe className="w-3.5 h-3.5 text-indigo-400" />
                      Location Information
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-[var(--bg-secondary)] p-3.5 rounded-xl border border-[var(--border-subtle)]">
                        <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Country</span>
                        <span className="text-base font-bold mt-1 block text-[var(--text-primary)]">
                          {selectedLog.country}
                        </span>
                      </div>
                      <div className="bg-[var(--bg-secondary)] p-3.5 rounded-xl border border-[var(--border-subtle)]">
                        <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">City</span>
                        <span className="text-base font-bold mt-1 block text-[var(--text-primary)]">
                          {selectedLog.city}
                        </span>
                      </div>
                      <div className="bg-[var(--bg-secondary)] p-3.5 rounded-xl border border-[var(--border-subtle)]">
                        <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Region</span>
                        <span className="text-base font-bold mt-1 block text-[var(--text-primary)]">
                          {selectedLog.region}
                        </span>
                      </div>
                      <div className="bg-[var(--bg-secondary)] p-3.5 rounded-xl border border-[var(--border-subtle)]">
                        <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Timezone</span>
                        <span className="text-base font-bold mt-1 block text-[var(--text-primary)]">
                          {selectedLog.timezone}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Traffic Source & Destination */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                      <Link2 className="w-3.5 h-3.5 text-indigo-400" />
                      Traffic Source & Destination
                    </div>
                    <div className="bg-[var(--bg-secondary)] p-4 rounded-xl border border-[var(--border-subtle)] space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Page Visited</span>
                          <span className="inline-block px-2.5 py-0.5 rounded font-mono text-xs mt-1" style={{ background: "var(--accent-muted)", color: "var(--accent)" }}>
                            {selectedLog.path}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Referrer</span>
                          <span className="text-sm font-semibold block mt-1 truncate text-[var(--text-primary)]" title={selectedLog.referrer}>
                            {selectedLog.referrer || "(direct)"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">UTM Source</span>
                          <span className="text-sm font-semibold block mt-1 text-[var(--text-primary)]">
                            {selectedLog.utm_source || "—"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Date & Time</span>
                          <span className="text-sm font-semibold block mt-1 text-[var(--text-primary)]">
                            {(() => {
                              const formatted = formatLogDate(selectedLog.created_at);
                              return `${formatted.dateTime}${formatted.tzAbbr}`;
                            })()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Client Technical Metadata */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                      <MonitorSmartphone className="w-3.5 h-3.5 text-indigo-400" />
                      Client Technical Metadata
                    </div>
                    <div className="bg-[var(--bg-secondary)] p-4 rounded-xl border border-[var(--border-subtle)] space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">Screen Resolution</span>
                          <span className="text-sm font-semibold block mt-1 text-[var(--text-primary)]">
                            {selectedLog.screen_w} x {selectedLog.screen_h}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">IP Address</span>
                          <span className="text-sm font-semibold block mt-1 text-[var(--text-primary)] font-mono break-all">
                            {selectedLog.ip_address}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] text-[var(--text-muted)] block font-bold uppercase">User Agent</span>
                        <span className="text-xs font-medium block mt-1 leading-relaxed text-[var(--text-secondary)] font-mono">
                          {selectedLog.user_agent}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Raw JSON viewer */}
                  <div className="pt-2">
                    <button
                      onClick={() => setShowRawJson(!showRawJson)}
                      className="text-xs font-semibold px-3 py-1.5 rounded-lg transition-all bg-[var(--bg-secondary)] border border-[var(--border-subtle)] cursor-pointer hover:bg-[var(--bg-surface)] text-[var(--text-primary)]"
                    >
                      {showRawJson ? "Hide Raw JSON" : "Show Raw JSON"}
                    </button>
                    {showRawJson && (
                      <pre className="mt-4 p-3.5 rounded-xl overflow-x-auto text-[10px] text-left leading-relaxed font-mono" style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-subtle)", color: "var(--text-secondary)" }}>
                        {JSON.stringify(selectedLog, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
