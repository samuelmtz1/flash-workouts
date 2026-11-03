import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, Text, View, type ViewStyle } from 'react-native';

import { BackButton, IconButton, Notice, ProgressBar, Tag } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Card, Screen, Stack } from '@/components/ui/Layout';
import { Sheet } from '@/components/ui/Sheet';
import { Body, Caption, Heading, Label, Metric } from '@/components/ui/Typography';
import { CheckInSheet } from '@/components/workout/CheckInSheet';
import { RestPanel } from '@/components/workout/RestPanel';
import { StepCard, type SetValues } from '@/components/workout/StepCard';
import { useCountdown, useWakeLock, vibrate } from '@/components/workout/timer';
import { formatClock, formatWeight, plural } from '@/lib/format';
import { newId } from '@/lib/routine/build';
import type { CheckIn, Routine, Session, SetLog } from '@/lib/routine/model';
import { totalWeeks } from '@/lib/routine/schedule';
import { lastSetsFor, liveSession, logSet, nextStepIndex, sessionVolumeKg, undoLastSet } from '@/lib/routine/sessions';
import { buildSteps, INTRA_ROUND_REST, uniqueExercises, type Step } from '@/lib/routine/steps';
import { todayPlan } from '@/lib/routine/today';
import { usePreferences, type Units } from '@/stores/preferences';
import { useActiveRoutine, useTraining } from '@/stores/training';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, layout, radius, space, type } from '@/theme/tokens';

function confirmAction(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}

function describeLast(sets: SetLog[], units: Units) {
  if (sets.length === 0) return 'Primera vez con este ejercicio.';
  const parts = sets.map((s) => {
    const amount = s.seconds !== undefined ? formatClock(s.seconds) : s.reps !== undefined ? `${s.reps} reps` : 'hecha';
    return s.weightKg !== undefined ? `${formatWeight(s.weightKg, units)} x ${amount}` : amount;
  });
  return `La vez pasada: ${parts.join(' · ')}`;
}

// Agrupa las series por bloque para el resumen y la lista del día.
function byBlock(steps: Step[]) {
  const blocks: { name: string; exercises: Step[] }[] = [];
  for (const step of uniqueExercises(steps)) {
    const last = blocks[blocks.length - 1];
    if (last && last.name === step.blockName) last.exercises.push(step);
    else blocks.push({ name: step.blockName, exercises: [step] });
  }
  return blocks;
}

export default function Workout() {
  const router = useRouter();
  const status = useTraining((s) => s.status);
  const sessions = useTraining((s) => s.sessions);
  const routines = useTraining((s) => s.routines);
  const live = liveSession(sessions);
  const liveRoutine = live ? routines.find((r) => r.id === live.routineId) : undefined;

  if (status !== 'ready') {
    return (
      <Screen>
        <Caption>Cargando…</Caption>
      </Screen>
    );
  }
  if (live && liveRoutine) return <LiveWorkout session={live} routine={liveRoutine} />;
  if (live) return <OrphanSession session={live} />;
  return <PreWorkout onExit={() => router.replace('/')} />;
}

// La rutina de la sesión en curso se borró: solo se puede guardar o descartar.
function OrphanSession({ session }: { session: Session }) {
  const router = useRouter();
  const { saveSession, deleteSession } = useTraining.getState();
  return (
    <Screen>
      <Notice tone="warning" title="La rutina de esta sesión ya no está">
        Puedes guardar las {session.sets.length} series que registraste o descartar la sesión.
      </Notice>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
        <Button
          label="Guardar sesión"
          onPress={async () => {
            await saveSession({ ...session, finishedAt: new Date().toISOString() });
            router.replace('/');
          }}
        />
        <Button
          label="Descartar"
          variant="outline"
          onPress={async () => {
            await deleteSession(session.id);
            router.replace('/');
          }}
        />
      </View>
    </Screen>
  );
}

