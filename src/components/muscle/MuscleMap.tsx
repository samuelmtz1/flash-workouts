import { useId } from 'react';
import Svg, { Defs, G, Line, Path, Pattern, Rect } from 'react-native-svg';

import { bodyPath, describeMap, regions, type MapSide, type MuscleId } from '@/lib/muscles';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  side: MapSide;
  primary?: readonly MuscleId[];
  secondary?: readonly MuscleId[];
  // Con onSelect, tocar un grupo lo selecciona (filtro de Explorar). El mapa
  // no es accesible por teclado: la pantalla que lo use debe ofrecer la misma
  // selección con botones (chips de músculo).
  onSelect?: (id: MuscleId) => void;
  height?: number;
};

// Mapa muscular: primario relleno en el token `muscle`, secundario con la
// trama diagonal (significa "secundario" en toda la app), el resto en borde.
export function MuscleMap({ side, primary = [], secondary = [], onSelect, height = 390 }: Props) {
  const { colors } = useTheme();
  const hatchId = `hatch${useId().replace(/:/g, '')}`;
  const primarySet = new Set(primary);
  const secondarySet = new Set(secondary);

  return (
    <Svg
      viewBox="0 0 240 432"
      width="100%"
      height={height}
      role="img"
      aria-label={describeMap(side, primary, secondary)}
    >
      <Defs>
        <Pattern id={hatchId} patternUnits="userSpaceOnUse" width={5} height={5} patternTransform="rotate(45)">
          <Rect width={5} height={5} fill={colors.surface} />
          <Line x1={0} y1={0} x2={0} y2={5} stroke={colors.muscle} strokeWidth={2} />
        </Pattern>
      </Defs>
      <Path d={bodyPath} fill={colors.surfaceElevated} stroke={colors.border} strokeWidth={2} />
      {regions[side].map((region) => {
        const isPrimary = primarySet.has(region.id);
        const isSecondary = !isPrimary && secondarySet.has(region.id);
        const fill = isPrimary ? colors.muscle : isSecondary ? `url(#${hatchId})` : colors.border;
        return (
          <G
            key={region.id}
            onPress={onSelect ? () => onSelect(region.id) : undefined}
            style={onSelect ? ({ cursor: 'pointer' } as object) : undefined}
          >
            {region.paths.map((d) => (
              <Path
                key={d}
                d={d}
                fill={fill}
                stroke={isPrimary || isSecondary ? colors.muscle : colors.textSecondary}
                strokeOpacity={isPrimary || isSecondary ? 1 : 0.35}
                strokeWidth={isPrimary || isSecondary ? 1.2 : 1}
              />
            ))}
          </G>
        );
      })}
    </Svg>
  );
}
