import { Hono } from "hono";
import { requireAuth, type AppEnv } from "../lib/auth";
import {
  ALLOWED_ICONS,
  ALLOWED_STATUSES,
  clampBattery,
  generateId,
  generatePublicCode,
  isValidCoord,
  isValidHexColor,
  sanitizeText,
  type DeviceIcon,
  type DeviceStatus,
} from "../lib/validation";

interface DeviceRow {
  id: string;
  user_id: string;
  public_code: string;
  name: string;
  brand_model: string | null;
  tracker_uid: string | null;
  icon: string;
  color: string;
  status: string;
  battery_pct: number;
  last_lat: number | null;
  last_lng: number | null;
  last_seen_at: string | null;
  notes: string | null;
  created_at: string;
  unread_reports?: number;
}

function mapDevice(row: DeviceRow) {
  return {
    id: row.id,
    publicCode: row.public_code,
    name: row.name,
    brandModel: row.brand_model ?? "",
    trackerUid: row.tracker_uid ?? "",
    icon: row.icon,
    color: row.color,
    status: row.status as DeviceStatus,
    batteryPct: row.battery_pct,
    lastLat: row.last_lat,
    lastLng: row.last_lng,
    lastSeenAt: row.last_seen_at,
    notes: row.notes ?? "",
    createdAt: row.created_at,
    unreadReportsCount: Number(row.unread_reports ?? 0),
  };
}

export const deviceRoutes = new Hono<AppEnv>();

deviceRoutes.use("*", requireAuth);

deviceRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const result = await c.env.DB.prepare(
    `SELECT d.*,
            (SELECT COUNT(*) FROM found_reports r WHERE r.device_id = d.id AND r.is_read = 0) AS unread_reports
     FROM devices d
     WHERE d.user_id = ?
     ORDER BY d.created_at DESC`
  )
    .bind(user.id)
    .all<DeviceRow>();

  return c.json({ devices: result.results.map(mapDevice) });
});

