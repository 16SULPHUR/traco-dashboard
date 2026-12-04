/**
 * Traco API client — wraps fetch calls to the Cloudflare Worker backend.
 * All dashboard endpoints require a Supabase JWT in the Authorization header.
 */

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787";

/** A token is either a user JWT or "share:<token>" for read-only public dashboards. */
function authHeader(token: string) {
  return token.startsWith("share:") ? `Share ${token.slice(6)}` : `Bearer ${token}`;
}

async function apiFetch<T = unknown>(
  path: string,
  token: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: authHeader(token),
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(
      (body as { error?: string }).error || `API error: ${res.status}`,
    );
  }

  return res.json() as Promise<T>;
}

// ── Sites ──

export interface Site {
  id: string;
  name: string;
  domain: string;
  api_key_prefix: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function createSite(
  token: string,
  data: { name: string; domain: string },
) {
  return apiFetch<{ success: boolean; site: Site; apiKey: string }>(
    "/api/sites",
    token,
    { method: "POST", body: JSON.stringify(data) },
  );
}

export async function listSites(token: string) {
  return apiFetch<{ success: boolean; sites: Site[] }>("/api/sites", token);
}

export async function deleteSite(token: string, siteId: string) {
  return apiFetch(`/api/sites/${siteId}`, token, { method: "DELETE" });
}

export async function rotateKey(token: string, siteId: string) {
  return apiFetch<{ success: boolean; apiKey: string; apiKeyPrefix: string }>(
    `/api/sites/${siteId}/rotate-key`,
    token,
    { method: "POST" },
  );
}

// ── Dashboard ──

export interface OverviewData {
  totalViews: number;
  uniqueVisitors: number;
  from: string;
  to: string;
}

export interface TimeseriesPoint {
  date: string;
  views: number;
  visitors: number;
}

export interface PageData {
  path: string;
  views: number;
  visitors: number;
}

export interface ReferrerData {
  referrer: string;
  views: number;
  visitors: number;
}

export interface CountryData {
  country: string;
  views: number;
  visitors: number;
}

export interface CityData {
  country: string;
  city: string;
  views: number;
}

export interface DeviceEntry {
  name: string;
  views: number;
}

export interface LiveData {
  activeVisitors: number;
  recentPageviews: number;
  windowMinutes: number;
}

export async function getOverview(token: string, siteId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiFetch<{ success: boolean; overview: OverviewData }>(
    `/api/dashboard/${siteId}/overview?${params}`,
    token,
  );
}

export async function getTimeseries(token: string, siteId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiFetch<{ success: boolean; timeseries: TimeseriesPoint[] }>(
    `/api/dashboard/${siteId}/timeseries?${params}`,
    token,
  );
}

export async function getTopPages(token: string, siteId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiFetch<{ success: boolean; pages: PageData[] }>(
    `/api/dashboard/${siteId}/pages?${params}`,
    token,
  );
}

export async function getTopReferrers(token: string, siteId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiFetch<{ success: boolean; referrers: ReferrerData[] }>(
    `/api/dashboard/${siteId}/referrers?${params}`,
    token,
  );
}

export async function getGeo(token: string, siteId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiFetch<{ success: boolean; countries: CountryData[]; cities: CityData[] }>(
    `/api/dashboard/${siteId}/geo?${params}`,
    token,
  );
}

export async function getDevices(token: string, siteId: string, from?: string, to?: string) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  return apiFetch<{
    success: boolean;
    devices: DeviceEntry[];
    browsers: DeviceEntry[];
    operatingSystems: DeviceEntry[];
  }>(`/api/dashboard/${siteId}/devices?${params}`, token);
}

export async function getLive(token: string, siteId: string) {
  return apiFetch<{ success: boolean; live: LiveData }>(
    `/api/dashboard/${siteId}/live`,
    token,
  );
}

export async function getInsights(token: string, siteId: string) {
  return apiFetch<{ success: boolean; insight: string }>(
    `/api/dashboard/${siteId}/insights`,
    token,
  );
}

// ── Visitor Log Records ──

export interface LogEntry {
  id: number | string;
  site_id: string;
  fingerprint: string;
  path: string;
  referrer: string;
  country: string;
  city: string;
  region: string;
  timezone: string;
  device_type: string;
  browser: string;
  os: string;
  screen_w: number;
  screen_h: number;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  user_agent: string;
  ip_address: string;
  created_at: string;
}

