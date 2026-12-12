import { Hono } from "hono";
import { requireAuth, type AppEnv } from "../lib/auth";
import {
  ALLOWED_SOURCES,
  clampBattery,
  isValidCoord,
  type PingSource,
} from "../lib/validation";

export const pingRoutes = new Hono<AppEnv>();

pingRoutes.use("*", requireAuth);

// Agnostic location ingestion endpoint (Simulator, Mobile GPS, or future ESP32/OpenHaystack bridge)
pingRoutes.post("/", async (c) => {
  const user = c.get("user")!;
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const deviceId = typeof body.deviceId === "string" ? body.deviceId : "";
  if (!deviceId) {
    return c.json({ error: "Falta el campo deviceId." }, 400);
  }

  if (!isValidCoord(body.lat, body.lng)) {
    return c.json({ error: "Coordenadas lat/lng inválidas." }, 400);
  }

  const device = await c.env.DB.prepare(
    "SELECT id, battery_pct FROM devices WHERE id = ? AND user_id = ?"
  )
    .bind(deviceId, user.id)
    .first<{ id: string; battery_pct: number }>();

  if (!device) {
    return c.json({ error: "Dispositivo no encontrado." }, 404);
  }

  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const accuracyM =
    typeof body.accuracyM === "number" &&
    Number.isFinite(body.accuracyM) &&
    body.accuracyM > 0
      ? Math.min(5000, Math.round(body.accuracyM))
      : 12;
  const batteryPct = clampBattery(body.batteryPct, device.battery_pct);
  const source: PingSource = ALLOWED_SOURCES.includes(body.source)
    ? body.source
    : "simulator";
  const recordedAt = new Date().toISOString();

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO location_pings (device_id, lat, lng, accuracy_m, battery_pct, source, recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(deviceId, lat, lng, accuracyM, batteryPct, source, recordedAt),
    c.env.DB.prepare(
      `UPDATE devices
       SET last_lat = ?, last_lng = ?, battery_pct = ?, last_seen_at = ?
       WHERE id = ?`
    ).bind(lat, lng, batteryPct, recordedAt, deviceId),
  ]);

  return c.json(
    {
      ping: {
        deviceId,
        lat,
        lng,
        accuracyM,
        batteryPct,
        source,
        recordedAt,
      },
    },
    201
  );
});