deviceRoutes.post("/", async (c) => {
  const user = c.get("user")!;
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const name = sanitizeText(body.name, 80);
  const brandModel = sanitizeText(body.brandModel, 100);
  const trackerUid = sanitizeText(body.trackerUid, 80);
  const notes = sanitizeText(body.notes, 300);
  const icon = ALLOWED_ICONS.includes(body.icon)
    ? (body.icon as DeviceIcon)
    : "ski";
  const color =
    typeof body.color === "string" && isValidHexColor(body.color)
      ? body.color
      : "#0284c7";
  const batteryPct = clampBattery(body.batteryPct, 100);

  if (name.length < 2) {
    return c.json(
      { error: "Pon un nombre a tus esquís o localizador (mín. 2 caracteres)." },
      400
    );
  }

  const countRow = await c.env.DB.prepare(
    "SELECT COUNT(*) AS total FROM devices WHERE user_id = ?"
  )
    .bind(user.id)
    .first<{ total: number }>();

  if (Number(countRow?.total ?? 0) >= 15) {
    return c.json(
      { error: "Has alcanzado el límite máximo de 15 localizadores por cuenta." },
      400
    );
  }

  const id = generateId("dev");
  const publicCode = generatePublicCode();
  const now = new Date().toISOString();

  // Optional initial placement (e.g. Grandvalira Grau Roig base)
  const hasInitialPos = isValidCoord(body.initialLat, body.initialLng);
  const lastLat = hasInitialPos ? Number(body.initialLat) : null;
  const lastLng = hasInitialPos ? Number(body.initialLng) : null;
  const lastSeenAt = hasInitialPos ? now : null;

  const statements = [
    c.env.DB.prepare(
      `INSERT INTO devices
        (id, user_id, public_code, name, brand_model, tracker_uid, icon, color, status, battery_pct, last_lat, last_lng, last_seen_at, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'normal', ?, ?, ?, ?, ?, ?)`
    ).bind(
      id,
      user.id,
      publicCode,
      name,
      brandModel,
      trackerUid,
      icon,
      color,
      batteryPct,
      lastLat,
      lastLng,
      lastSeenAt,
      notes,
      now
    ),
  ];

  if (hasInitialPos && lastLat !== null && lastLng !== null) {
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO location_pings (device_id, lat, lng, accuracy_m, battery_pct, source, recorded_at)
         VALUES (?, ?, ?, 12, ?, 'simulator', ?)`
      ).bind(id, lastLat, lastLng, batteryPct, now)
    );
  }

  await c.env.DB.batch(statements);

  return c.json(
    {
      device: {
        id,
        publicCode,
        name,
        brandModel,
        trackerUid,
        icon,
        color,
        status: "normal" as DeviceStatus,
        batteryPct,
        lastLat,
        lastLng,
        lastSeenAt,
        notes,
        createdAt: now,
        unreadReportsCount: 0,
      },
    },
    201
  );
});

deviceRoutes.patch("/:id", async (c) => {
  const user = c.get("user")!;
  const deviceId = c.req.param("id");
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const existing = await c.env.DB.prepare(
    `SELECT d.*,
            (SELECT COUNT(*) FROM found_reports r WHERE r.device_id = d.id AND r.is_read = 0) AS unread_reports
     FROM devices d
     WHERE d.id = ? AND d.user_id = ?`
  )
    .bind(deviceId, user.id)
    .first<DeviceRow>();

  if (!existing) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }

  const name =
    body.name !== undefined ? sanitizeText(body.name, 80) : existing.name;
  const brandModel =
    body.brandModel !== undefined
      ? sanitizeText(body.brandModel, 100)
      : (existing.brand_model ?? "");
  const trackerUid =
    body.trackerUid !== undefined
      ? sanitizeText(body.trackerUid, 80)
      : (existing.tracker_uid ?? "");
  const notes =
    body.notes !== undefined
      ? sanitizeText(body.notes, 300)
      : (existing.notes ?? "");
  const icon =
    body.icon !== undefined && ALLOWED_ICONS.includes(body.icon)
      ? (body.icon as DeviceIcon)
      : existing.icon;
  const color =
    body.color !== undefined &&
    typeof body.color === "string" &&
    isValidHexColor(body.color)
      ? body.color
      : existing.color;
  const status =
    body.status !== undefined && ALLOWED_STATUSES.includes(body.status)
      ? (body.status as DeviceStatus)
      : (existing.status as DeviceStatus);

  if (name.length < 2) {
    return c.json({ error: "El nombre debe tener al menos 2 caracteres." }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE devices
     SET name = ?, brand_model = ?, tracker_uid = ?, icon = ?, color = ?, status = ?, notes = ?
     WHERE id = ? AND user_id = ?`
  )
    .bind(
      name,
      brandModel,
      trackerUid,
      icon,
      color,
      status,
      notes,
      deviceId,
      user.id
    )
    .run();

  return c.json({
    device: mapDevice({
      ...existing,
      name,
      brand_model: brandModel,
      tracker_uid: trackerUid,
      icon,
      color,
      status,
      notes,
    }),
  });
});

deviceRoutes.delete("/:id", async (c) => {
  const user = c.get("user")!;
  const deviceId = c.req.param("id");
  const result = await c.env.DB.prepare(
    "DELETE FROM devices WHERE id = ? AND user_id = ?"
  )
    .bind(deviceId, user.id)
    .run();

  if (!result.meta.changes) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }
  return c.json({ ok: true });
});

deviceRoutes.get("/:id/pings", async (c) => {
  const user = c.get("user")!;
  const deviceId = c.req.param("id");

  const owned = await c.env.DB.prepare(
    "SELECT id FROM devices WHERE id = ? AND user_id = ?"
  )
    .bind(deviceId, user.id)
    .first();

  if (!owned) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }

  const rows = await c.env.DB.prepare(
    `SELECT id, device_id, lat, lng, accuracy_m, battery_pct, source, recorded_at
     FROM location_pings
     WHERE device_id = ?
     ORDER BY recorded_at DESC
     LIMIT 120`
  )
    .bind(deviceId)
    .all<{
      id: number;
      device_id: string;
      lat: number;
      lng: number;
      accuracy_m: number;
      battery_pct: number;
      source: string;
      recorded_at: string;
    }>();

  const pings = rows.results.reverse().map((p) => ({
    id: p.id,
    deviceId: p.device_id,
    lat: p.lat,
    lng: p.lng,
    accuracyM: p.accuracy_m,
    batteryPct: p.battery_pct,
    source: p.source,
    recordedAt: p.recorded_at,
  }));

  return c.json({ pings });
});

