# Musgo: plataforma gamificada para el Saber 11

Plataforma web pensada para celular que mezcla minijuegos con preguntas tipo **Saber 11 de Ciencias Naturales**. Cuando pierdes en un juego, una pregunta te da otra oportunidad. Incluye el clásico **Paso de Huarong** (Klotski), progreso guardado en **Neon (PostgreSQL serverless)** y despliegue en **Vercel**.

## Qué trae

| Módulo | Cómo funciona |
|---|---|
| **Bloques Musgo** | Puzzle 8×8: arrastras piezas, limpias filas y columnas, encadenas combos. Pierdes cuando ninguna pieza cabe. |
| **Pulso Neón** | Runner de un toque a 128 BPM: saltas púas y subes a bloques; la velocidad crece con la distancia. |
| **Tubos de Ensayo** | Ordenar líquidos por color con límite de movimientos. Los niveles se generan con semilla y un solucionador garantiza que tengan solución. |
| **Paso de Huarong** | El Klotski original con 23 niveles, desafío diario y pistas. |
| **Reto Saber 11** | Rondas de 5 preguntas. La selección es **adaptativa**: prioriza la competencia con menor acierto y ajusta la dificultad al nivel del estudiante (idea de la Zona de Desarrollo Próximo). |
| **Segunda oportunidad** | Al perder en un juego arcade aparece una pregunta (60 s). Si aciertas, sigues donde quedaste (máximo 2 por partida); si no, ves la explicación. |
| **Gamificación** | XP y niveles con rangos (Espora → Guardián del Bosque), esporas 🍄 canjeables por pistas, misiones diarias con recompensa, 24 logros, rachas y ranking por nivel, por juego y entre amigos. |
| **Diagnóstico** | Acierto por competencia (uso del conocimiento, explicación, indagación) y por componente (biológico, químico, físico, CTS). Cada respuesta queda registrada en `quiz_answers`, útil como "registro log" de la metodología. |

**Anti-trampa en lo nuevo:** la respuesta correcta nunca viaja al navegador antes de responder (`quiz_serves`); cada pregunta y cada partida se cierran una sola vez; el servidor mide el tiempo de cada partida y rechaza puntajes imposibles para ese tiempo.

**Diseño:** paleta *Cyber Moss* (`#1A1A1A`, `#D7FF44`, `#386641`, `#F2F2F2`), Space Grotesk + Atkinson Hyperlegible, barra de navegación inferior en celular, hojas modales y se puede instalar como app (manifest). El nombre se cambia en `src/lib/brand.ts`.

---

## Paso de Huarong (documentación original)

Juego web de bloques deslizantes inspirado en Klotski (Huarong Dao). Mueves piezas de madera para sacar la pieza dorada por la ranura de abajo con la menor cantidad de movimientos. Incluye login, progreso guardado en **Neon (PostgreSQL serverless)** y está listo para desplegar en **Vercel**.

---

## 1. Tecnología elegida y por qué

| Pieza | Elegí | Por qué | Descarté |
|---|---|---|---|
| Framework | **Next.js 16 (App Router) + TypeScript** | Frontend y backend en un solo proyecto. Vercel lo despliega sin configuración. El motor del juego en TS se comparte entre navegador y servidor. | *Vite + Express*: dos despliegues y más configuración. *Remix/SvelteKit*: válidos, pero Next es el camino más directo en Vercel. |
| Base de datos | **Neon** con `@neondatabase/serverless` (HTTP) | Funciona bien con funciones serverless que viven poco, porque no mantiene conexiones abiertas. | Driver `pg` clásico con pool: en serverless agota conexiones. |
| ORM | **Drizzle ORM + drizzle-kit** | Ligero, tipado, migraciones en SQL legible y soporte oficial para Neon HTTP. | *Prisma*: más pesado y con motor aparte. |
| Auth | **Sesiones propias**: bcrypt + token aleatorio en cookie httpOnly + tabla `sessions` | Es transparente (se puede explicar línea por línea en una sustentación), cerrar sesión invalida el token al instante y no hay que configurar un secreto extra. | *Auth.js*, *Better Auth* o *Neon Auth*: buenas opciones, pero esconden la lógica que conviene poder explicar en una sustentación. |
| Validación | **zod** | Todas las entradas del cliente se validan en el servidor. | |
| Pruebas | **Vitest** + script de humo de punta a punta | Rápidas y sin configuración extra. | Jest: más lento de configurar con ESM y TS. |
| Desarrollo local | **PGlite** (Postgres en WASM) | Puedes jugar en local **sin cuenta de Neon**: `DATABASE_URL="pglite:./.pglite"`. | Docker con Postgres: pesado para un portátil de estudiante. |
| Estilos | CSS propio + fuentes autoalojadas (Young Serif, Atkinson Hyperlegible) | Control total del tablero (madera, laca, animación de salida) sin depender de Google Fonts. | Tailwind: no hacía falta para una interfaz tan pequeña. |

