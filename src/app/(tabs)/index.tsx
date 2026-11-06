import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Notice, ProgressBar, RowLink, Tag } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Hatch } from '@/components/ui/Hatch';
import { Card, Screen, Stack } from '@/components/ui/Layout';
import { Sheet } from '@/components/ui/Sheet';
import { Body, Caption, Heading, Label, Metric } from '@/components/ui/Typography';
import { formatLongDate, formatShortDate, plural, weekdayInitials, weekdayNames } from '@/lib/format';
import type { Routine, Session } from '@/lib/routine/model';
import { doneWeekdays, fromISODate, totalWeeks, trainingDays, weekdayOf, weeklyGoal } from '@/lib/routine/schedule';
import { finishedSessions, liveSession, sessionMinutes } from '@/lib/routine/sessions';
import { uniqueExercises } from '@/lib/routine/steps';
import { todayPlan, type TodayPlan } from '@/lib/routine/today';
import { usePreferences } from '@/stores/preferences';
import { useActiveRoutine, useTraining } from '@/stores/training';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, space } from '@/theme/tokens';

const PREVIEW = 5;

function contextLine(routine: Routine, plan: Extract<TodayPlan, { kind: 'train' | 'rest' }>) {
  const info = plan.info;
  if (!info || info.status !== 'active') return null;
  const total = totalWeeks(routine);
  const phase = routine.phases[info.phaseIndex]?.name;
  return [total ? `Semana ${info.week} de ${total}` : `Semana ${info.week}`, phase].filter(Boolean).join(' · ');
}

function WeekRhythm({ routine, sessions }: { routine: Routine; sessions: Session[] }) {
  const { colors } = useTheme();
  const today = new Date();
  const done = doneWeekdays(sessions, today);
  const goal = weeklyGoal(routine);
  const todayIndex = weekdayOf(today);
  const planned = new Set(routine.schedule.kind === 'weekly' ? trainingDays(routine).map((d) => d.weekday ?? -1) : []);
  const restKnown = routine.schedule.kind === 'weekly';

  return (
    <Card style={{ gap: space[4] }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space[3] }}>
        <Heading level="card">Esta semana</Heading>
        <Caption>
          {done.size} de {plural(goal, 'día', 'días')}
        </Caption>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {weekdayInitials.map((initial, index) => {
          const isDone = done.has(index);
          const isToday = index === todayIndex;
          const isRest = restKnown && !planned.has(index);
          const state = isDone
            ? 'entrenado'
            : isRest
              ? 'descanso'
              : planned.has(index)
                ? 'toca entrenar'
                : 'sin sesión';
          return (
            <View key={index} style={{ alignItems: 'center', gap: 6 }}>
              <View
                role="img"
                aria-label={`${weekdayNames[index]}${isToday ? ', hoy' : ''}: ${state}`}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  backgroundColor: isDone ? colors.accent : colors.surface,
                  borderWidth: isToday ? 2 : 1,
                  borderColor: isToday ? colors.textPrimary : colors.border,
                }}
              >
                {isRest && !isDone ? (
                  <View aria-hidden style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                    <Hatch width="100%" height="100%" color={colors.border} spacing={5} />
                  </View>
                ) : null}
                {isDone ? (
                  <View aria-hidden>
                    <Ionicons name="checkmark" size={18} color={colors.onAccent} />
                  </View>
                ) : planned.has(index) ? (
                  <View
                    aria-hidden
                    style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textSecondary }}
                  />
                ) : null}
              </View>
              <Text
                aria-hidden
                style={{
                  fontFamily: isToday ? fonts.bodyBold : fonts.bodyMedium,
                  fontSize: 12,
                  color: isToday ? colors.textPrimary : colors.textSecondary,
                }}
              >
                {initial}
              </Text>
            </View>
          );
        })}
      </View>
      <ProgressBar value={goal ? done.size / goal : 0} label="Días entrenados contra la meta semanal" />
      {restKnown ? <Caption>Punto: toca entrenar. Trama: descanso.</Caption> : null}
    </Card>
  );
}

