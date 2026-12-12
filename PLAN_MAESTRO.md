# 🎿 PLAN MAESTRO — `rastreeskies`

> **Documento vivo del proyecto escolar**
> Este documento recoge la visión, decisiones técnicas, arquitectura, diseño de base de datos, plan de trabajo por fases y análisis de viabilidad de **`rastreeskies`**. Se actualizará tras cada hito completado y sirve como guion base para la memoria y exposición final de curso.

---

## 1. Resumen Ejecutivo y Objetivo

**`rastreeskies`** es una aplicación web full-stack para el **registro, localización y recuperación de esquís** mediante dispositivos localizadores estilo *AirTag* acoplados al material de esquí.

El proyecto aborda dos casos de uso reales en estaciones de esquí:
1. **Recuperación de material perdido o sustraído:** si el usuario pierde u olvida sus esquís (en pistas, cafetería, parking o taquillas), puede consultar su última ubicación, su recorrido reciente y activar un modo **Perdido** vinculado a un código QR pegado al localizador.
2. **Apoyo a la localización de personas (Modo Emergencia / SOS):** si un esquiador se extravía en la estación, localizar sus esquís puede aportar un **último punto conocido** y facilitar el contacto de emergencia a acompañantes o servicios de pista mediante un enlace/QR de rescate.

### Alcance del proyecto escolar (v1 — MVP)
* Plataforma web completa en producción con coste **0 €**.
* Autenticación de usuarios, gestión de dispositivos (esquís), mapa interactivo de pistas reales (**Grandvalira, Andorra**), códigos QR públicos con protección de privacidad y **Simulador realista de balizas** (más opción de enviar pings reales desde el GPS del móvil).
* Arquitectura **desacoplada y extensible**: preparada tanto para conectar hardware real (ESP32 / OpenHaystack) como para incorporar Google Maps en el futuro sin reescribir la aplicación.

---

## 2. Decisiones Tomadas y Justificación Técnica

*(Esta sección documenta el "por qué" de cada elección, muy útil para defender el proyecto en la presentación final).*

| Área | Decisión elegida | Alternativas evaluadas | Motivo de la decisión |
| :--- | :--- | :--- | :--- |
| **Nombre del proyecto** | `rastreeskies` | — | Descriptivo, memorable y con juego de palabras (*rastrear* + *skies*). |
| **Estrategia de Hardware** | **Opción A:** Plataforma real + Simulador realista (API lista para ESP32 futuro) | Opción B (ESP32 BLE propio) / Opción C (OpenHaystack + red Apple) | Evita bloqueos de hardware y la fragilidad de depender de Apple ID/protocolo no oficial de *Find My* en la demo escolar, manteniendo la API de ingesta (`/api/pings`) idéntica a la que usaría un localizador físico. |
| **Plataforma Cloud y BBDD** | **100 % Cloudflare** (Workers + Static Assets + **Cloudflare D1**) | Cloudflare + Supabase | Unifica frontend, API y base de datos SQL en una sola plataforma gratuita (0 €). Además, Cloudflare D1 **no se pausa tras 7 días de inactividad** (a diferencia del plan gratis de Supabase) y permite aprender y explicar la API y autenticación propia de principio a fin. |
| **Frontend** | **React + Vite + TypeScript + Tailwind CSS** | Next.js / Astro / HTML puro | Estándar moderno, rápido de desarrollar, tipado seguro con TypeScript e integración directa con Cloudflare Workers Static Assets. |
| **Backend / API** | **Cloudflare Worker + Hono** | Express en servidor externo / Supabase Edge Functions | Hono es el micro-framework ligero de referencia en Workers; permite servir `/api/*` y los archivos estáticos de React desde un único proyecto y despliegue. |
| **Cartografía / Mapa** | **Leaflet + OpenStreetMap + OpenSnowMap** (en componente `SkiMap` desacoplado) | Google Maps desde el inicio | Coste 0 € y **sin tarjeta bancaria**. Además, OpenSnowMap muestra **pistas reales (verdes, azules, rojas, negras) y remontes**, mucho más útil que un mapa convencional. Se aísla detrás de una interfaz estándar para poder cambiar/añadir Google Maps en un solo archivo más adelante. |
| **Estación escenario** | **Grandvalira (Andorra)** | Baqueira Beret / Sierra Nevada / Formigal | Gran dominio esquiable con excelente cobertura de pistas y remontes en OpenSnowMap. |
| **Identificación visual de esquís** | **Icono + color identificativo** | Subida de fotos reales (Cloudflare R2) | Simplifica la v1, reduce fricción al registrar un dispositivo y evita gestionar almacenamiento de archivos en la primera entrega (R2 queda como mejora opcional). |
| **Control de versiones** | **GitHub (repositorio público)** en cuenta `Jh0nL0ck` | Repositorio privado / sin Git | Permite historial completo de evolución del proyecto, código auditable por el profesorado y despliegue continuo (CI/CD) hacia Cloudflare. |

