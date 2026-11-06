# Formato Flash

Texto simple con el que Flash Workouts guarda y lee una rutina. Es lo que el importador muestra para editar y lo que devuelve "Copiar instrucciones para tu IA" (`src/lib/routine/flashFormat.ts`). El lector (`src/lib/routine/parse.ts`) también acepta texto copiado de un PDF sin este formato y marca en ámbar lo que no entiende.

## Ejemplo

```
# Plan de prueba
Autor: Coach de ejemplo
Calendario: semanal
Inicio: 2026-10-26
Descanso: 90 s
Fase: Bloque 1 · Base, 4 semanas, descarga al final
Fase: Bloque 2, 4 semanas, descarga al final
Descarga: 2 series
Semana 1: 3 series · RIR 3

## Módulo M1 · Tobillos y rodillas
1. Rodilla a la pared: 2x10/lado · pausa de 2 s

## Lunes · Superior A · Módulo M1
### A · superserie
- A1 Dominadas | 4x3-5 · bajada 3 s · descanso 2 min | 5x4-7
- A2 Fondos | 3x6-10 | -
### Etapa II x3
- Press banca x 5
- Tibialis raise - Equilibrio a una pierna x 10 - 12s

## Miércoles · Cardio
- Zona 2 en cuesta | 30-40 min | 40-50 min
  S2: 35 min · trote 1 min, caminata 3
Módulo: M1

## Domingo · Descanso
```

## Encabezado

| Línea                                        | Significado                                                                               |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `# Nombre`                                   | Nombre de la rutina. Si falta, el importador lo pide.                                     |
| `Autor: ...`                                 | Coach o autor (opcional).                                                                 |
| `Calendario: semanal` o `rotación`           | Si falta, es semanal cuando los días son días de la semana y rotación en otro caso.       |
| `Inicio: AAAA-MM-DD`                         | Solo semanal. La semana 1 empieza el lunes de esa fecha. También acepta `DD/MM/AAAA`.     |
| `Descanso: 90 s`                             | Descanso por defecto entre series (90 s si no se indica).                                 |
| `Fase: nombre, N semanas, descarga al final` | Una línea por fase, en orden. "descarga" marca la última semana de la fase como descarga. |
| `Descarga: 2 series`                         | Tope de series en semanas de descarga (2 por defecto). No aplica a los módulos.           |
| `Semana N: texto`                            | Nota general de esa semana; se muestra en Inicio.                                         |
| `Nota: texto`                                | Nota de la rutina, del día o del bloque, según dónde esté.                                |

## Días, módulos y bloques

- `## Día 1 · Título` (rotación) o `## Lunes · Título` (semanal). Sin `##` también se reconocen líneas que empiezan con "Día N" o con un día de la semana. Un día sin ejercicios es de descanso.
- `## Módulo M1 · Nombre` define un bloque reutilizable. Se inserta con `Módulo M1` en el título del día (al inicio) o con una línea `Módulo: M1` (en ese punto del día).
- `### Nombre x3` abre un bloque. `x3` da 3 series a los ejercicios que no digan las suyas. Si el nombre incluye "superserie", "biserie", "triserie" o "circuito", sus ejercicios se alternan por ronda. Sin `###` se reconocen líneas que empiezan con Etapa, Bloque, Circuito, Calentamiento, Cardio, Core y similares.

## Ejercicios

Cada ejercicio empieza con `- `, `• ` o `1. `. Una etiqueta como `A1` o `P2` al inicio se conserva para mostrarla.

| Escritura                             | Lectura                                                      |
| ------------------------------------- | ------------------------------------------------------------ |
| `Press banca x 5`                     | 5 repeticiones; las series vienen del bloque (`x3`)          |
| `Fondos 3x6-10`                       | 3 series de 6 a 10                                           |
| `Plancha: 3x30 s`                     | 3 series de 30 segundos (con cuenta regresiva en el entreno) |
| `Sentadilla búlgara: 3x8-12/pierna`   | por lado                                                     |
| `Power clean x 8-6-4`                 | escalera: un valor por serie                                 |
| `A - B x 10 - 12s`                    | biserie: A hace 10 repeticiones y B 12 segundos, alternados  |
| `Ejercicio \| 4x3-5 \| 5x4-7`         | una prescripción por fase, en el orden de las líneas `Fase:` |
| `-` en una columna                    | el ejercicio no se hace en esa fase                          |
| `4x3-5 · bajada 3 s · descanso 2 min` | lo que sigue a `·` es nota; `descanso N` fija el descanso    |
| `  S2: 35 min · trote`                | prescripción de la semana 2; reemplaza la de la fase         |

## Qué marca el lector

- Línea sin reconocer dentro de un día.
- Ejercicio sin repeticiones ni tiempo, o con repeticiones pero sin series (se hará 1).
- Biserie con un número de objetivos distinto al de ejercicios.
- Fecha de inicio inválida, días repetidos, módulos no definidos y más columnas que fases.

Las líneas fuera de los días (portada, encabezados) y las que se repiten tres o más veces (pies de página) se ignoran y se cuentan aparte.
