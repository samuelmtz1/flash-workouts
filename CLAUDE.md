# CLAUDE.md: Flash Workouts

Contexto para cualquier sesión nueva de Claude en este repo. Léelo completo antes de tocar código. Lee también `AGENTS.md` (reglas de Expo: la API cambia en cada SDK, consulta la documentación de la versión instalada, no la memoria).

## Qué es

PWA para seguir rutinas de gimnasio. Lee una rutina (PDF o texto, sin formato estándar) y muestra qué toca hoy, la ficha de cada ejercicio (mapa muscular, indicaciones y video), un contador por serie con temporizador, un calendario mensual con una foto por día, y métricas y objetivos. La usan Samuel y otras personas, cada quien en su teléfono.

- App: https://flash-workouts.samymartinez01.workers.dev
- Repo (público): https://github.com/samuelmtz1/flash-workouts
- Plan original: `/Users/samuel/.claude/plans/tengo-un-proyecto-de-merry-meadow.md`. Plan del kit FLASH V3 (qué pieza entra en qué versión): `/Users/samuel/.claude/plans/read-these-files-and-cosmic-stream.md`. Los dos solo existen en la Mac de Samuel; las decisiones clave están abajo y en `docs/DESIGN.md`.

## Reglas no negociables

- **$0** de desarrollo, hosting y mantenimiento. Nada que requiera tarjeta o plan de pago.
- **Local-first:** los datos y las fotos nunca salen del dispositivo. Sin servidor, cuentas, analítica ni cookies.
- **Prohibidos los emojis** en la interfaz, el código, los datos, los commits y la documentación. Para estados usa iconos lineales (Ionicons).
- **Sin secretos en el repo** (es público). Ver `docs/SECURITY.md`. Las rutinas reales (PDFs) nunca se suben; los tests usan versiones anonimizadas.
- **Antislop en modo during:** el diseño sigue `docs/DESIGN.md`; cada versión cierra con el Delivery Gate (reporte PASS/FAIL con evidencia).
- Sin em dash en el texto de la interfaz. Sentence case en botones. Nada de números, testimonios ni contenido inventado.

## Cómo trabajar con Samuel

- Habla en **español**. La UI va en español; los nombres de ejercicios en español con el inglés como alias.
- Le gustan las decisiones en rondas numeradas con una recomendación cada una; responde "si" para aceptar.
- **Claude es el responsable del contenido** (biblioteca de ejercicios, indicaciones, videos). Samuel pide cambios en la conversación; nunca le pidas editar TypeScript.
- El contenido técnico sale de fuentes verificables (NSCA, ExRx, ACE) y se cita en `sources`.
- Antes de mover algo grande, pregunta. Cada versión cierra con una revisión de Samuel en su teléfono.

## Decisiones de producto cerradas

- **Kit FLASH V3 (2026-11-02):** se adoptan sus pantallas y su navegación (Inicio, Programas, Explorar, Historial, Perfil), cada pieza en su versión del roadmap. No se adoptan sus fotos, datos de ejemplo, copy en inglés, lima ni backend. Detalle en la sección "Kit FLASH V3" de `docs/DESIGN.md`. Del kit se toman layouts e interacciones, no su código (es HTML con `innerHTML` y estado global). El naranja `muscle` solo va en el mapa.
- **Usuarios:** cada persona en su teléfono. Las rutinas se comparten por link (fragmento `#` comprimido) o archivo. Sin panel de coach en v1.
- **Importación:** PDF (pdf.js en el navegador) o texto pegado, un lector local por reglas y un editor de revisión con lo dudoso en ámbar. Plan B: "Copiar instrucciones para tu IA", que devuelve el formato Flash (texto simple, `docs/IMPORT-FORMAT.md`).
- **Modelo:** calendario por rotación (Día 1..N) o semanal con fecha de inicio; fases/bloques con prescripción propia y descargas; módulos reutilizables (M1–M3); bloques de cardio. Biblioteca, rutina (plantilla) y sesión (ejecución) son entidades separadas.
- **"Etapa x3" (rutina Hydrax):** series seguidas por ejercicio; las biseries "A - B" se alternan por ronda; cualquier bloque se puede marcar como circuito.
- **Entreno:** contador **por serie** ("Serie 1 de 3", un toque = una serie), temporizador de descanso por ejercicio con ±15 s que recuerda el valor, cuenta regresiva en ejercicios por tiempo, peso opcional con "La vez pasada". Check-in omitible en una sola hoja: dolor (semáforo con icono de forma distinta, color y texto), sueño, ánimo y nota.
- **Ficha:** mapa muscular SVG propio (primario relleno, secundario con trama), fotos de free-exercise-db (dominio público) en duotono, 3–4 indicaciones, errores comunes, video curado en `youtube-nocookie.com` (los canales los aprueba Samuel).
- **Progreso:** peso con promedio de 7 días; medidas y pruebas **opcionales**; récords automáticos; racha semanal. Sin nutrición. Insignias y PIN/cifrado quedan para después de v1.
- **Calendario:** vista mensual con miniatura de la foto del día (recomprimida y sin EXIF/GPS) y collage del mes.
- **Imágenes:** sin fotos de stock; las únicas fotos editoriales son las del usuario.
- **Salud:** nota "orientativo" en onboarding y fichas; un rojo en el check-in muestra el criterio de detenerse y consultar.