---

## 3. Análisis de Retos Reales y Limitaciones (Valor añadido para la memoria)

Un aspecto clave de ingeniería en este proyecto es conocer los límites reales de la tecnología propuesta:

1. **Limitaciones de OpenHaystack / Red *Find My* de Apple:**
   * Un ESP32 con firmware OpenHaystack emite balizas Bluetooth Low Energy (BLE) que los iPhones cercanos suben cifradas a Apple.
   * Apple no ofrece una API pública para descargar esos reportes; proyectos como *OpenHaystack* original dependían de plugins de Apple Mail que dejaron de funcionar en versiones modernas de macOS, obligando a soluciones alternativas (*Macless-Haystack*, *FindMy.py*) con cuentas Apple ID sujetas a bloqueos y retrasos de 10–30 minutos.
2. **Física de la señal en la nieve y seguridad en montaña:**
   * Bluetooth (2,4 GHz) se atenúa drásticamente bajo nieve húmeda y requiere que otro dispositivo receptor pase a ~10–30 metros.
   * **Conclusión honesta de seguridad:** un localizador tipo AirTag es excelente para recuperar esquís perdidos o robados en zonas transitadas de la estación, y útil como *último punto conocido*, pero **nunca sustituye a un ARVA/DVA** ni a un localizador satelital en rescate de avalanchas o fuera de pista.
3. **Batería en frío extremo:**
   * A temperaturas bajo cero (-5 °C / -15 °C), las baterías pierden capacidad rápidamente y un microcontrolador ESP32 consume significativamente más que un chip BLE dedicado como el de un AirTag comercial.
4. **Privacidad y anti-acoso (Stalking):**
   * Un usuario solo puede ver y gestionar sus propios localizadores (control estricto por sesión y propietario en el backend).
   * El código QR público pegado al esquí **nunca expone el teléfono ni el email personal del dueño** en modo normal o perdido; solo abre un formulario de aviso. Únicamente si el propio usuario activa el modo **SOS (Emergencia)** se muestra la información de contacto de emergencia configurada.

---

## 4. Arquitectura del Sistema

Toda la aplicación vive en un único proyecto desplegado en **Cloudflare Workers**, combinando los archivos estáticos compilados de React con el backend de Hono y la base de datos SQL **Cloudflare D1**.

```mermaid
flowchart TB
    subgraph Client["Navegador Web / Móvil"]
        UI["Frontend React + Vite + Tailwind"]
        Map["Componente SkiMap (Interfaz Neutra)"]
        OSM["Adaptador Leaflet + OpenSnowMap"]
        GMaps["Futuro Adaptador Google Maps"]
        Sim["Panel Simulador / GPS Móvil"]
        QRPage["Vista Pública QR (/tag/:codigo)"]
    end

    subgraph CF["Cloudflare (Plan Gratuito - 0 €)"]
        Assets["Workers Static Assets (HTML/JS/CSS)"]
        API["Cloudflare Worker (API Hono /api/*)"]
        D1[("Cloudflare D1 (SQLite)")]
    end

    subgraph External["Fuentes Externas"]
        Tiles["Tiles OpenStreetMap + OpenSnowMap"]
        FutureHW["Futuro: ESP32 / Puente OpenHaystack"]
    end

    UI --> Map
    Map --> OSM
    Map -.->|"Intercambiable"| GMaps
    OSM --> Tiles
    UI -->|"HTTPS JSON + Cookie HttpOnly"| API
    Sim -->|"POST /api/pings"| API
    QRPage -->|"GET/POST /api/public/tag/:codigo"| API
    FutureHW -.->|"POST /api/pings (mismo contrato)"| API
    CF --- Assets
    API -->|"SQL Parametrizado"| D1
```

