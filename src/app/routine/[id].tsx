import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { DayCard } from '@/components/routine/DayCard';
import { WeekStrip } from '@/components/routine/WeekStrip';
import { BackButton, Tag } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Field';
import { Card, Screen, Stack } from '@/components/ui/Layout';
import { Body, Caption, Heading } from '@/components/ui/Typography';
import { weekInfo } from '@/lib/routine/schedule';
import { scheduleSummary } from '@/lib/routine/summary';
import { useTraining } from '@/stores/training';
import { space } from '@/theme/tokens';

function confirm(title: string, message: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Borrar', style: 'destructive', onPress: onConfirm },
  ]);
}

export default function RoutineDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const status = useTraining((s) => s.status);
  const routine = useTraining((s) => s.routines.find((r) => r.id === id));
  const active = useTraining((s) => (s.activeRoutineId ?? s.routines[0]?.id) === id);
  const { setActiveRoutine, deleteRoutine } = useTraining.getState();
  const today = new Date();
  const info = routine ? weekInfo(routine, today) : null;
  const currentPhase = info?.status === 'active' ? info.phaseIndex : 0;
  const [phaseIndex, setPhaseIndex] = useState<number | null>(null);
  const shownPhase = phaseIndex ?? currentPhase;
  const showingCurrent = info?.status === 'active' && shownPhase === info.phaseIndex;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/programs'));

  if (status !== 'ready') {
    return (
      <Screen>
        <BackButton label="Programas" onPress={goBack} />
        <Caption>Cargando la rutina…</Caption>
      </Screen>
    );
  }

  if (!routine) {
    return (
      <Screen>
        <BackButton label="Programas" onPress={goBack} />
        <EmptyState
          title="Esta rutina ya no está"
          body="Puede que la hayas borrado o que el enlace sea de otro dispositivo. Tus rutinas están en Programas."
          action={<Button label="Ir a Programas" variant="outline" onPress={() => router.replace('/programs')} />}
        />
      </Screen>
    );
  }

  const remove = () =>
    confirm(
      'Borrar rutina',
      `Se borrará "${routine.name}" de este dispositivo. Las sesiones que ya registraste se conservan.`,
      async () => {
        await deleteRoutine(routine.id);
        router.replace('/programs');
      },
    );

  const weekly = routine.schedule.kind === 'weekly';
  const hasWeeks = routine.phases.some((p) => p.weeks > 0);
  const weekNote = info?.status === 'active' ? routine.weekNotes[info.week] : undefined;

  return (
    <Screen>
      <BackButton label="Programas" onPress={goBack} />
      <Stack gap={2}>
        {active ? <Tag label="Rutina activa" icon="checkmark-circle-outline" /> : null}
        <Heading level="page">{routine.name}</Heading>
        {routine.author ? <Caption>{routine.author}</Caption> : null}
        <Body tone="secondary">{scheduleSummary(routine, today)}</Body>
      </Stack>

      {!active ? (
        <Button
          label="Usar esta rutina"
          icon="checkmark-circle-outline"
          onPress={() => setActiveRoutine(routine.id)}
          style={{ alignSelf: 'flex-start' }}
        />
      ) : null}

      {routine.note ? (
        <Card elevated>
          <Body>{routine.note}</Body>
        </Card>
      ) : null}

      {weekly && hasWeeks ? (
        <Card style={{ gap: space[4] }}>
          <WeekStrip routine={routine} currentWeek={info?.status === 'active' ? info.week : undefined} />
          {weekNote ? (
            <Stack gap={1}>
              <Caption>Esta semana</Caption>
              <Body>{weekNote}</Body>
            </Stack>
          ) : null}
        </Card>
      ) : null}

      <Stack gap={4}>
        <Heading level="section">Días</Heading>
        {routine.phases.length > 1 ? (
          <Segmented<string>
            label="Prescripción de"
            options={routine.phases.map((p, i) => ({ value: String(i), label: p.name || `Fase ${i + 1}` }))}
            value={String(shownPhase)}
            onChange={(v) => setPhaseIndex(Number(v))}
          />
        ) : null}
        {routine.days.map((day) => (
          <DayCard
            key={day.id}
            routine={routine}
            day={day}
            phaseIndex={shownPhase}
            week={showingCurrent ? info?.week : undefined}
            onOpenExercise={(exerciseId) => router.push({ pathname: '/exercise/[id]', params: { id: exerciseId } })}
          />
        ))}
      </Stack>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
        <Button
          label="Editar el texto"
          variant="secondary"
          icon="create-outline"
          onPress={() => router.push({ pathname: '/import', params: { id: routine.id } })}
        />
        <Button label="Borrar rutina" variant="outline" icon="trash-outline" onPress={remove} />
      </View>
    </Screen>
  );
}