export interface LogsResponse {
  success: boolean;
  logs: LogEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export async function getLogs(
  token: string,
  siteId: string,
  params: {
    page?: number;
    limit?: number;
    search?: string;
    country?: string;
    device?: string;
    path?: string;
  }
) {
  const query = new URLSearchParams();
  if (params.page) query.set("page", params.page.toString());
  if (params.limit) query.set("limit", params.limit.toString());
  if (params.search) query.set("search", params.search);
  if (params.country) query.set("country", params.country);
  if (params.device) query.set("device", params.device);
  if (params.path) query.set("path", params.path);

  return apiFetch<LogsResponse>(
    `/api/dashboard/${siteId}/logs?${query}`,
    token,
  );
}

// ── Growth features ──

function rangeParams(from?: string, to?: string, extra?: Record<string, string>) {
  const p = new URLSearchParams(extra);
  if (from) p.set("from", from);
  if (to) p.set("to", to);
  return p.toString();
}

export interface NamedCount {
  name: string;
  views: number;
  visitors: number;
}

export async function getCampaigns(token: string, siteId: string, from?: string, to?: string) {
  return apiFetch<{ success: boolean; sources: NamedCount[]; mediums: NamedCount[]; campaigns: NamedCount[] }>(
    `/api/dashboard/${siteId}/campaigns?${rangeParams(from, to)}`,
    token,
  );
}

export interface EventEntry {
  name: string;
  count: number;
  visitors: number;
  value: number;
}

export interface EventProperty {
  prop: string;
  value: string;
  count: number;
}

export async function getEvents(token: string, siteId: string, from?: string, to?: string, name?: string) {
  return apiFetch<{ success: boolean; events: EventEntry[]; properties: EventProperty[] }>(
    `/api/dashboard/${siteId}/events?${rangeParams(from, to, name ? { name } : undefined)}`,
    token,
  );
}

export interface Engagement {
  bounceRate: number | null;
  avgVisitSeconds: number | null;
  avgPageSeconds: number | null;
  pages: { path: string; avgSeconds: number; samples: number }[];
}

export async function getEngagement(token: string, siteId: string, from?: string, to?: string) {
  return apiFetch<{ success: boolean; engagement: Engagement }>(
    `/api/dashboard/${siteId}/engagement?${rangeParams(from, to)}`,
    token,
  );
}

export interface Realtime {
  windowMinutes: number;
  pages: { name: string; visitors: number }[];
  countries: { name: string; visitors: number }[];
  referrers: { name: string; visitors: number }[];
  perMinute: { t: string; views: number }[];
}

export async function getRealtime(token: string, siteId: string) {
  return apiFetch<{ success: boolean } & Realtime>(`/api/dashboard/${siteId}/realtime`, token);
}

export interface GoalStat {
  id: number;
  name: string;
  kind: "event" | "path";
  match: string;
  conversions: number;
  hits: number;
  rate: number;
}

export async function getGoals(token: string, siteId: string, from?: string, to?: string) {
  return apiFetch<{ success: boolean; totalVisitors: number; goals: GoalStat[] }>(
    `/api/dashboard/${siteId}/goals?${rangeParams(from, to)}`,
    token,
  );
}

export async function createGoal(token: string, siteId: string, goal: { name: string; kind: "event" | "path"; match: string }) {
  return apiFetch<{ success: boolean }>(`/api/sites/${siteId}/goals`, token, { method: "POST", body: JSON.stringify(goal) });
}

export async function deleteGoal(token: string, siteId: string, goalId: number) {
  return apiFetch(`/api/sites/${siteId}/goals/${goalId}`, token, { method: "DELETE" });
}

export interface SiteSettings {
  email: string | null;
  effectiveEmail: string | null;
  reportFrequency: "off" | "daily" | "weekly";
  reportHourUtc: number;
  spikeAlerts: boolean;
  dropAlerts: boolean;
  uptimeEnabled: boolean;
  uptimeUrl: string | null;
  lastReportAt: string | null;
  excludeOwner?: boolean;
}

export async function getSiteSettings(token: string, siteId: string) {
  return apiFetch<{ success: boolean; settings: SiteSettings }>(`/api/sites/${siteId}/settings`, token);
}

export async function updateSiteSettings(token: string, siteId: string, patch: Partial<Omit<SiteSettings, "effectiveEmail" | "lastReportAt">>) {
  return apiFetch<{ success: boolean; settings: SiteSettings }>(`/api/sites/${siteId}/settings`, token, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function sendTestReport(token: string, siteId: string) {
  return apiFetch<{ success: boolean; sentTo: string }>(`/api/sites/${siteId}/settings/test-report`, token, { method: "POST" });
}

export interface Monitoring {
  uptime: {
    enabled: boolean;
    status: "up" | "down" | "unknown";
    since: string | null;
    lastCheckedAt: string | null;
    lastMs: number | null;
    uptime7d: number | null;
    avgMs7d: number | null;
    checks: { checked_at: string; ok: number; status: number; ms: number }[];
  };
  alerts: { kind: string; message: string; created_at: string }[];
}

export async function getMonitoring(token: string, siteId: string) {
  return apiFetch<{ success: boolean } & Monitoring>(`/api/sites/${siteId}/monitoring`, token);
}

export interface ShareLink {
  token: string;
  created_at: string;
}

export async function listShares(token: string, siteId: string) {
  return apiFetch<{ success: boolean; shares: ShareLink[] }>(`/api/sites/${siteId}/shares`, token);
}

export async function createShare(token: string, siteId: string) {
  return apiFetch<{ success: boolean; share: ShareLink }>(`/api/sites/${siteId}/shares`, token, { method: "POST" });
}

export async function deleteShare(token: string, siteId: string, shareToken: string) {
  return apiFetch(`/api/sites/${siteId}/shares/${shareToken}`, token, { method: "DELETE" });
}

export async function resolveShare(shareToken: string) {
  const res = await fetch(`${API_BASE}/api/share/${encodeURIComponent(shareToken)}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error || "Invalid share link");
  return body as { success: boolean; site: { id: string; name: string; domain: string } };
}

export async function downloadExport(token: string, siteId: string, from: string, to: string) {
  const res = await fetch(`${API_BASE}/api/dashboard/${siteId}/export?${rangeParams(from, to)}`, {
    headers: { Authorization: authHeader(token) },
  });
  if (!res.ok) throw new Error("Export failed");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `traco-${siteId}-${from}-to-${to}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