## Stack

Expo SDK 58 (web, `web.output: "single"`), Expo Router con pestañas sin estilo propio (`expo-router/ui`), TypeScript strict con `noUncheckedIndexedAccess`, react-native-web, react-native-svg, zustand, Jest (`jest-expo/web`). Workbox genera el service worker después del export.

```bash
export PATH="$HOME/.local/node/bin:$PATH"   # Node no está en el PATH por defecto
npm run web          # desarrollo
npm run check        # tipos + lint + tests + secretos (correr antes de cada commit)
npm run build:web    # dist/ con service worker
npm run audit        # vulnerabilidades altas en dependencias de producción
npx wrangler dev --local-protocol https   # sirve dist/ con los headers reales de Cloudflare
npx expo install <paquete>                # siempre así, no npm install (versiones del SDK)
```

## Estructura

- `src/app/`: rutas. `(tabs)/` son las 5 secciones del kit FLASH V3: Inicio (`index.tsx`, Plan de hoy), Programas (`programs.tsx`), Explorar (`explore.tsx`), Historial (`history.tsx`, calendario y métricas) y Perfil. Fuera de las pestañas: `onboarding.tsx`, `import.tsx` (cargar o editar rutina), `routine/[id].tsx`, `exercise/[id].tsx` (ficha), `workout.tsx` (entreno) y `+not-found.tsx`.
- `src/components/ui/`: primitivas (Typography, Button, Field, Segmented, Layout, EmptyState, Hatch, Chip). `src/components/muscle/MuscleMap.tsx`: mapa muscular; sus regiones y lógica en `src/lib/muscles.ts`. `src/components/nav/NavButton.tsx`: botón de la navegación.
- `src/theme/`: `tokens.ts` (colores, fuentes, escala, espaciado; `muscle` solo para el mapa) y `ThemeProvider` (sistema, claro u oscuro; en web también pinta el fondo del documento y `--focus-ring`).
- `src/stores/preferences.ts`: perfil y preferencias en localStorage. `src/stores/training.ts`: rutinas, sesiones, rutina activa y descansos recordados, en memoria y guardados en IndexedDB (`src/lib/db`).
- `src/lib/`: lógica pura con tests en `__tests__/` (importa `describe/it/expect` de `@jest/globals`). `routine/`: modelo (`model.ts`), lector (`parse.ts`), calendario (`schedule.ts`), cola de series del entreno (`steps.ts`), sesiones (`sessions.ts`), Plan de hoy (`today.ts`) y textos del formato Flash (`flashFormat.ts`). `library/`: biblioteca de ejercicios y búsqueda de ficha por nombre o alias.
- `src/components/routine/` (tarjeta de día, línea de semanas) y `src/components/workout/` (check-in, serie, descanso, `useCountdown`).
- `public/`: `index.html` propio, `_headers`, `manifest.json`, `register-sw.js`, iconos.
- `docs/`: `DESIGN.md`, `SECURITY.md`, `IMPORT-FORMAT.md`. `docs/source/` está en `.gitignore` (material real de Samuel: los PDFs, el kit, su plan en formato Flash `plan-12-semanas.flash.txt` y pruebas locales en `local-tests/`).

## Despliegue

- **Cloudflare Workers con archivos estáticos** (no Pages). Worker `flash-workouts`, conectado a GitHub con Workers Builds: cada push a `main` despliega solo.
- Build command `npm run build:web`, deploy command `npx wrangler deploy`. `wrangler.jsonc` sirve `dist/` como SPA; `.node-version` fija Node 22.
- `public/_headers` se copia a `dist/` y Cloudflare lo aplica (CSP, HSTS, X-Frame-Options, etc.). Verificado en producción el 2026-11-02.

## Git y dependencias