### Principio clave 1: Mapa Desacoplado (`SkiMap`)
El resto de la aplicación nunca importa ni llama a Leaflet directamente. Solo interactúa con un contrato neutro:
* **Entradas:** lista de dispositivos (`id`, `name`, `lat`, `lng`, `status`, `color`, `icon`, `battery`, `lastSeen`), historial de puntos (`[{ lat, lng, recordedAt }]`), dispositivo seleccionado y centro inicial (Grandvalira).
* **Salidas:** eventos de selección de dispositivo o clic en el mapa (útil para colocar esquís en el simulador).
* Cambiar a Google Maps (o añadir un botón selector *OpenSnowMap / Google Maps*) solo requiere crear un nuevo archivo adaptador que implemente esa misma interfaz.

### Principio clave 2: Ingesta Agnóstica de Ubicaciones (`POST /api/pings`)
Tanto el simulador web, como el GPS del móvil o un futuro ESP32/OpenHaystack envían exactamente el mismo formato JSON autenticado:
```json
{
  "deviceId": "dev_...",
  "lat": 42.5427,
  "lng": 1.6736,
  "accuracyM": 12,
  "batteryPct": 87,
  "source": "simulator"
}
```

---

## 5. Diseño de la Base de Datos (Cloudflare D1 — SQLite)

```mermaid
erDiagram
    users ||--o{ sessions : "tiene"
    users ||--o{ devices : "registra"
    devices ||--o{ location_pings : "genera"
    devices ||--o{ found_reports : "recibe"

    users {
        TEXT id PK
        TEXT email UK
        TEXT password_hash
        TEXT full_name
        TEXT emergency_contact_name
        TEXT emergency_contact_phone
        TEXT emergency_notes
        TEXT created_at
    }

    sessions {
        TEXT token_hash PK
        TEXT user_id FK
        TEXT expires_at
        TEXT created_at
    }

    devices {
        TEXT id PK
        TEXT user_id FK
        TEXT public_code UK
        TEXT name
        TEXT brand_model
        TEXT tracker_uid
        TEXT icon
        TEXT color
        TEXT status
        INTEGER battery_pct
        REAL last_lat
        REAL last_lng
        TEXT last_seen_at
        TEXT notes
        TEXT created_at
    }

    location_pings {
        INTEGER id PK
        TEXT device_id FK
        REAL lat
        REAL lng
        REAL accuracy_m
        INTEGER battery_pct
        TEXT source
        TEXT recorded_at
    }

    found_reports {
        INTEGER id PK
        TEXT device_id FK
        TEXT finder_name
        TEXT finder_contact
        TEXT message
        REAL lat
        REAL lng
        INTEGER is_read
        TEXT created_at
    }
```

### Estados de un dispositivo (`devices.status`)
* `normal` (🟢): Estado habitual en uso o guardado.
* `lost` (🟠): Esquís perdidos. Destaca el pin en el mapa y muestra aviso prioritario al escanear el QR.
* `sos` (🔴): Emergencia / persona extraviada. Activa alerta visual máxima y habilita la ficha de contacto de emergencia y última ubicación en la página del QR/enlace de rescate.

---

## 6. Funcionalidades de la v1 y Rutas de la Aplicación

### Pantallas (Frontend)
1. **Landing / Acceso (`/`, `/login`, `/register`):** presentación clara de `rastreeskies`, inicio de sesión y registro de cuenta.
2. **Panel Principal — Mapa y Mis Esquís (`/dashboard`):**
   * Mapa interactivo centrado en **Grandvalira** con capa de pistas **OpenSnowMap** (y selector para activar/desactivar pistas o vista topográfica).
   * Lista lateral de esquís con su **icono + color identificativo**, batería, última actualización y estado (`Normal`, `Perdidos`, `SOS`).
   * Trazado del **historial reciente de recorrido** del esquí seleccionado.
   * Gestión completa: dar de alta nuevos esquís, editar datos, cambiar estado, ver avisos recibidos y abrir/descargar el **código QR**.
