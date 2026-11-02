import { describe, expect, it } from '@jest/globals';

import { bestSide, describeMap, muscleLabels, musclesOn, regions, type MuscleId } from '@/lib/muscles';

describe('regions', () => {
  it('cada grupo tiene etiqueta y un trazo por lado del cuerpo', () => {
    for (const side of ['front', 'back'] as const) {
      for (const region of regions[side]) {
        expect(muscleLabels[region.id]).toBeTruthy();
        expect(region.paths).toHaveLength(2);
      }
    }
  });

  it('el trazo derecho es el reflejo del izquierdo', () => {
    const chest = regions.front.find((r) => r.id === 'chest');
    expect(chest?.paths[1]).toBe('M146 100 Q127 89 121 109 L123 146 Q149 150 157 124Z');
  });

  it('todos los grupos aparecen en alguna vista', () => {
    const all = new Set([...musclesOn('front'), ...musclesOn('back')]);
    expect([...all].sort()).toEqual((Object.keys(muscleLabels) as MuscleId[]).sort());
  });
});

describe('bestSide', () => {
  it('elige la vista con más músculos primarios', () => {
    expect(bestSide(['chest', 'triceps'])).toBe('front');
    expect(bestSide(['glutes', 'hamstrings'])).toBe('back');
    expect(bestSide(['lats'])).toBe('back');
  });

  it('empate o sin datos: frontal', () => {
    expect(bestSide([])).toBe('front');
    expect(bestSide(['shoulders'])).toBe('front');
  });
});

describe('describeMap', () => {
  it('nombra la vista, el principal y el secundario', () => {
    expect(describeMap('front', ['chest'], ['triceps', 'shoulders'])).toBe(
      'Mapa muscular, vista frontal. Principal: pecho. Secundario: tríceps, hombros.',
    );
    expect(describeMap('back', [])).toBe('Mapa muscular, vista posterior.');
  });
});
