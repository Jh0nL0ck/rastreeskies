import { Hono } from "hono";
import type { AppEnv } from "../lib/auth";
import { isValidCoord, sanitizeText } from "../lib/validation";

export const publicTagRoutes = new Hono<AppEnv>();

// Public QR endpoint: protects owner privacy unless SOS emergency mode is active
publicTagRoutes.get("/tag/:publicCode", async (c) => {
  const publicCode = sanitizeText(c.req.param("publicCode"), 32).toUpperCase();
  if (!publicCode) {
    return c.json({ error: "Código de localizador inválido." }, 400);
  }

  const row = await c.env.DB.prepare(
    `SELECT d.id, d.public_code, d.name, d.brand_model, d.icon, d.color,
            d.status, d.notes, d.last_lat, d.last_lng, d.last_seen_at,
            u.full_name, u.emergency_contact_name, u.emergency_contact_phone,
            u.emergency_notes, u.ice_always_visible
     FROM devices d
     INNER JOIN users u ON u.id = d.user_id
     WHERE UPPER(d.public_code) = ?`
  )
    .bind(publicCode)
    .first<{
      id: string;
      public_code: string;
      name: string;
      brand_model: string | null;
      icon: string;
      color: string;
      status: string;
      notes: string | null;
      last_lat: number | null;
      last_lng: number | null;
      last_seen_at: string | null;
      full_name: string;
      emergency_contact_name: string | null;
      emergency_contact_phone: string | null;
      emergency_notes: string | null;
      ice_always_visible: number | null;
    }>();

  if (!row) {
    return c.json(
      { error: "No existe ningún localizador registrado con ese código." },
      404
    );
  }

  const ownerFirstName = row.full_name.trim().split(/\s+/)[0] || "Esquiador";
  const isSos = row.status === "sos";
  const isIce = Boolean(row.ice_always_visible);
  const hasEmergencyData = Boolean(
    row.emergency_contact_name ||
      row.emergency_contact_phone ||
      row.emergency_notes
  );

  const emergency = isSos
    ? {
        mode: "sos" as const,
        ownerFullName: row.full_name,
        contactName: row.emergency_contact_name ?? "",
        contactPhone: row.emergency_contact_phone ?? "",
        emergencyNotes: row.emergency_notes ?? "",
        lastLat: row.last_lat,
        lastLng: row.last_lng,
        lastSeenAt: row.last_seen_at,
      }
    : isIce && hasEmergencyData
      ? {
          mode: "ice" as const,
          ownerFullName: row.full_name,
          contactName: row.emergency_contact_name ?? "",
          contactPhone: row.emergency_contact_phone ?? "",
          emergencyNotes: row.emergency_notes ?? "",
          lastLat: null,
          lastLng: null,
          lastSeenAt: null,
        }
      : null;

  return c.json({
    tag: {
      publicCode: row.public_code,
      name: row.name,
      brandModel: row.brand_model ?? "",
      icon: row.icon,
      color: row.color,
      status: row.status,
      notes: row.notes ?? "",
      ownerFirstName,
      emergency,
    },
  });
});

publicTagRoutes.post("/tag/:publicCode/report", async (c) => {
  const publicCode = sanitizeText(c.req.param("publicCode"), 32).toUpperCase();
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const device = await c.env.DB.prepare(
    "SELECT id, status, battery_pct FROM devices WHERE UPPER(public_code) = ?"
  )
    .bind(publicCode)
    .first<{ id: string; status: string; battery_pct: number }>();

  if (!device) {
    return c.json({ error: "Localizador no encontrado." }, 404);
  }

  const finderName = sanitizeText(body.finderName, 100);
  const finderContact = sanitizeText(body.finderContact, 120);
  const message = sanitizeText(body.message, 500);

  if (finderName.length < 2) {
    return c.json({ error: "Indica tu nombre para avisar al dueño." }, 400);
  }
  if (message.length < 4) {
    return c.json(
      { error: "Escribe un breve mensaje indicando dónde encontraste los esquís." },
      400
    );
  }

  const hasCoords = isValidCoord(body.lat, body.lng);
  const lat = hasCoords ? Number(body.lat) : null;
  const lng = hasCoords ? Number(body.lng) : null;
  const now = new Date().toISOString();

  const statements = [
    c.env.DB.prepare(
      `INSERT INTO found_reports (device_id, finder_name, finder_contact, message, lat, lng, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`
    ).bind(device.id, finderName, finderContact, message, lat, lng, now),
  ];

  // Whenever a finder shares coordinates via QR, update the skis' last known location on the map
  if (hasCoords && lat !== null && lng !== null) {
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO location_pings (device_id, lat, lng, accuracy_m, battery_pct, source, recorded_at)
         VALUES (?, ?, ?, 25, ?, 'finder_qr', ?)`
      ).bind(device.id, lat, lng, device.battery_pct, now),
      c.env.DB.prepare(
        `UPDATE devices SET last_lat = ?, last_lng = ?, last_seen_at = ? WHERE id = ?`
      ).bind(lat, lng, now, device.id)
    );
  }

  await c.env.DB.batch(statements);

  return c.json(
    {
      ok: true,
      message:
        "¡Gracias! Tu aviso ha sido enviado de forma segura al propietario.",
    },
    201
  );
});