deviceRoutes.delete("/:id/pings", async (c) => {
  const user = c.get("user")!;
  const deviceId = c.req.param("id");

  const owned = await c.env.DB.prepare(
    "SELECT id FROM devices WHERE id = ? AND user_id = ?"
  )
    .bind(deviceId, user.id)
    .first();

  if (!owned) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }

  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM location_pings WHERE device_id = ?").bind(
      deviceId
    ),
    c.env.DB.prepare(
      "UPDATE devices SET last_lat = NULL, last_lng = NULL, last_seen_at = NULL WHERE id = ?"
    ).bind(deviceId),
  ]);

  return c.json({ ok: true });
});

deviceRoutes.get("/:id/reports", async (c) => {
  const user = c.get("user")!;
  const deviceId = c.req.param("id");

  const owned = await c.env.DB.prepare(
    "SELECT id FROM devices WHERE id = ? AND user_id = ?"
  )
    .bind(deviceId, user.id)
    .first();

  if (!owned) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }

  const rows = await c.env.DB.prepare(
    `SELECT id, device_id, finder_name, finder_contact, message, lat, lng, is_read, created_at
     FROM found_reports
     WHERE device_id = ?
     ORDER BY created_at DESC
     LIMIT 50`
  )
    .bind(deviceId)
    .all<{
      id: number;
      device_id: string;
      finder_name: string;
      finder_contact: string | null;
      message: string;
      lat: number | null;
      lng: number | null;
      is_read: number;
      created_at: string;
    }>();

  return c.json({
    reports: rows.results.map((r) => ({
      id: r.id,
      deviceId: r.device_id,
      finderName: r.finder_name,
      finderContact: r.finder_contact ?? "",
      message: r.message,
      lat: r.lat,
      lng: r.lng,
      isRead: Boolean(r.is_read),
      createdAt: r.created_at,
    })),
  });
});

deviceRoutes.patch("/reports/:reportId/read", async (c) => {
  const user = c.get("user")!;
  const reportId = Number(c.req.param("reportId"));
  if (!Number.isInteger(reportId)) {
    return c.json({ error: "ID de aviso inválido." }, 400);
  }

  const result = await c.env.DB.prepare(
    `UPDATE found_reports
     SET is_read = 1
     WHERE id = ?
       AND device_id IN (SELECT id FROM devices WHERE user_id = ?)`
  )
    .bind(reportId, user.id)
    .run();

  if (!result.meta.changes) {
    return c.json({ error: "Aviso no encontrado." }, 404);
  }

  return c.json({ ok: true });
});

deviceRoutes.delete("/reports/:reportId", async (c) => {
  const user = c.get("user")!;
  const reportId = Number(c.req.param("reportId"));
  if (!Number.isInteger(reportId)) {
    return c.json({ error: "ID de aviso inválido." }, 400);
  }

  const result = await c.env.DB.prepare(
    `DELETE FROM found_reports
     WHERE id = ?
       AND device_id IN (SELECT id FROM devices WHERE user_id = ?)`
  )
    .bind(reportId, user.id)
    .run();

  if (!result.meta.changes) {
    return c.json({ error: "Aviso no encontrado." }, 404);
  }

  return c.json({ ok: true });
});

deviceRoutes.delete("/:id/reports", async (c) => {
  const user = c.get("user")!;
  const deviceId = c.req.param("id");

  const owned = await c.env.DB.prepare(
    "SELECT id FROM devices WHERE id = ? AND user_id = ?"
  )
    .bind(deviceId, user.id)
    .first();

  if (!owned) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }

  await c.env.DB.prepare("DELETE FROM found_reports WHERE device_id = ?")
    .bind(deviceId)
    .run();

  return c.json({ ok: true });
});