export default function Today() {
  const router = useRouter();
  const { colors } = useTheme();
  const name = usePreferences((state) => state.profile?.name ?? '');
  const status = useTraining((s) => s.status);
  const sessions = useTraining((s) => s.sessions);
  const saveError = useTraining((s) => s.saveError);
  const routine = useActiveRoutine();
  const [picking, setPicking] = useState(false);
  const now = new Date();

  const live = liveSession(sessions);
  const last = finishedSessions(sessions)[0];

  const header = (
    <Stack gap={1}>
      <Caption>{formatLongDate(now)}</Caption>
      <Heading level="page">Hola, {name}</Heading>
    </Stack>
  );

  if (status === 'idle' || status === 'loading') {
    return (
      <Screen>
        {header}
        <Caption>Cargando tu plan…</Caption>
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen>
        {header}
        <Notice tone="error" title="No se pudieron leer tus datos">
          El navegador no dejó abrir el almacenamiento local. Si estás en modo privado, abre la app en una ventana
          normal.
        </Notice>
      </Screen>
    );
  }

  if (!routine) {
    return (
      <Screen>
        {header}
        <EmptyState
          title="Todavía no tienes una rutina"
          body="Cuando cargues tu rutina, aquí verás la sesión de hoy con lo que toca, cuántas series y un botón para empezar."
          action={<Button label="Ir a Programas" variant="outline" onPress={() => router.navigate('/programs')} />}
        />
      </Screen>
    );
  }

  const plan = todayPlan(routine, now, sessions);
  const start = (dayId: string) => {
    setPicking(false);
    router.push({ pathname: '/workout', params: { day: dayId } });
  };

  const pickSheet = (
    <Sheet visible={picking} title="Elegir otro día" onClose={() => setPicking(false)}>
      <Caption>Entrena cualquier día de la rutina hoy. El calendario no cambia.</Caption>
      <View>
        {trainingDays(routine).map((day) => (
          <RowLink key={day.id} onPress={() => start(day.id)} label={`${day.name} ${day.title ?? ''}`}>
            <Body style={{ fontFamily: fonts.bodySemibold }}>{day.name}</Body>
            {day.title ? <Caption>{day.title}</Caption> : null}
          </RowLink>
        ))}
      </View>
    </Sheet>
  );

  let focus: ReactNode;
  if (live) {
    const progress = live.plannedSets ? live.sets.length / live.plannedSets : 0;
    focus = (
      <Card style={{ gap: space[4], borderColor: colors.accent }}>
        <Tag label="Sesión en curso" icon="play-circle-outline" />
        <Heading level="section">{live.dayName}</Heading>
        <Metric>
          {live.sets.length} de {live.plannedSets} series
        </Metric>
        <ProgressBar value={progress} label="Series completadas" />
        <Button label="Continuar sesión" icon="play" onPress={() => router.push('/workout')} />
      </Card>
    );
  } else if (plan.kind === 'train') {
    const exercises = uniqueExercises(plan.steps);
    const context = contextLine(routine, plan);
    const weekNote = plan.info?.status === 'active' ? routine.weekNotes[plan.info.week] : undefined;
    focus = (
      <Card style={{ gap: space[4], padding: space[6] }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] }}>
          <Label tone="accent">Plan de hoy</Label>
          {context ? <Caption>{context}</Caption> : null}
        </View>
        <Stack gap={1}>
          <Heading level="hero">{plan.day.title ?? plan.day.name}</Heading>
          {plan.day.title ? <Body tone="secondary">{plan.day.name}</Body> : null}
        </Stack>
        {plan.ctx.deload ? <Tag label={`Semana de descarga: máximo ${plan.ctx.deloadSets} series`} hatch /> : null}
        <Metric style={{ fontSize: 17, lineHeight: 24 }}>
          {plural(exercises.length, 'ejercicio', 'ejercicios')} · {plural(plan.steps.length, 'serie', 'series')}
        </Metric>
        {weekNote ? <Caption tone="primary">Esta semana: {weekNote}</Caption> : null}
        {plan.day.note ? <Caption>{plan.day.note}</Caption> : null}
        <Stack gap={2}>
          {exercises.slice(0, PREVIEW).map((step) => (
            <View key={step.key} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space[3] }}>
              <Body style={{ flex: 1 }} numberOfLines={1}>
                {step.entry.name}
              </Body>
              <Caption>
                {step.setsTotal} x {step.targetText}
              </Caption>
            </View>
          ))}
          {exercises.length > PREVIEW ? <Caption>y {plural(exercises.length - PREVIEW, 'más', 'más')}</Caption> : null}
        </Stack>
        <View style={{ gap: space[2] }}>
          <Button label="Empezar entrenamiento" icon="play" onPress={() => start(plan.day.id)} />
          <Button label="Elegir otro día" variant="ghost" onPress={() => setPicking(true)} />
        </View>
      </Card>
    );
  } else if (plan.kind === 'rest') {
    const context = contextLine(routine, plan);
    focus = (
      <Card style={{ gap: space[4], padding: 0, overflow: 'hidden' }}>
        <View aria-hidden style={{ height: 56 }}>
          <Hatch width="100%" height={56} color={colors.border} spacing={8} strokeWidth={1.5} />
        </View>
        <View style={{ padding: space[6], paddingTop: 0, gap: space[3] }}>
          {context ? <Caption>{context}</Caption> : null}
          <Heading level="hero">Hoy toca descanso</Heading>
          {plan.day?.note ? <Body tone="secondary">{plan.day.note}</Body> : null}
          {plan.next ? (
            <Body>
              Próximo entrenamiento: {weekdayNames[weekdayOf(plan.next.date)]!.toLowerCase()}
              {plan.next.day.title ? `, ${plan.next.day.title}` : ''}.
            </Body>
          ) : null}
          <Button
            label="Entrenar de todos modos"
            variant="outline"
            onPress={() => setPicking(true)}
            style={{ alignSelf: 'flex-start' }}
          />
        </View>
      </Card>
    );
  } else if (plan.kind === 'upcoming') {
    focus = (
      <EmptyState
        title={`Tu plan empieza el ${formatShortDate(fromISODate(plan.startDate))}`}
        body="Mientras tanto puedes revisar los días y las fichas de cada ejercicio, o entrenar cualquier día."
        action={<Button label="Entrenar un día" variant="outline" onPress={() => setPicking(true)} />}
      />
    );
  } else {
    focus = (
      <EmptyState
        title="Terminaste el plan"
        body="Completaste todas las semanas de esta rutina. Puedes seguir entrenando cualquier día o cargar la siguiente."
        action={
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
            <Button label="Entrenar un día" variant="outline" onPress={() => setPicking(true)} />
            <Button label="Cargar otra rutina" variant="secondary" onPress={() => router.push('/import')} />
          </View>
        }
      />
    );
  }

  return (
    <Screen>
      {header}
      {saveError ? <Notice tone="error">{saveError}</Notice> : null}
      {focus}
      <WeekRhythm routine={routine} sessions={sessions} />
      {last ? (
        <Card elevated style={{ gap: space[1] }}>
          <Caption>Última sesión · {formatShortDate(new Date(last.finishedAt!))}</Caption>
          <Body style={{ fontFamily: fonts.bodySemibold }}>{last.dayName}</Body>
          <Caption>
            {plural(last.sets.length, 'serie', 'series')} · {sessionMinutes(last)} min
          </Caption>
        </Card>
      ) : null}
      {pickSheet}
    </Screen>
  );
}
