import { Hono } from "hono";
import { attachUserMiddleware, type AppEnv } from "./lib/auth";
import { authRoutes } from "./routes/auth";
import { deviceRoutes } from "./routes/devices";
import { pingRoutes } from "./routes/pings";
import { publicTagRoutes } from "./routes/publicTag";

const app = new Hono<AppEnv>();

app.use("/api/*", attachUserMiddleware);

app.get("/api/health", async (c) => {
  try {
    await c.env.DB.prepare("SELECT 1").first();
    return c.json({
      ok: true,
      app: "rastreeskies",
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        event: "healthcheck_failed",
        message: err instanceof Error ? err.message : String(err),
      })
    );
    return c.json({ ok: false, error: "Database unavailable" }, 500);
  }
});

app.route("/api/auth", authRoutes);
app.route("/api/devices", deviceRoutes);
app.route("/api/pings", pingRoutes);
app.route("/api/public", publicTagRoutes);

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      level: "error",
      event: "unhandled_api_error",
      path: c.req.path,
      method: c.req.method,
      message: err.message,
    })
  );
  return c.json({ error: "Error interno del servidor." }, 500);
});

app.notFound((c) => {
  return c.json({ error: "Ruta API no encontrada." }, 404);
});

export default app;

