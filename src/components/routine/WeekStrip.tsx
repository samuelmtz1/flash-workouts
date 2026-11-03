import { Text, View } from 'react-native';

import { Hatch } from '@/components/ui/Hatch';
import { Caption, Label } from '@/components/ui/Typography';
import type { Routine } from '@/lib/routine/model';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, space } from '@/theme/tokens';

const CELL = 28;

// Línea de semanas del plan agrupada por fase. La semana actual va en
// champagne con el número en negrita; las de descarga llevan la trama
// (parcial); las pasadas, el acento suave.
export function WeekStrip({ routine, currentWeek }: { routine: Pick<Routine, 'phases'>; currentWeek?: number }) {
  const { colors } = useTheme();
  // Primera semana de cada fase: 1, 5, 9...
  const starts = routine.phases.map((_, i) => 1 + routine.phases.slice(0, i).reduce((sum, p) => sum + p.weeks, 0));
  return (
    <View style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[4] }}>
        {routine.phases.map((phase, phaseIndex) => {
          const first = starts[phaseIndex]!;
          return (
            <View key={phaseIndex} style={{ gap: space[2] }}>
              <Label>{phase.name || `Fase ${phaseIndex + 1}`}</Label>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {Array.from({ length: phase.weeks }, (_, i) => {
                  const week = first + i;
                  const current = week === currentWeek;
                  const past = currentWeek !== undefined && week < currentWeek;
                  const deload = phase.deloadLastWeek && i === phase.weeks - 1;
                  const label = `Semana ${week}${deload ? ', descarga' : ''}${current ? ', actual' : past ? ', pasada' : ''}`;
                  return (
                    <View
                      key={week}
                      role="img"
                      aria-label={label}
                      style={{
                        width: CELL,
                        height: CELL,
                        borderRadius: 7,
                        borderWidth: current ? 2 : 1,
                        borderColor: current ? colors.textPrimary : colors.border,
                        backgroundColor: current ? colors.accent : past ? colors.accentSoft : colors.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {deload && !current ? (
                        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} aria-hidden>
                          <Hatch width="100%" height="100%" color={colors.textSecondary} spacing={5} strokeWidth={1} />
                        </View>
                      ) : null}
                      <Text
                        aria-hidden
                        style={{
                          fontFamily: current ? fonts.bodyBold : fonts.metric,
                          fontSize: 11,
                          color: current ? colors.onAccent : colors.textPrimary,
                        }}
                      >
                        {week}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <View
          aria-hidden
          style={{
            width: 14,
            height: 14,
            borderRadius: 3,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Hatch width={14} height={14} color={colors.textSecondary} spacing={4} />
        </View>
        <Caption>Semana de descarga</Caption>
      </View>
    </View>
  );
}