- Rama `main`; ramas `release/x.y.z` para cada versión desde la v0.2, con tag `vx.y.z` al cerrarla.
- El hook `.githooks/pre-commit` corre secretlint y bloquea PDFs, `docs/source/` y `.env`. En un clon nuevo actívalo con `git config core.hooksPath .githooks`.
- CI en GitHub: `ci.yml` (check, audit, build, gitleaks) y `codeql.yml`. No hay `gh`: los PRs se fusionan con `git merge --no-ff` de la rama remota y push a `main` (GitHub los marca como fusionados). Borrar ramas remotas requiere permiso explícito.
- Dependabot ignora los saltos mayores de npm: Expo fija TypeScript, ESLint y React Native por SDK. Los saltos mayores se hacen al actualizar el SDK con `npx expo install --fix`.

## Lecciones técnicas (no repetir)

- **Hidratación de zustand:** con localStorage rehidrata de forma síncrona dentro de `create()`. No uses `onRehydrateStorage` para tocar el store; usa `usePreferencesHydrated()` (`persist.hasHydrated` y `onFinishHydration`).
- **`TabList` con `asChild`** aplica por defecto `flexDirection: 'row'` y `justifyContent: 'space-between'`. Fija ambos en la barra lateral.
- **Tamaño del build:** importa cada fuente por peso (`@expo-google-fonts/sora/700Bold`) e Ionicons como `@expo/vector-icons/Ionicons`. Importar los paquetes completos empaqueta todas las fuentes (el precache pasó de 9 MB a 2.4 MB).
- **Foco:** el anillo es CSS `:focus-visible` en `public/index.html`, no el estado `focused` de Pressable (aparece también con clic).
- **Contraste:** en modo claro usa los tokens `*Text` (`accentText`, `warningText`, etc.) para texto; el champagne `#B18B48` solo en rellenos con texto oscuro encima.
- **Rutas tipadas:** al agregar o renombrar una ruta, `tsc` falla hasta que Expo Router regenera `.expo/types/router.d.ts`. Arranca el servidor un momento (`CI=1 npx expo start --web`) y vuelve a correr `npm run check`.
- **Mapa muscular:** el SVG responde al toque pero no al teclado. Toda pantalla que lo use para seleccionar debe ofrecer lo mismo con botones (`Chip`), como Explorar. Los inactivos llevan contorno `textSecondary` a 0.35: sin él no se distinguen en modo claro.
- **Contraste de elementos gráficos:** un relleno que transmite información necesita 3:1 contra su fondo (no 4.5:1). Por eso `muscle` es `#DB502C` en claro.
- **Compilador de React en el lint:** `react-hooks/set-state-in-effect`, `purity` e `immutability` fallan con `setState` dentro de un efecto, `Date.now()` en el render o variables reasignadas en el render. Los temporizadores actualizan el estado desde el callback del intervalo (`useCountdown`).
- **IndexedDB en tests:** jsdom no trae `structuredClone`, que usa `fake-indexeddb`; el test le pone un polyfill con JSON.
- **`docs/source/` fuera de todo:** está excluida de `tsc`, ESLint, Jest, Prettier y secretlint (el kit trae TypeScript que no compila y base64). Las pruebas locales con material real viven en `docs/source/local-tests/` y se corren con `npx jest --testPathIgnorePatterns=/node_modules/ --runTestsByPath <archivo>`.
- **Playwright y pestañas:** las pantallas de las pestañas siguen montadas aunque estén ocultas; usa selectores `text=... >> visible=true`.
- **El `:` en la ruta rompe `npm run`:** la carpeta está dentro de `APPS : WEB`, y npm agrega `node_modules/.bin` al PATH, que usa `:` como separador. `tsc`, `expo` y el hook de pre-commit (secretlint) fallan con "command not found". Trabaja desde un enlace sin `:` y pon `node_modules/.bin` en el PATH: `ln -sfn "<carpeta>" <scratchpad>/fw && cd <scratchpad>/fw && export PATH="$PWD/node_modules/.bin:$HOME/.local/node/bin:$PATH"`.
- **Pruebas locales de headers:** la CSP incluye `upgrade-insecure-requests`, así que sobre `http://` Chrome intenta cargar recursos por HTTPS y fallan. Prueba con `wrangler dev --local-protocol https` e `ignoreHTTPSErrors`. Con `curl -I` sin headers de navegación (`Sec-Fetch-Mode: navigate`), las rutas SPA parecen no tener CSP: es un falso negativo.

## Entorno (Mac de Samuel)

- macOS 13 Intel, sin Homebrew. Node 22 en `~/.local/node` (antepón el PATH de arriba). No hay `gh`; `git push` usa la credencial de GitHub ya guardada.
- El nombre de la carpeta termina en espacio: `gym routine app `. Usa comillas.
- Verificación visual: `playwright-core` en el scratchpad con `chromium.launch({ channel: 'chrome' })`. Espera a que carguen las fuentes (por ejemplo, `getByText('Antes de empezar').waitFor()`) antes de tomar capturas; si no, salen en blanco. Para saltar el onboarding, inyecta el perfil con `addInitScript` en `localStorage['flash-workouts:preferences']` (`{ state: { profile: { name }, theme, units }, version: 1 }`). Captura en 390 y 1366 px y en los dos temas.
- Para que Samuel la vea en su teléfono sin desplegar: servir `dist/` en el puerto 8787 y abrir `http://<IP de la Mac>:8787` en la misma red Wi-Fi.