## 2. Plan de implementación por fases

1. **Núcleo jugable (hecho).** Motor puro (`src/lib/game/engine.ts`): grilla, movimientos legales, deslizamiento de varias casillas como un solo movimiento, victoria y *replay* con deshacer. Solver BFS (`solver.ts`) que calcula el óptimo de cada nivel. Pruebas.
2. **Niveles con dificultad medida (hecho).** `scripts/generate-levels.ts` explora todo el espacio de estados de un conjunto de piezas, calcula la distancia óptima de cada estado a la meta y escoge tableros a 6, 8, 10… 150 movimientos. Así la curva de dificultad es real y no adivinada.
3. **Backend (hecho).** Esquema en Neon, registro/login/logout, intentos con tiempo medido por el servidor, verificación de la victoria con replay, pistas y guardado de progreso.
4. **Gamificación (hecho).** Estrellas, puntaje, mejores marcas, logros con recompensa, desafío diario con racha, clasificación global, de amigos y del día.
5. **Interfaz y feedback (hecho).** Arrastre con dedo o mouse, teclado, sonidos sintetizados, confeti y la pieza dorada saliendo por la ranura.
6. **Siguientes pasos posibles.** Ver la sección *Qué quedó fuera*.

## 3. Mecánicas de gamificación

| Mecánica | Estado | Cómo funciona |
|---|---|---|
| Niveles progresivos con desbloqueo secuencial | ✅ | 23 niveles en 5 categorías (Tutorial → Novato → Intermedio → Experto → Clásicos). El nivel N se abre al completar el N‑1, y **el servidor** lo verifica. |
| Puntuación por movimientos y tiempo + mejores marcas | ✅ | Eficiencia (hasta 1000) + velocidad (hasta 500) + bonus sin pistas (200). Se guardan por separado el mejor puntaje, la menor cantidad de movimientos y el mejor tiempo. |
| Estrellas según el óptimo | ✅ | 3 = óptimo sin pistas, 2 = hasta 50 % más que el óptimo, 1 = resuelto. El óptimo lo calcula el solver BFS, así que es exacto. |
| Logros / insignias | ✅ | 14 logros: primer nivel, sin deshacer, 10 niveles sin pistas, velocista, completar cada categoría, todas las estrellas, rachas… Varios regalan pistas. |
| Desafío diario + racha | ✅ | Un tablero igual para todos según la fecha de Colombia (30 tableros que rotan). Completarlo días seguidos sube la racha. |
| Clasificación global y de amigos | ✅ | Por estrellas totales y puntaje. Amigos = jugadores que sigues por su usuario. Hay además una tabla del desafío del día. |
| Pistas limitadas + recompensa por no usarlas | ✅ | Empiezas con 5 💡 (máximo 15). La pista es el siguiente movimiento óptimo calculado en el servidor. Usarla limita a 2 estrellas. Resolver un nivel sin pistas por primera vez da +1 💡. En el tutorial son gratis. |
| Feedback visual y sonoro | ✅ | La pieza sigue al dedo sin atravesar nada, se ajusta a la casilla con animación, suena un golpe de madera, la pieza dorada sale por la ranura, confeti y estrellas que aparecen una a una. Respeta "reducir movimiento" y tiene botón de silencio. |
| Tutorial gradual | ✅ | 3 niveles: arrastrar (1 movimiento), apartar piezas (2) y planear y usar deshacer o pistas (4), con instrucciones en pantalla. |

### Qué quedó fuera y por qué

- **Rachas por iniciar sesión**: premian abrir la app, no jugar. La racha está atada a **completar** el desafío diario.
- **Amistad con solicitud y aceptación**: se simplificó a "seguir" (unidireccional, como en muchos juegos móviles). La tabla de amigos funciona igual, con menos pantallas y estados.
- **Monedas o tienda**: en un puzzle de lógica distraen del objetivo. La única "moneda" son las pistas, que se ganan jugando bien.
- **Tableros diarios generados al azar cada día**: se usa un pool de 30 tableros con óptimo verificado. Generarlos en vivo podría dar tableros triviales o sin solución.

## 4. Seguridad y anti-trampa

