# Changelog

## Sin versión (2026-12-16)

- Dependencias: `npm audit fix` actualiza `cross-spawn` y `ws` (vulnerabilidades crítica y alta en herramientas de Expo). La v0.2.0 y la v0.3.0 quedan publicadas.

## 0.3.0 (2026-11-02)

Inicio y modo entreno.

- Inicio con el Plan de hoy: día que toca según el calendario (semanal o rotación), semana y fase, aviso de descarga, nota de la semana, ejercicios y series, y "Elegir otro día". Estados de descanso con el próximo entrenamiento, plan por empezar, plan terminado y sesión en curso.
- Ritmo semanal: días entrenados contra la meta (los días con entrenamiento de la rutina), con los días de descanso en trama.
- Resumen antes de entrenar y check-in omitible en una hoja: dolor (círculo, triángulo y cuadrado con color y texto), sueño, ánimo y nota. El rojo muestra el criterio de detenerse y consultar.
- Entreno con contador por serie: un toque registra la serie, con repeticiones ajustables, peso opcional y "La vez pasada". Las biseries y superseries se alternan por ronda.
- Temporizador de descanso basado en hora de fin, con -15 s, +15 s (se recuerda por ejercicio) y saltar. 30 s entre ejercicios de una misma ronda.
- Cuenta regresiva en ejercicios por tiempo; se registra sola al terminar, salvo si es por lado.
- Lista del día para saltar a cualquier ejercicio, deshacer la última serie, salir sin perder la sesión, terminar o descartar. La pantalla se mantiene encendida donde el navegador lo permite.

## 0.2.0 (2026-11-02)

Rutinas, biblioteca y fichas. Versión recortada: la importación de PDF, la biblioteca completa, los videos y los links de rutina pasan a la v0.6.

- Navegación del kit FLASH V3: Inicio, Programas, Explorar, Historial y Perfil. Historial junta el calendario y las métricas.
- Mapa muscular propio con vista frontal y posterior y 15 grupos; primario en naranja, secundario con trama.
- Modelo de datos: biblioteca, rutina y sesión separadas. Calendario por rotación o semanal con fecha de inicio, fases con prescripción propia y semanas de descarga, módulos reutilizables, biseries, superseries y circuitos, y prescripción por semana (cardio e intervalos).
- IndexedDB local para rutinas y sesiones, sin dependencias. "Borrar mis datos" también lo vacía.
- Lector local por reglas: entiende el formato Flash (`docs/IMPORT-FORMAT.md`) y texto copiado de un PDF, ignora portadas y pies de página repetidos y marca en ámbar lo dudoso con su número de línea.
- Importador con vista previa en vivo, apertura de archivos de texto, fecha de inicio y "Copiar instrucciones para tu IA".
- Programas: lista de rutinas, rutina activa, detalle con la línea de semanas por fase (descargas con trama), días con la prescripción de cada fase, editar el texto y borrar.
- Biblioteca de 46 ejercicios con ficha: músculos en el mapa, equipo, 3 o 4 indicaciones, errores comunes, nota orientativa y fuentes (NSCA, ExRx, ACE).
- Explorar: búsqueda por nombre en español o inglés y filtro por músculo con el mapa o con botones.
- Rutina de ejemplo de cuerpo completo con peso corporal, marcada como ejemplo.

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