3. **Perfil y Datos de Emergencia (`/profile`):** nombre del esquiador, contacto de emergencia (nombre y teléfono) y notas médicas/útiles opcionales visibles solo en modo SOS.
4. **Simulador de Balizas (`/simulator`):**
   * Permite seleccionar cualquiera de los esquís del usuario y simular una bajada por pistas reales de **Grandvalira** (rutas predefinidas por sectores como Grau Roig, Soldeu, El Tarter o Pas de la Casa).
   * Control de velocidad, batería simulada, clic en el mapa para "teletransportar" un esquí o botón para enviar la **ubicación GPS real del dispositivo/móvil**.
5. **Página Pública del Código QR (`/tag/:publicCode`):**
   * Accesible sin iniciar sesión (pensada para quien escanea el QR pegado al esquí).
   * Muestra el nombre/icono/color del esquí y su estado.
   * Permite enviar un **aviso de hallazgo** al propietario (opcionalmente adjuntando la ubicación actual del móvil que lo encontró).
   * Si el dispositivo está en modo **`SOS`**, muestra la tarjeta destacada de **Emergencia** con el contacto de emergencia y la última coordenada registrada.

### Endpoints de la API (`/api/*`)
* **Auth:**
  * `POST /api/auth/register` — alta de usuario (hash PBKDF2 + salt vía Web Crypto).
  * `POST /api/auth/login` — inicio de sesión con cookie `HttpOnly`, `SameSite=Lax`, `Secure`.
  * `POST /api/auth/logout` — cierre de sesión y borrado en `sessions`.
  * `GET /api/auth/me` y `PATCH /api/auth/profile` — perfil y contacto de emergencia.
* **Dispositivos:**
  * `GET /api/devices` — listado de dispositivos del usuario (incluye contador de avisos sin leer).
  * `POST /api/devices` — registro de nuevo dispositivo/esquís (genera `public_code` único).
  * `PATCH /api/devices/:id` — actualización de datos, icono, color o estado (`normal`, `lost`, `sos`).
  * `DELETE /api/devices/:id` — baja de dispositivo.
  * `GET /api/devices/:id/pings` — historial de coordenadas recientes.
  * `GET /api/devices/:id/reports` y `PATCH /api/reports/:id/read` — avisos de hallazgo recibidos vía QR.
* **Ingesta de Localización (Simulador y futuro Hardware):**
  * `POST /api/pings` — registra nueva coordenada en `location_pings` y actualiza `last_lat`, `last_lng`, `battery_pct`, `last_seen_at` en `devices`.
* **Público (QR / Rescate):**
  * `GET /api/public/tag/:publicCode` — información pública segura según estado (`normal`/`lost`/`sos`).
  * `POST /api/public/tag/:publicCode/report` — envío de aviso "He encontrado estos esquís".

---

## 7. Estructura Inicial del Proyecto (Carpetas)

```text
rastreeskies/
├── PLAN_MAESTRO.md              # Este documento vivo
├── README.md                    # Resumen técnico para GitHub
├── package.json
├── vite.config.ts               # Build React + plugin Cloudflare
├── wrangler.jsonc / cloudflare.config.ts  # Config Worker + D1 + Static Assets
├── migrations/                  # Migraciones SQL de Cloudflare D1
│   └── 0001_initial_schema.sql
├── worker/                      # Backend Cloudflare Worker (Hono)
│   ├── index.ts                 # Entrada del Worker y enrutador API
│   ├── lib/
│   │   ├── auth.ts              # PBKDF2, tokens y cookies HttpOnly
│   │   └── validation.ts        # Validación de entradas
│   └── routes/
│       ├── auth.ts
│       ├── devices.ts
│       ├── pings.ts
│       └── publicTag.ts
└── src/                         # Frontend React + TypeScript + Tailwind
    ├── main.tsx
    ├── App.tsx
    ├── types/                   # Tipos compartidos (Device, Ping, Report...)
    ├── lib/
    │   ├── api.ts               # Cliente fetch tipado hacia /api/*
    │   └── grandvaliraRoutes.ts # Sectores y rutas de pistas reales para el simulador
    ├── components/
    │   ├── map/
    │   │   ├── types.ts         # Interfaz neutra SkiMapProps (desacoplada)
    │   │   ├── OpenSnowMapAdapter.tsx  # Implementación Leaflet + OpenSnowMap
    │   │   └── SkiMap.tsx       # Fachada única usada por toda la app
    │   ├── DeviceCard.tsx
    │   ├── DeviceFormModal.tsx
    │   ├── QrModal.tsx
    │   └── Navbar.tsx
    └── pages/
        ├── LandingPage.tsx
        ├── AuthPage.tsx
        ├── DashboardPage.tsx
        ├── SimulatorPage.tsx
        ├── ProfilePage.tsx
        └── PublicTagPage.tsx
```

