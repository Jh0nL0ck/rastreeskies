# 🎿 rastreeskies

Aplicación web full-stack para el **registro, localización en pistas y recuperación de esquís** mediante localizadores estilo *AirTag* y códigos QR inteligentes con modo de emergencia **SOS**.

> Proyecto personal escolar desplegado 100 % en **Cloudflare** (Workers + Static Assets + Cloudflare D1) con cartografía de pistas reales de **Grandvalira (Andorra)** sobre **OpenSnowMap**.
>
> 🌐 **Demo en producción:** https://app.rastreeskies.workers.dev

Consulta toda la documentación de decisiones, arquitectura, esquema SQL y hoja de ruta en [`PLAN_MAESTRO.md`](./PLAN_MAESTRO.md).

---

## Funcionalidades principales

- **Cuentas de usuario seguras:** registro e inicio de sesión con contraseñas cifradas (PBKDF2 vía Web Crypto API) y sesiones en cookies `HttpOnly` almacenadas en Cloudflare D1.
- **Panel "Mis Esquís":** registro de dispositivos con **icono + color identificativo**, historial reciente de recorrido y selector de estado (**Normal**, **Esquís perdidos**, **Emergencia SOS**).
- **Mapa desacoplado (`SkiMap`) con OpenSnowMap:** pistas reales (verdes, azules, rojas, negras) y remontes de **Grandvalira**, selector de sectores y capa topográfica opcional. Diseñado detrás de una interfaz neutra para poder añadir **Google Maps** en el futuro en un solo archivo.
- **Etiqueta QR privada y flujo de rescate:** código QR descargable por dispositivo (`/tag/:publicCode`). Protege los datos personales en modo normal/perdido, permite avisar al dueño (adjuntando ubicación) y solo desbloquea la ficha de contacto de emergencia cuando el dueño activa **SOS**.
- **Simulador de Balizas en Grandvalira:** reproduce bajadas por pistas reales de Soldeu, Grau Roig, El Tarter y Pas de la Casa, permite colocar pings con clic en el mapa o enviar el GPS real del navegador usando `POST /api/pings` (el mismo contrato agnóstico preparado para futuros localizadores ESP32).

---

## Stack tecnológico (Coste: 0 €)

- **Frontend:** React 19 + Vite + TypeScript + Tailwind CSS + Leaflet (OpenStreetMap + OpenSnowMap)
- **Backend:** Cloudflare Workers + Hono
- **Base de datos:** Cloudflare D1 (SQLite gestionado)
- **Despliegue:** Cloudflare Workers + Workers Static Assets

---

## Desarrollo local

```bash
# 1. Instalar dependencias
npm install

# 2. Aplicar migraciones en Cloudflare D1 local
npm run db:migrate:local

# 3. Arrancar servidor de desarrollo (React + Worker + D1 local)
npm run dev
```

## Despliegue en Cloudflare

```bash
# 1. Crear base de datos D1 remota (solo la primera vez) y copiar database_id en wrangler.jsonc
npx wrangler d1 create rastreeskies-db --location weur

# 2. Aplicar migración SQL en producción
npm run db:migrate:remote

# 3. Compilar y desplegar Worker + Frontend
npm run deploy
```

---

## Aviso de seguridad en montaña

`rastreeskies` es un proyecto educativo orientado a la recuperación de material y al registro del último punto conocido. Un localizador BLE/AirTag **no sustituye nunca a un ARVA/DVA** ni a un localizador satelital en actividades fuera de pista o rescate en avalanchas.