## Estado actual

- **v0.1.0 publicada** (2026-11-02, tag `v0.1.0`) y desplegada.
- **v0.2 recortada** (decidido con Samuel el 2026-11-02): solo lo que necesita el entreno. La importación de PDF, la biblioteca completa (~100), las fotos de free-exercise-db, los videos y los links de rutina pasan a la v0.6.
- **v0.2.0 lista** (tag local `v0.2.0`, rama `release/0.2.0`): modelo de datos, IndexedDB, lector y formato Flash, importador, Programas con detalle, biblioteca de 46 ejercicios con ficha, Explorar con búsqueda y rutina de ejemplo.
- **v0.3.0 lista** (rama `release/0.3.0`): Plan de hoy, ritmo semanal, resumen previo, check-in, entreno por serie, descanso por hora de fin y cuenta regresiva.
- **v0.2.0 y v0.3.0 publicadas** el 2026-12-16 (push de `main` y tags; CI verde; el sitio sirve la v0.3). Falta la revisión de Samuel en el teléfono.
- El lector se probó con las dos rutinas reales: Hydrax (rotación de 5 días, etapas x3 y biseries) se lee completa sin avisos salvo el nombre; el plan de 12 semanas de Samuel está transcrito en `docs/source/plan-12-semanas.flash.txt` y se lee sin avisos.

## Roadmap

Cada versión incluye las piezas del kit FLASH V3 que le tocan (entre paréntesis).

| Versión | Contenido                                                                                                                                                                                                                                                                                                                             | Estado                                                          |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| v0.1    | Base: tokens, fuentes, tema, 5 secciones con barra lateral en escritorio, onboarding, PWA, headers, CI, docs                                                                                                                                                                                                                          | Publicada (2026-11-02), falta revisión de Samuel en el teléfono |
| v0.2    | Navegación nueva, modelo de datos, IndexedDB, importación de texto, lector con tests, editor, formato Flash más instrucciones para IA, biblioteca inicial (46), mapa muscular, fichas, rutina demo (kit: Explorar con mapa, búsqueda y chips; ficha del ejercicio; tarjetas y detalle de Programas con la vista de semana o rotación) | Publicada (2026-12-16), falta revisión de Samuel                |
| v0.3    | Inicio con "Plan de hoy", modo entreno (contador de series, temporizador por ejercicio, peso opcional, la vez pasada), check-in (kit: ritmo semanal contra la meta, resumen antes de entrenar, temporizador basado en hora de fin)                                                                                                    | Publicada (2026-12-16), falta revisión de Samuel                |
| v0.4    | Historial: calendario mensual con fotos del usuario (sin EXIF), detalle del día, collage (kit: cuadrícula del calendario de fotos)                                                                                                                                                                                                    |                                                                 |
| v0.5    | Historial: peso con promedio de 7 días, medidas y pruebas opcionales, récords, racha (kit: tarjetas de métricas, volumen de 8 semanas, últimas sesiones)                                                                                                                                                                              |                                                                 |
| v0.6    | Importación de PDF (pdf.js), biblioteca de ~100 ejercicios, fotos de free-exercise-db en duotono, videos (abrir `frame-src` a youtube-nocookie), links de rutina (fragmento `#` comprimido)                                                                                                                                           |                                                                 |
| v1.0    | Respaldo `.flash` y avisos, accesibilidad, auditoría completa (seguridad, Delivery Gate, web-interface-guidelines), pulido (kit: nivel y meta semanal en Perfil, recorrido automatizado con Playwright)                                                                                                                               |                                                                 |

## Pendientes de Samuel

- Revisar la v0.1 en su teléfono (instalada con "Añadir a pantalla de inicio").
- Confirmar mayúsculas o sentence case en botones (hoy: sentence case).
- Logo propio (opcional; hoy hay un icono "FW" provisional).
- Aprobar la lista de canales de YouTube (al arrancar la v0.6).
- Revisar la v0.2 y la v0.3 en su teléfono (ya publicadas).
- Revisar o cerrar los PRs de Dependabot.
- Cargar su plan: pegar el texto de `docs/source/plan-12-semanas.flash.txt` en Programas, Cargar rutina.
- Revisar en el teléfono la navegación nueva y el mapa muscular de Explorar.
- Opcional: decidir si quiere favoritos y el brandmark de rayo del kit (hoy fuera).