---

## 8. Presupuesto Estimado

| Servicio | Plan | Coste | Notas |
| :--- | :--- | :---: | :--- |
| **GitHub** (`Jh0nL0ck/rastreeskies`) | Free (Público) | **0 €** | Control de versiones y respaldo. |
| **Cloudflare Workers + Static Assets** | Workers Free | **0 €** | Aloja el frontend React y la API Hono. |
| **Cloudflare D1** | Workers Free | **0 €** | Base de datos SQLite gestionada, sin pausa por inactividad. |
| **OpenStreetMap + OpenSnowMap** | Comunitario (con atribución) | **0 €** | Sin tarjeta bancaria; incluye pistas y remontes reales. |
| **TOTAL** | — | **0 €** | — |

---

## 9. Hoja de Ruta por Fases (Checklist de Progreso)

### Fase 0 — Definición y Validación de Entorno
- [x] Definir idea, alcance (Opción A) y funcionalidades de v1.
- [x] Elegir nombre del proyecto: **`rastreeskies`**.
- [x] Verificar acceso y autenticación en **GitHub (`Jh0nL0ck`)** y **Cloudflare**.
- [x] Definir stack definitivo: **100 % Cloudflare (Workers + D1)** + React/Vite/TS/Tailwind + **OpenSnowMap** en **Grandvalira**.
- [x] Redactar **`PLAN_MAESTRO.md`** como documento base vivo.

### Fase 1 — Inicialización del Repositorio e Infraestructura Cloudflare
- [x] Inicializar repositorio Git local y crear repositorio público `Jh0nL0ck/rastreeskies` en GitHub.
- [x] Crear estructura base del proyecto (React + Vite + TypeScript + Tailwind + Cloudflare Worker con Hono).
- [x] Configurar base de datos **Cloudflare D1** (`rastreeskies-db`) en `wrangler.jsonc` y entorno local.
- [x] Verificar compilación (`tsc -b && vite build`) y ejecución local con `@cloudflare/vite-plugin`.
- [x] Crear instancia remota de D1 (`rastreeskies-db`, región `weur`) y primer despliegue en producción en Cloudflare (`https://app.rastreeskies.workers.dev`).

### Fase 2 — Base de Datos D1, Autenticación y API REST
- [x] Crear y aplicar migración SQL inicial (`migrations/0001_initial_schema.sql`) en D1 local.
- [x] Implementar autenticación segura con Web Crypto (PBKDF2 100.000 iteraciones + sal) + cookies `HttpOnly` y gestión de perfil/emergencia.
- [x] Implementar endpoints CRUD de dispositivos (`/api/devices`), ingesta agnóstica de pings (`/api/pings`) y endpoints públicos de QR (`/api/public/tag/:publicCode`).
- [x] Probar todos los endpoints de extremo a extremo verificando privacidad del QR y aislamiento entre usuarios.

### Fase 3 — Frontend Principal y Mapa Desacoplado (OpenSnowMap + Grandvalira)
- [x] Diseñar interfaz limpia con temática alpina/nieve (responsive para ordenador y móvil).
- [x] Construir pantallas de Landing, Login/Registro y Perfil de Emergencia SOS.
- [x] Implementar componente desacoplado `SkiMap` con `OpenSnowMapAdapter` centrado en **Grandvalira** (capas OSM + relieve topográfico + pistas OpenSnowMap + accesos rápidos por sector + atribución obligatoria).
- [x] Construir Dashboard "Mis Esquís": alta/edición con **icono + color**, marcadores personalizados, historial de recorrido y cambio de estado (`Normal` / `Perdido` / `SOS`).

### Fase 4 — Sistema de Código QR Público y Flujo de Rescate / Hallazgo
- [x] Generar códigos QR descargables (PNG) desde el panel para cada dispositivo (`QrModal`).
- [x] Construir página pública `/tag/:publicCode` (aviso "He encontrado estos esquís" con GPS/demo + vista de emergencia solo en modo `SOS`).
- [x] Mostrar bandeja de avisos recibidos en el Dashboard del propietario con localización directa en el mapa y actualización automática del último punto en modo `Perdido`/`SOS`.