- **El servidor no confía en el cliente.** Al terminar, el navegador envía la lista de acciones (incluidos los "deshacer"). El servidor la vuelve a jugar con el mismo motor, rechaza cualquier movimiento ilegal y confirma que la pieza dorada llegó a la meta.
- **El tiempo lo mide el servidor**, desde que se abre el intento hasta que se cierra. Las partidas imposiblemente rápidas se rechazan.
- **Cada intento se cierra una sola vez**, con un `UPDATE … WHERE finished_at IS NULL`, así que no se pueden enviar resultados dos veces.
- **Contraseñas**: bcrypt. **Sesiones**: token de 32 bytes en una cookie `httpOnly`, `SameSite=Lax` y `Secure` en producción. En la base solo se guarda el SHA‑256 del token.
- **Fuerza bruta**: máximo 8 fallos por usuario y 20 por IP cada 15 minutos. Se compara contra un hash de relleno aunque el usuario no exista, para no revelar cuáles existen.
- **CSRF**: las rutas `/api` exigen JSON y rechazan un `Origin` distinto al del sitio.
- **Validación**: todo pasa por zod (`src/lib/api.ts`). Los errores internos nunca se muestran al usuario.
- **Rutas protegidas**: `src/proxy.ts` redirige al login sin cookie, y cada página o API verifica la sesión real en la base.
- **Credenciales**: solo en variables de entorno. `.env*` está en `.gitignore`.

## 5. Ejecutar en local

Requisitos: Node.js 20.9 o superior.

```bash
npm install
cp .env.example .env.local
```

**Opción A, sin Neon (lo más rápido):** en `.env.local` deja solo

```
DATABASE_URL="pglite:./.pglite"
```

Las tablas se crean solas al arrancar.

**Opción B, con Neon:** pega tu cadena de conexión en `DATABASE_URL` (y opcionalmente la directa en `DATABASE_URL_UNPOOLED`) y crea las tablas:

```bash
npm run db:migrate
```

Luego:

```bash
npm run dev          # http://localhost:3000
npm test             # pruebas del motor, niveles y gamificación
npm run smoke        # con el servidor corriendo: prueba de punta a punta (24 verificaciones)
```

## 6. Desplegar en Vercel con Neon

1. Sube el proyecto a un repositorio de GitHub (sin `.env.local`).
2. En Vercel: **Add New → Project**, importa el repositorio. Detecta Next.js solo.
3. En el proyecto, ve a **Storage** (o al Marketplace), busca **Neon** e instálalo conectándolo a este proyecto. La integración crea la base y agrega `DATABASE_URL` (con pooler) y `DATABASE_URL_UNPOOLED` (directa) en *Settings → Environment Variables*.
   - Si ya tienes una base en Neon, agrega tú mismo `DATABASE_URL` en *Settings → Environment Variables* con la cadena de *Connect* en la consola de Neon.
4. Haz **Deploy**. `vercel.json` ejecuta `npm run db:migrate && npm run build`, así que las tablas se crean o actualizan en cada despliegue.
5. Para trabajar en local contra la misma base: `npx vercel env pull .env.local`.

> No uses `pglite:` en Vercel: el código lo bloquea a propósito, porque el disco de las funciones serverless no es persistente.

## 7. Estructura

```
src/
  lib/game/      engine.ts (reglas) · solver.ts (BFS) · levels.ts + levels.data.ts (generado)
                 scoring.ts · achievements.ts · daily.ts · service.ts (lógica del servidor)
  lib/auth/      session.ts (sesiones) · throttle.ts (anti fuerza bruta)
  lib/db/        schema.ts (tablas) · index.ts (Neon o PGlite)
  lib/arcade/    blocks.ts · tubes.ts (reglas puras de los minijuegos)
  lib/saber/     questions.ts (banco de preguntas + selección adaptativa, solo servidor)
  lib/platform/  service.ts (partidas arcade, preguntas, XP, misiones, tienda, logros)
  lib/progress.ts  niveles, rangos, recompensas y límites anti-trampa
  lib/api.ts     validación zod, CSRF, manejo de errores
  app/api/       auth/{register,login,logout} · attempts · attempts/[id]/{hint,complete} · friends
  app/           páginas: portada, login, registro, levels, play/[id], daily, leaderboard, achievements
  components/    Game.tsx (Huarong), arcade/ (Bloques, Pulso, Tubos, ReviveSheet), QuizCard, SaberPractice…
  proxy.ts       redirección de rutas protegidas
drizzle/         migraciones SQL
scripts/         generate-levels.ts · smoke.ts
tests/           engine · levels · gamification
```

Para cambiar o agregar niveles edita `scripts/generate-levels.ts` y ejecuta `npm run levels:generate`. Las pruebas vuelven a verificar el óptimo de cada tablero.