function PreWorkout({ onExit }: { onExit: () => void }) {
  const { day: dayParam } = useLocalSearchParams<{ day?: string }>();
  const routine = useActiveRoutine();
  const sessions = useTraining((s) => s.sessions);
  const saveSession = useTraining((s) => s.saveSession);
  const [checking, setChecking] = useState(false);

  if (!routine) {
    return (
      <Screen>
        <BackButton label="Inicio" onPress={onExit} />
        <EmptyState title="No hay una rutina activa" body="Carga una rutina en Programas para entrenar con la app." />
      </Screen>
    );
  }

  const now = new Date();
  const plan = todayPlan(routine, now, sessions, dayParam);
  if (plan.kind !== 'train') {
    return (
      <Screen>
        <BackButton label="Inicio" onPress={onExit} />
        <EmptyState
          title="Hoy no hay entrenamiento"
          body="Este día no tiene ejercicios en tu rutina. Desde Inicio puedes elegir otro día."
        />
      </Screen>
    );
  }

  const { day, ctx, steps, info } = plan;
  const total = totalWeeks(routine);
  const phase = routine.phases[ctx.phaseIndex]?.name;

  const start = async (checkIn: CheckIn | undefined) => {
    const session: Session = {
      id: newId(),
      routineId: routine.id,
      routineName: routine.name,
      dayId: day.id,
      dayName: day.title ? `${day.name} · ${day.title}` : day.name,
      phaseIndex: ctx.phaseIndex,
      deload: ctx.deload,
      startedAt: new Date().toISOString(),
      plannedSets: steps.length,
      sets: [],
    };
    if (ctx.week !== undefined) session.week = ctx.week;
    if (checkIn) session.checkIn = checkIn;
    setChecking(false);
    await saveSession(session);
  };

  return (
    <Screen contentStyle={{ maxWidth: 640 }}>
      <BackButton label="Inicio" onPress={onExit} />
      <Stack gap={2}>
        <Label tone="accent">Resumen antes de entrenar</Label>
        <Heading level="hero">{day.title ?? day.name}</Heading>
        <Caption>
          {[
            day.title ? day.name : null,
            info?.status === 'active' && total ? `Semana ${info.week} de ${total}` : null,
            phase,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Caption>
        {ctx.deload ? <Tag label={`Semana de descarga: máximo ${ctx.deloadSets} series`} hatch /> : null}
      </Stack>
      <Metric style={{ fontSize: 17, lineHeight: 24 }}>
        {plural(uniqueExercises(steps).length, 'ejercicio', 'ejercicios')} · {plural(steps.length, 'serie', 'series')}
      </Metric>
      {day.note ? <Body tone="secondary">{day.note}</Body> : null}
      {byBlock(steps).map((block, index) => (
        <Card key={`${block.name}-${index}`} style={{ gap: space[2] }}>
          {block.name ? <Label tone="primary">{block.name}</Label> : null}
          {block.exercises.map((step) => (
            <View key={step.key} style={{ gap: 2 }}>
              <Body style={{ fontFamily: fonts.bodySemibold }}>
                {step.entry.label ? `${step.entry.label} ` : ''}
                {step.entry.name}
              </Body>
              <Caption>
                {step.setsTotal} x {step.targetText}
                {step.perSide ? ' por lado' : ''}
                {step.note ? ` · ${step.note}` : ''}
              </Caption>
            </View>
          ))}
        </Card>
      ))}
      <Button label="Empezar" icon="play" onPress={() => setChecking(true)} />
      <CheckInSheet visible={checking} onClose={() => setChecking(false)} onStart={start} />
    </Screen>
  );
}

type Rest = { endsAt: number; total: number; key: string };

function LiveWorkout({ session, routine }: { session: Session; routine: Routine }) {
  const router = useRouter();
  const { colors } = useTheme();
  const units = usePreferences((s) => s.units);
  const sessions = useTraining((s) => s.sessions);
  const restMemory = useTraining((s) => s.restMemory);
  const { saveSession, deleteSession, rememberRest } = useTraining.getState();
  useWakeLock();

  const day = routine.days.find((d) => d.id === session.dayId);
  const steps = useMemo(
    () =>
      day
        ? buildSteps(routine, day, {
            phaseIndex: session.phaseIndex,
            deload: session.deload,
            deloadSets: routine.deloadSets,
            week: session.week,
          })
        : [],
    [routine, day, session.phaseIndex, session.deload, session.week],
  );

  const [cursor, setCursor] = useState<number | null>(null);
  const [rest, setRest] = useState<Rest | null>(null);
  const [showDay, setShowDay] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const restLeft = useCountdown(rest?.endsAt ?? null, () => {
    vibrate([300, 120, 300]);
    setRest(null);
  });

  const doneKeys = new Set(session.sets.map((s) => s.stepKey));
  const index = cursor ?? nextStepIndex(steps, session);
  const step = steps[index];
  const progress = steps.length ? session.sets.length / steps.length : 0;
  const remaining = Math.min(rest?.total ?? 0, restLeft ?? 0);

  const restKey = (s: Step) =>
    s.partner && s.restAfter === INTRA_ROUND_REST ? `${s.exerciseKey}:alterna` : s.exerciseKey;

  const onDone = (values: SetValues) => {
    if (!step) return;
    const updated = logSet(session, step, values, new Date());
    void saveSession(updated);
    vibrate(40);
    // Sigue desde donde está (aunque haya saltado a otro ejercicio desde la lista).
    const done = new Set(updated.sets.map((l) => l.stepKey));
    const after = steps.findIndex((s, i) => i > index && !done.has(s.key));
    setCursor(after === -1 ? null : after);
    if (steps.every((s) => done.has(s.key))) return;
    const key = restKey(step);
    const total = restMemory[key] ?? step.restAfter;
    if (total > 0) setRest({ endsAt: Date.now() + total * 1000, total, key });
  };

  const adjustRest = (delta: number) => {
    if (!rest) return;
    const total = Math.max(0, rest.total + delta);
    const endsAt = rest.endsAt + delta * 1000;
    void rememberRest(rest.key, total);
    if (endsAt <= Date.now()) setRest(null);
    else setRest({ ...rest, total, endsAt });
  };

  const exit = () => router.replace('/');

  const finish = async () => {
    await saveSession({ ...session, finishedAt: new Date().toISOString() });
    router.replace('/');
  };

  const discard = () =>
    confirmAction(
      'Descartar sesión',
      'Se borrará esta sesión y sus series. No se puede deshacer.',
      'Descartar',
      async () => {
        await deleteSession(session.id);
        router.replace('/');
      },
    );

  const initialWeight = (s: Step) => {
    const here = [...session.sets].reverse().find((l) => l.exerciseKey === s.exerciseKey && l.weightKg !== undefined);
    if (here) return here.weightKg;
    const last = lastSetsFor(sessions, s.exerciseKey, session.id);
    return (last[s.setIndex] ?? last[last.length - 1])?.weightKg;
  };

  const nextPending =
    steps.find((s, i) => i > index && !doneKeys.has(s.key)) ??
    steps.find((s, i) => i !== index && !doneKeys.has(s.key));
  const describeStep = (s: Step | undefined) =>
    s ? `${s.entry.name}, serie ${s.setIndex + 1} de ${s.setsTotal}` : 'terminar';

  const topBar = (
    <Stack gap={2}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <IconButton icon="close" label="Salir; la sesión queda guardada" onPress={exit} />
        <View style={{ flex: 1 }}>
          <Caption numberOfLines={1}>{session.dayName}</Caption>
          <Text style={{ fontFamily: fonts.metric, fontSize: type.caption, color: colors.textPrimary }}>
            {session.sets.length} de {steps.length} series
          </Text>
        </View>
        <Button label="Terminar" variant="secondary" size="compact" onPress={() => setFinishing(true)} />
      </View>
      <ProgressBar value={progress} label="Series completadas" />
    </Stack>
  );

  const finishSheet = (
    <Sheet visible={finishing} title="Terminar sesión" onClose={() => setFinishing(false)}>
      <Body>
        Llevas {session.sets.length} de {plural(steps.length, 'serie', 'series')}.
      </Body>
      <Stack gap={2}>
        <Button label="Guardar y terminar" icon="checkmark" disabled={session.sets.length === 0} onPress={finish} />
        <Button label="Seguir entrenando" variant="secondary" onPress={() => setFinishing(false)} />
        <Button label="Descartar sesión" variant="outline" icon="trash-outline" onPress={discard} />
      </Stack>
    </Sheet>
  );

  // Día completo: resumen y guardar.
  if (!step) {
    const volume = sessionVolumeKg(session);
    const lastDone = session.sets.reduce((max, s) => (s.doneAt > max ? s.doneAt : max), session.startedAt);
    const minutes = Math.max(1, Math.round((Date.parse(lastDone) - Date.parse(session.startedAt)) / 60000));
    return (
      <Screen contentStyle={{ maxWidth: 640 }}>
        {topBar}
        <Stack gap={2}>
          <Label tone="accent">Sesión completa</Label>
          <Heading level="hero">{day?.title ?? session.dayName}</Heading>
        </Stack>
        <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[6] }}>
          <Stack gap={1}>
            <Caption>Series</Caption>
            <Metric>{session.sets.length}</Metric>
          </Stack>
          <Stack gap={1}>
            <Caption>Duración</Caption>
            <Metric>{minutes} min</Metric>
          </Stack>
          {volume > 0 ? (
            <Stack gap={1}>
              <Caption>Volumen registrado</Caption>
              <Metric>{formatWeight(volume, units)}</Metric>
            </Stack>
          ) : null}
        </Card>
        <Button label="Guardar y terminar" icon="checkmark" onPress={finish} />
        <Button label="Deshacer última serie" variant="ghost" onPress={() => void saveSession(undoLastSet(session))} />
        {finishSheet}
      </Screen>
    );
  }

  return (
    <Screen contentStyle={{ maxWidth: 640 }}>
      {topBar}
      <Stack gap={1}>
        <Caption>
          {step.blockName}
          {step.partner ? ` · se alterna con ${step.partner}` : ''}
        </Caption>
        <Heading level="page">
          {step.entry.label ? `${step.entry.label} ` : ''}
          {step.entry.name}
        </Heading>
        {step.entry.exerciseId ? (
          <Pressable
            role="link"
            onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: step.entry.exerciseId! } })}
            style={{
              minHeight: layout.tapTarget,
              justifyContent: 'center',
              alignSelf: 'flex-start',
              cursor: 'pointer',
            }}
          >
            <Text
              style={{
                fontFamily: fonts.bodySemibold,
                fontSize: type.caption + 1,
                color: colors.accentText,
                textDecorationLine: 'underline',
              }}
            >
              Ver cómo se hace
            </Text>
          </Pressable>
        ) : null}
      </Stack>

      {rest ? (
        <RestPanel
          remaining={remaining}
          total={rest.total}
          next={describeStep(step)}
          onAdjust={adjustRest}
          onSkip={() => setRest(null)}
        />
      ) : (
        <StepCard
          key={step.key}
          step={step}
          units={units}
          initialWeightKg={initialWeight(step)}
          lastTime={describeLast(lastSetsFor(sessions, step.exerciseKey, session.id), units)}
          done={doneKeys.has(step.key)}
          onDone={onDone}
        />
      )}

      {!rest ? <Caption>Sigue: {describeStep(nextPending)}</Caption> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
        <Button label="Ver el día" variant="secondary" icon="list-outline" onPress={() => setShowDay(true)} />
        <Button
          label="Deshacer última serie"
          variant="ghost"
          disabled={session.sets.length === 0}
          onPress={() => {
            setRest(null);
            setCursor(null);
            void saveSession(undoLastSet(session));
          }}
        />
      </View>

      <Sheet visible={showDay} title="El día completo" onClose={() => setShowDay(false)}>
        <Caption>Toca un ejercicio para ir a su siguiente serie pendiente.</Caption>
        {byBlock(steps).map((block, blockIndex) => (
          <Stack key={`${block.name}-${blockIndex}`} gap={1}>
            {block.name ? <Label tone="primary">{block.name}</Label> : null}
            {block.exercises.map((first) => {
              const entrySteps = steps.filter((s) => s.entry.id === first.entry.id && s.blockName === first.blockName);
              const done = entrySteps.filter((s) => doneKeys.has(s.key)).length;
              const complete = done === entrySteps.length;
              const target = entrySteps.find((s) => !doneKeys.has(s.key)) ?? entrySteps[0]!;
              const current = target.key === step.key;
              return (
                <Pressable
                  key={first.key}
                  role="button"
                  aria-label={`${first.entry.name}, ${done} de ${entrySteps.length} series`}
                  onPress={() => {
                    setRest(null);
                    setCursor(steps.indexOf(target));
                    setShowDay(false);
                  }}
                  style={(state) => {
                    const { hovered } = state as { hovered?: boolean };
                    return [
                      {
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: space[3],
                        minHeight: 52,
                        paddingHorizontal: space[3],
                        marginHorizontal: -space[3],
                        borderRadius: radius.button,
                        backgroundColor: current ? colors.accentSoft : hovered ? colors.surfaceElevated : 'transparent',
                        cursor: 'pointer',
                      },
                    ] as ViewStyle[];
                  }}
                >
                  <View aria-hidden>
                    <Ionicons
                      name={complete ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={complete ? colors.successText : colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Body style={{ fontFamily: current ? fonts.bodyBold : fonts.body }}>{first.entry.name}</Body>
                    <Caption>
                      {done} de {entrySteps.length} series
                    </Caption>
                  </View>
                </Pressable>
              );
            })}
          </Stack>
        ))}
      </Sheet>
      {finishSheet}
    </Screen>
  );
}
