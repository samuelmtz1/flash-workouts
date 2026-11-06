import { Text, View } from 'react-native';

import { RowLink, Tag } from '@/components/ui/Bits';
import { Card, Stack } from '@/components/ui/Layout';
import { Caption, Heading, Label } from '@/components/ui/Typography';
import type { Day, ExerciseEntry, Routine } from '@/lib/routine/model';
import { isTrainingDay } from '@/lib/routine/schedule';
import { describeRx, expandModules, rxFor } from '@/lib/routine/steps';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, space, type } from '@/theme/tokens';

type Props = {
  routine: Pick<Routine, 'modules' | 'phases'>;
  day: Day;
  phaseIndex: number;
  week?: number;
  onOpenExercise?: (exerciseId: string) => void;
  showMissingFiche?: boolean; // en la vista previa del importador
};

function ExerciseRow({
  entry,
  rxText,
  onOpen,
  showMissingFiche,
}: {
  entry: ExerciseEntry;
  rxText: string;
  onOpen?: () => void;
  showMissingFiche?: boolean;
}) {
  const { colors } = useTheme();
  const body = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space[2] }}>
        {entry.label ? (
          <Text style={{ fontFamily: fonts.metric, fontSize: type.caption, color: colors.textSecondary, minWidth: 22 }}>
            {entry.label}
          </Text>
        ) : null}
        <Text style={{ flex: 1, fontFamily: fonts.bodySemibold, fontSize: type.body, color: colors.textPrimary }}>
          {entry.name}
        </Text>
      </View>
      <Caption style={{ marginLeft: entry.label ? 22 + space[2] : 0 }}>
        {rxText}
        {showMissingFiche && !entry.exerciseId ? ' · sin ficha' : ''}
      </Caption>
    </>
  );
  if (onOpen) {
    return (
      <RowLink onPress={onOpen} label={`${entry.name}, ${rxText}. Ver ficha`}>
        {body}
      </RowLink>
    );
  }
  return <View style={{ paddingVertical: space[2], gap: 2 }}>{body}</View>;
}

// Un día de la rutina con sus bloques y la prescripción de la fase elegida.
export function DayCard({ routine, day, phaseIndex, week, onOpenExercise, showMissingFiche }: Props) {
  const training = isTrainingDay(day, routine);
  const rxText = (entry: ExerciseEntry, rounds?: number) => {
    const base = rxFor(entry, phaseIndex);
    const byWeek = week !== undefined ? entry.byWeek?.[week] : undefined;
    const rx = base && byWeek ? { ...base, ...byWeek } : base;
    const note = rx?.note ? ` · ${rx.note}` : '';
    return describeRx(rx, rounds) + note;
  };

  return (
    <Card style={{ gap: space[4] }}>
      <Stack gap={1}>
        <Heading level="card">{day.title ? `${day.name} · ${day.title}` : day.name}</Heading>
        {day.note ? <Caption>{day.note}</Caption> : null}
        {!training ? <Tag label="Descanso" hatch /> : null}
      </Stack>
      {expandModules(routine, day).map((block) => (
        <Stack key={block.id} gap={1}>
          {block.name || block.rounds || block.mode === 'alternate' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' }}>
              {block.name ? <Label tone="primary">{block.name}</Label> : null}
              {block.rounds ? <Label>x{block.rounds}</Label> : null}
              {block.mode === 'alternate' ? (
                <Tag label={block.items.length > 2 ? 'Circuito' : 'Superserie'} icon="repeat-outline" />
              ) : null}
            </View>
          ) : null}
          {block.note ? <Caption>{block.note}</Caption> : null}
          {block.items.map((item) => (
            <View key={item.id}>
              {item.exercises.length > 1 ? <Tag label="Biserie: se alternan por ronda" icon="repeat-outline" /> : null}
              {item.exercises.map((entry) => (
                <ExerciseRow
                  key={entry.id}
                  entry={entry}
                  rxText={rxText(entry, block.rounds)}
                  showMissingFiche={showMissingFiche}
                  onOpen={entry.exerciseId && onOpenExercise ? () => onOpenExercise(entry.exerciseId!) : undefined}
                />
              ))}
            </View>
          ))}
        </Stack>
      ))}
    </Card>
  );
}
