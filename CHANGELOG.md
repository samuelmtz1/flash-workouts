# Changelog

## Sin publicar (release/0.2.0)

- Navegación del kit FLASH V3: Inicio, Programas, Explorar, Historial y Perfil. Historial junta el calendario y las métricas.
- Mapa muscular propio con vista frontal y posterior y 15 grupos; primario en naranja, secundario con trama.
- Explorar: el mapa filtra por músculo, con una lista de botones equivalente para teclado y lectores de pantalla.
- Token `muscle` para el mapa, ajustado en modo claro para llegar a 3:1.

## 0.1.0 (2026-11-02)

Base del proyecto.

- Proyecto Expo SDK 58 con Expo Router, exportado como PWA web.
- Sistema de diseño del documento Premium Fitness: tokens claro y oscuro, Sora, Manrope e IBM Plex Mono, con ajustes de contraste para cumplir WCAG AA.
- Tema según el sistema, con opción manual de claro u oscuro.
- Cinco secciones (Hoy, Entrenar, Progreso, Calendario, Perfil): barra inferior en móvil y barra lateral en escritorio.
- Onboarding con nombre obligatorio y estatura, peso, nivel y unidades opcionales.
- Perfil: cambiar nombre, tema y unidades, y borrar los datos del dispositivo.
- PWA: manifest, service worker con Workbox y un icono provisional.
- Seguridad: headers con CSP estricta para Cloudflare Workers, secretlint en pre-commit, gitleaks, CodeQL y Dependabot en GitHub.
