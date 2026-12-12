import { Hono } from "hono";
import {
  clearSession,
  constantTimeStringEqual,
  createSession,
  hashPassword,
  requireAuth,
  verifyPassword,
  type AppEnv,
} from "../lib/auth";
import { generateId, isValidEmail, sanitizeText } from "../lib/validation";

export const authRoutes = new Hono<AppEnv>();

authRoutes.post("/register", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const requiredInvite = c.env.INVITE_CODE?.trim();
  if (requiredInvite) {
    const providedInvite = sanitizeText(body.inviteCode, 80);
    if (
      !providedInvite ||
      !constantTimeStringEqual(
        providedInvite.toUpperCase(),
        requiredInvite.toUpperCase()
      )
    ) {
      return c.json(
        {
          error:
            "Código de invitación incorrecto. Esta instancia privada requiere invitación para registrarse.",
        },
        403
      );
    }
  }

  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = sanitizeText(body.fullName, 120);
  const emergencyContactName = sanitizeText(body.emergencyContactName, 120);
  const emergencyContactPhone = sanitizeText(body.emergencyContactPhone, 40);

  if (!isValidEmail(email)) {
    return c.json({ error: "Introduce un correo electrónico válido." }, 400);
  }
  if (password.length < 6 || password.length > 128) {
    return c.json(
      { error: "La contraseña debe tener entre 6 y 128 caracteres." },
      400
    );
  }
  if (fullName.length < 2) {
    return c.json({ error: "Introduce tu nombre completo." }, 400);
  }

  const existing = await c.env.DB.prepare(
    "SELECT id FROM users WHERE email = ?"
  )
    .bind(email)
    .first();

  if (existing) {
    return c.json(
      { error: "Ya existe una cuenta registrada con ese correo." },
      409
    );
  }

  const userId = generateId("usr");
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();

  await c.env.DB.prepare(
    `INSERT INTO users (id, email, password_hash, full_name, emergency_contact_name, emergency_contact_phone, emergency_notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, '', ?)`
  )
    .bind(
      userId,
      email,
      passwordHash,
      fullName,
      emergencyContactName,
      emergencyContactPhone,
      now
    )
    .run();

  await createSession(c, userId);

  return c.json(
    {
      user: {
        id: userId,
        email,
        fullName,
        emergencyContactName,
        emergencyContactPhone,
        emergencyNotes: "",
        iceAlwaysVisible: false,
        createdAt: now,
      },
    },
    201
  );
});

authRoutes.post("/login", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const requiredInvite = c.env.INVITE_CODE?.trim();
  if (requiredInvite) {
    const providedInvite = sanitizeText(body.inviteCode, 80);
    if (
      !providedInvite ||
      !constantTimeStringEqual(
        providedInvite.toUpperCase(),
        requiredInvite.toUpperCase()
      )
    ) {
      return c.json(
        {
          error:
            "Código de invitación incorrecto. Esta instancia privada requiere invitación para registrarse.",
        },
        403
      );
    }
  }

  const email = sanitizeText(body.email, 160).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return c.json({ error: "Introduce correo y contraseña." }, 400);
  }

  const row = await c.env.DB.prepare(
    `SELECT id, email, password_hash, full_name, emergency_contact_name,
            emergency_contact_phone, emergency_notes, ice_always_visible, created_at
     FROM users WHERE email = ?`
  )
    .bind(email)
    .first<{
      id: string;
      email: string;
      password_hash: string;
      full_name: string;
      emergency_contact_name: string | null;
      emergency_contact_phone: string | null;
      emergency_notes: string | null;
      ice_always_visible: number | null;
      created_at: string;
    }>();

  if (!row || !(await verifyPassword(password, row.password_hash))) {
    return c.json({ error: "Correo o contraseña incorrectos." }, 401);
  }

  await createSession(c, row.id);

  return c.json({
    user: {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      emergencyContactName: row.emergency_contact_name ?? "",
      emergencyContactPhone: row.emergency_contact_phone ?? "",
      emergencyNotes: row.emergency_notes ?? "",
      iceAlwaysVisible: Boolean(row.ice_always_visible),
      createdAt: row.created_at,
    },
  });
});

authRoutes.post("/logout", async (c) => {
  await clearSession(c);
  return c.json({ ok: true });
});

authRoutes.get("/me", (c) => {
  return c.json({
    user: c.get("user"),
    inviteRequired: Boolean(c.env.INVITE_CODE?.trim()),
  });
});

authRoutes.patch("/profile", requireAuth, async (c) => {
  const user = c.get("user")!;
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return c.json({ error: "Cuerpo JSON inválido." }, 400);
  }

  const requiredInvite = c.env.INVITE_CODE?.trim();
  if (requiredInvite) {
    const providedInvite = sanitizeText(body.inviteCode, 80);
    if (
      !providedInvite ||
      !constantTimeStringEqual(
        providedInvite.toUpperCase(),
        requiredInvite.toUpperCase()
      )
    ) {
      return c.json(
        {
          error:
            "Código de invitación incorrecto. Esta instancia privada requiere invitación para registrarse.",
        },
        403
      );
    }
  }

  const fullName =
    body.fullName !== undefined
      ? sanitizeText(body.fullName, 120)
      : user.fullName;
  const emergencyContactName =
    body.emergencyContactName !== undefined
      ? sanitizeText(body.emergencyContactName, 120)
      : user.emergencyContactName;
  const emergencyContactPhone =
    body.emergencyContactPhone !== undefined
      ? sanitizeText(body.emergencyContactPhone, 40)
      : user.emergencyContactPhone;
  const emergencyNotes =
    body.emergencyNotes !== undefined
      ? sanitizeText(body.emergencyNotes, 400)
      : user.emergencyNotes;
  const iceAlwaysVisible =
    typeof body.iceAlwaysVisible === "boolean"
      ? body.iceAlwaysVisible
      : user.iceAlwaysVisible;

  if (fullName.length < 2) {
    return c.json({ error: "El nombre debe tener al menos 2 caracteres." }, 400);
  }

  await c.env.DB.prepare(
    `UPDATE users
     SET full_name = ?, emergency_contact_name = ?, emergency_contact_phone = ?, emergency_notes = ?, ice_always_visible = ?
     WHERE id = ?`
  )
    .bind(
      fullName,
      emergencyContactName,
      emergencyContactPhone,
      emergencyNotes,
      iceAlwaysVisible ? 1 : 0,
      user.id
    )
    .run();

  return c.json({
    user: {
      ...user,
      fullName,
      emergencyContactName,
      emergencyContactPhone,
      emergencyNotes,
      iceAlwaysVisible,
    },
  });
});

