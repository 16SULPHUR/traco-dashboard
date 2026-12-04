"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Activity, Compass, Cpu, Eye, FileText, Layers, Link2, LogOut, Timer, Users, ArrowUpRight, BarChart3 } from "lucide-react";
import * as api from "@/lib/api";
import {
  CountryBarChart,
  DevicesDonut,
  RANGES,
  RankList,
  ReferrerLogo,
  StatCard,
  TrafficChart,
  fillDays,
  pctChange,
  rangeDates,
  type Range,
} from "@/components/dashboard-ui";
import { CampaignsPanel, EventsPanel, GoalsPanel, TimeOnPagePanel, formatDuration } from "@/components/growth-panels";

interface Data {
  overview: api.OverviewData;
  prev: api.OverviewData | null;
  timeseries: api.TimeseriesPoint[];
  pages: api.PageData[];
  referrers: api.ReferrerData[];
  countries: api.CountryData[];
  devices: api.DeviceEntry[];
  browsers: api.DeviceEntry[];
  os: api.DeviceEntry[];
  live: api.LiveData | null;
  campaigns: Awaited<ReturnType<typeof api.getCampaigns>> | null;
  events: api.EventEntry[];
  engagement: api.Engagement | null;
  goals: api.GoalStat[];
}

export default function SharedDashboardPage() {
  const { token: shareToken } = useParams<{ token: string }>();
  const token = `share:${shareToken}`;
  const [site, setSite] = useState<{ id: string; name: string; domain: string } | null>(null);
  const [range, setRange] = useState<Range>("30d");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [eventName, setEventName] = useState("");
  const [eventProps, setEventProps] = useState<api.EventProperty[]>([]);
  const dates = useMemo(() => rangeDates(range), [range]);

  useEffect(() => {
    api
      .resolveShare(shareToken)
      .then((r) => setSite(r.site))
      .catch((e) => setError(e instanceof Error ? e.message : "Invalid link"));
  }, [shareToken]);

  const load = useCallback(async () => {
    if (!site) return;
    const { from, to, prevFrom, prevTo } = dates;
    const id = site.id;
    const opt = <T,>(p: Promise<T>) => p.catch(() => null);
    try {
      const [ov, prev, ts, pg, ref, geo, dev, lv, cmp, ev, eng, gl] = await Promise.all([
        api.getOverview(token, id, from, to),
        opt(api.getOverview(token, id, prevFrom, prevTo)),
        api.getTimeseries(token, id, from, to),
        api.getTopPages(token, id, from, to),
        api.getTopReferrers(token, id, from, to),
        api.getGeo(token, id, from, to),
        api.getDevices(token, id, from, to),
        opt(api.getLive(token, id)),
        opt(api.getCampaigns(token, id, from, to)),
        opt(api.getEvents(token, id, from, to)),
        opt(api.getEngagement(token, id, from, to)),
        opt(api.getGoals(token, id, from, to)),
      ]);
      setData({
        overview: ov.overview,
        prev: prev?.overview ?? null,
        timeseries: ts.timeseries,
        pages: pg.pages,
        referrers: ref.referrers,
        countries: geo.countries,
        devices: dev.devices,
        browsers: dev.browsers,
        os: dev.operatingSystems,
        live: lv?.live ?? null,
        campaigns: cmp,
        events: ev?.events ?? [],
        engagement: eng?.engagement ?? null,
        goals: gl?.goals ?? [],
      });
      setEventName("");
      setEventProps([]);
    } catch {
      setError("This dashboard couldn't be loaded. The link may have been revoked.");
    }
  }, [site, dates, token]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const selectEvent = async (name: string) => {
    setEventName(name);
    setEventProps([]);
    if (!name || !site) return;
    const r = await api.getEvents(token, site.id, dates.from, dates.to, name).catch(() => null);
    if (r) setEventProps(r.properties);
  };

  const chartData = useMemo(() => fillDays(data?.timeseries ?? [], dates.from, dates.days), [data, dates]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card p-8 text-center max-w-md">
          <BarChart3 className="w-10 h-10 mx-auto mb-3" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>{error}</p>
        </div>
      </div>
    );
  }

  const ov = data?.overview;
  const vpv = ov?.uniqueVisitors ? ov.totalViews / ov.uniqueVisitors : 0;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent)" }}>Public dashboard</p>
          <h1 className="text-2xl font-bold">{site?.name ?? "Loading…"}</h1>
          {site && (
            <a href={`https://${site.domain}`} target="_blank" rel="noreferrer" className="text-sm inline-flex items-center gap-1 hover:underline" style={{ color: "var(--text-muted)" }}>
              {site.domain} <ArrowUpRight className="w-3 h-3" />
            </a>
          )}
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]" role="tablist">
          {RANGES.map((r) => (
            <button
              key={r.key}
              role="tab"
              aria-selected={range === r.key}
              onClick={() => setRange(r.key)}
              className="text-xs font-semibold px-3 h-8 rounded-lg cursor-pointer"
              style={{ background: range === r.key ? "var(--accent)" : "transparent", color: range === r.key ? "#fff" : "var(--text-secondary)" }}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
          <div className="col-span-full skeleton h-72 rounded-2xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
            <StatCard icon={Users} label="Unique Visitors" value={ov!.uniqueVisitors} delta={data.prev ? pctChange(ov!.uniqueVisitors, data.prev.uniqueVisitors) : null} color="#22c55e" />
            <StatCard icon={Eye} label="Total Views" value={ov!.totalViews} delta={data.prev ? pctChange(ov!.totalViews, data.prev.totalViews) : null} color="#6366f1" />
            <StatCard icon={Layers} label="Views per Visitor" value={vpv ? vpv.toFixed(2) : "0"} color="#f59e0b" />
            <StatCard icon={LogOut} label="Bounce Rate" value={data.engagement?.bounceRate != null ? `${data.engagement.bounceRate.toFixed(0)}%` : "—"} color="#ef4444" />
            <StatCard icon={Timer} label="Avg. Visit Time" value={formatDuration(data.engagement?.avgVisitSeconds)} color="#8b5cf6" />
            <StatCard icon={Activity} label="Live Now" value={data.live?.activeVisitors ?? 0} live={(data.live?.activeVisitors ?? 0) > 0} color="#10b981" />
          </div>

          <TrafficChart chartData={chartData} days={dates.days} rangeLabel={range === "1d" ? "Today" : `Last ${dates.days} days`} empty={data.timeseries.length === 0} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RankList title="Top Pages" icon={FileText} items={data.pages} labelKey="path" valueKey="views" />
            <RankList title="Top Referrers" icon={Link2} items={data.referrers} labelKey="referrer" valueKey="views" renderIcon={(item) => <ReferrerLogo referrer={item.referrer} />} />
            <CountryBarChart countries={data.countries} />
            <CampaignsPanel data={data.campaigns} />
            {data.goals.length > 0 && <GoalsPanel goals={data.goals} />}
            <EventsPanel events={data.events} selected={eventName} properties={eventProps} onSelect={selectEvent} />
            <TimeOnPagePanel pages={data.engagement?.pages ?? []} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <DevicesDonut devices={data.devices} />
            <RankList title="Browsers" icon={Compass} items={data.browsers} labelKey="name" valueKey="views" />
            <RankList title="Operating Systems" icon={Cpu} items={data.os} labelKey="name" valueKey="views" />
          </div>
        </>
      )}

      <p className="text-center text-xs pt-4" style={{ color: "var(--text-muted)" }}>
        Privacy-friendly analytics by{" "}
        <Link href="/" className="underline" style={{ color: "var(--accent)" }}>Traco</Link>
      </p>
    </div>
  );
}
