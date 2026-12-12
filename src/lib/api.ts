import type {
  Device,
  DeviceIcon,
  DeviceStatus,
  FoundReport,
  LocationPing,
  PingSource,
  PublicTagInfo,
  User,
} from "../types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof data?.error === "string"
        ? data.error
        : `Error de servidor (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}

export const api = {
  auth: {
    me: () =>
      request<{ user: User | null; inviteRequired: boolean }>("/api/auth/me"),
    register: (payload: {
      email: string;
      password: string;
      fullName: string;
      inviteCode?: string;
      emergencyContactName?: string;
      emergencyContactPhone?: string;
    }) =>
      request<{ user: User }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      request<{ user: User }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    logout: () =>
      request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
    updateProfile: (payload: {
      fullName?: string;
      emergencyContactName?: string;
      emergencyContactPhone?: string;
      emergencyNotes?: string;
      iceAlwaysVisible?: boolean;
    }) =>
      request<{ user: User }>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
  },

  devices: {
    list: () => request<{ devices: Device[] }>("/api/devices"),
    create: (payload: {
      name: string;
      brandModel?: string;
      trackerUid?: string;
      icon: DeviceIcon;
      color: string;
      notes?: string;
      initialLat?: number;
      initialLng?: number;
    }) =>
      request<{ device: Device }>("/api/devices", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (
      id: string,
      payload: Partial<{
        name: string;
        brandModel: string;
        trackerUid: string;
        icon: DeviceIcon;
        color: string;
        status: DeviceStatus;
        notes: string;
      }>
    ) =>
      request<{ device: Device }>(`/api/devices/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    remove: (id: string) =>
      request<{ ok: boolean }>(`/api/devices/${id}`, { method: "DELETE" }),
    pings: (id: string) =>
      request<{ pings: LocationPing[] }>(`/api/devices/${id}/pings`),
    clearPings: (id: string) =>
      request<{ ok: boolean }>(`/api/devices/${id}/pings`, {
        method: "DELETE",
      }),
    reports: (id: string) =>
      request<{ reports: FoundReport[] }>(`/api/devices/${id}/reports`),
    markReportRead: (reportId: number) =>
      request<{ ok: boolean }>(`/api/devices/reports/${reportId}/read`, {
        method: "PATCH",
      }),
    deleteReport: (reportId: number) =>
      request<{ ok: boolean }>(`/api/devices/reports/${reportId}`, {
        method: "DELETE",
      }),
    clearReports: (deviceId: string) =>
      request<{ ok: boolean }>(`/api/devices/${deviceId}/reports`, {
        method: "DELETE",
      }),
  },

  pings: {
    send: (payload: {
      deviceId: string;
      lat: number;
      lng: number;
      accuracyM?: number;
      batteryPct?: number;
      source?: PingSource;
    }) =>
      request<{ ping: LocationPing }>("/api/pings", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  publicTag: {
    get: (publicCode: string) =>
      request<{ tag: PublicTagInfo }>(
        `/api/public/tag/${encodeURIComponent(publicCode)}`
      ),
    sendReport: (
      publicCode: string,
      payload: {
        finderName: string;
        finderContact?: string;
        message: string;
        lat?: number;
        lng?: number;
      }
    ) =>
      request<{ ok: boolean; message: string }>(
        `/api/public/tag/${encodeURIComponent(publicCode)}/report`,
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
  },
};