### Fase 5 — Simulador de Balizas en Grandvalira
- [x] Definir 4 rutas realistas por sectores de **Grandvalira** (Soldeu, Grau Roig, El Tarter y Pas de la Casa) con interpolación fluida.
- [x] Construir panel `/simulator` con reproducción automática de trayectorias, consumo simulado de batería, colocación manual con clic en el mapa, botón de **GPS real del navegador/móvil** y consola en vivo de pings `POST /api/pings`.
- [x] Conectar actualización automática en vivo (cada 4 s) en el Dashboard para ver moverse los esquís en directo durante la demo.

### Fase 6 — Pruebas Finales, Despliegue en Producción y Preparación de Exposición
- [x] Pruebas completas de extremo a extremo en local (registro → alta de esquí → ping simulador → privacidad QR normal → activación SOS → aviso QR → aislamiento entre usuarios).
- [x] Revisión de seguridad (PBKDF2, cookies `HttpOnly`, aislamiento `WHERE user_id = ?`, exclusión de `PP.txt` en `.gitignore`, atribución OpenSnowMap).
- [x] Publicación del código inicial en el repositorio público `https://github.com/Jh0nL0ck/rastreeskies`.
- [x] Aplicar migraciones (`0001` y `0002`) en Cloudflare D1 remoto y desplegar la app en producción: **`https://app.rastreeskies.workers.dev`**.
- [ ] Preparar guion de demostración de 5 minutos para la exposición escolar.

### Fase 7 — Evolución Futura (Opcional / Post-v1)
- [ ] Añadir segundo adaptador `GoogleMapsAdapter.tsx` dentro de `src/components/map/` con selector en la UI.
- [ ] Integración de hardware real: ESP32 con beacon BLE propio o puente OpenHaystack / FindMy.py enviando pings a `POST /api/pings`.
- [ ] Subida opcional de fotos reales de los esquís con Cloudflare R2.

---

## 10. Registro de Progreso (Bitácora)

| Fecha | Fase | Hito completado |
| :--- | :--- | :--- |
| 2026-12-08 | Fase 0 | Ideación inicial, análisis de opciones (OpenHaystack vs. Simulador), elección del nombre `rastreeskies` y verificación de accesos. |
| 2026-12-12 | Fase 0 | Cierre de decisiones técnicas (100 % Cloudflare Workers + D1, OpenSnowMap en Grandvalira, icono + color, repo público) y creación del `PLAN_MAESTRO.md`. |
| 2026-12-12 | Fases 1–5 | Creación del repo público `Jh0nL0ck/rastreeskies`, esquema D1 (`0001_initial_schema.sql`), Worker API Hono + Auth PBKDF2, frontend React + Tailwind, mapa desacoplado `SkiMap` (OpenSnowMap en Grandvalira), página pública QR/SOS y Simulador de bajadas. Todas las pruebas E2E locales superadas (`tsc -b`, `vite build` y suite API/privacidad). |
| 2026-12-12 | Fase 6 (ajustes UX) | Añadido borrado/limpieza de avisos QR, botón permanente de etiqueta QR, actualización automática del marcador al recibir ubicación por QR en cualquier estado (`normal`/`lost`/`sos`), **Modo ICE (*In Case of Emergency*)** opcional en Perfil SOS (`migrations/0002_add_ice_mode.sql`), motor del simulador persistente en segundo plano (`SimulatorContext`) y auto-enfoque del mapa al marcar un dispositivo como **Perdidos** o **SOS**. |
| 2026-12-12 | Fase 6 (producción) | Subdominio `rastreeskies.workers.dev` configurado, base de datos remota Cloudflare D1 `rastreeskies-db` creada en Europa Occidental (`weur`), migraciones aplicadas y aplicación desplegada y verificada en producción en **`https://app.rastreeskies.workers.dev`**. |
| 2026-12-12 | Fase 6 (seguridad) | Añadida protección de registro mediante secreto de Cloudflare Workers (`INVITE_CODE`, nunca almacenado en GitHub) y límite máximo de 15 localizadores por cuenta para prevenir registros no autorizados. |

