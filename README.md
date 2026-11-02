# Flash Workouts

Una app web para seguir tu rutina de gimnasio: qué toca hoy, cómo se hace cada ejercicio y cuánto llevas. Funciona en el teléfono como app instalada y sin conexión.

- Sin cuentas ni servidores: tus datos y fotos se quedan en tu dispositivo.
- Gratis, sin anuncios ni analítica.

App: https://flash-workouts.samymartinez01.workers.dev

Secciones: Inicio (qué toca hoy), Programas (tu rutina), Explorar (mapa muscular y biblioteca de ejercicios), Historial (calendario con fotos y métricas) y Perfil.

Estado: v0.1 publicada. La v0.2 está en curso: ya tiene la navegación nueva y el mapa muscular en Explorar; faltan la importación de rutinas, la biblioteca y las fichas.

## Desarrollo

Requiere Node 22.

```bash
npm install
git config core.hooksPath .githooks   # activa el escaneo de secretos antes de cada commit
npm run web                           # servidor de desarrollo
npm run check                         # tipos, lint, tests y secretos
npm run build:web                     # build estático en dist/ con service worker
```

## Publicación (Cloudflare Workers)

Se despliega solo con cada push a `main` (Workers Builds conectado a GitHub).

- Build command: `npm run build:web`
- Deploy command: `npx wrangler deploy`
- La configuración está en `wrangler.jsonc` (sirve `dist/` como SPA) y la versión de Node en `.node-version`.

Los headers de seguridad están en `public/_headers`. Ver `docs/SECURITY.md`.

## Documentación

- `docs/DESIGN.md`: sistema de diseño, incluido qué se adopta del kit FLASH V3 y qué no.
- `docs/SECURITY.md`: modelo de amenazas, headers y checklist.
- `CHANGELOG.md`: cambios por versión.
