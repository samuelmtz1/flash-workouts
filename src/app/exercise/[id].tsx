import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { MuscleMap } from '@/components/muscle/MuscleMap';
import { BackButton, Tag } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Field';
import { Hatch } from '@/components/ui/Hatch';
import { Card, Screen, Stack, useIsDesktop } from '@/components/ui/Layout';
import { Body, Caption, Heading, Label } from '@/components/ui/Typography';
import { exercisesById } from '@/lib/library/exercises';
import { categoryLabels } from '@/lib/library/types';
import { bestSide, muscleLabels, type MapSide, type MuscleId } from '@/lib/muscles';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, space, type } from '@/theme/tokens';

function muscleList(ids: readonly MuscleId[]) {
  return ids.map((id) => muscleLabels[id]).join(', ');
}

export default function ExerciseDetail() {
  const router = useRouter();
  const { colors } = useTheme();
  const desktop = useIsDesktop();
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = exercisesById.get(id);
  const [side, setSide] = useState<MapSide>(() => bestSide(exercise?.primary ?? []));

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/explore'));

  if (!exercise) {
    return (
      <Screen>
        <BackButton label="Volver" onPress={goBack} />
        <EmptyState
          title="No encontramos este ejercicio"
          body="Puede que el enlace esté incompleto. Busca el ejercicio en Explorar."
          action={<Button label="Ir a Explorar" variant="outline" onPress={() => router.replace('/explore')} />}
        />
      </Screen>
    );
  }

  const alias = exercise.aliases.find((a) => /[a-z]/.test(a) && a !== exercise.name.toLowerCase());

  const map = (
    <Card style={{ gap: space[4], flex: desktop ? 1 : undefined }}>
      <Segmented<MapSide>
        label="Vista"
        options={[
          { value: 'front', label: 'Frente' },
          { value: 'back', label: 'Espalda' },
        ]}
        value={side}
        onChange={setSide}
      />
      <MuscleMap side={side} primary={exercise.primary} secondary={exercise.secondary} height={360} />
      <View style={{ gap: space[2] }}>
        {exercise.primary.length ? (
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
            <View
              aria-hidden
              style={{ width: 14, height: 14, borderRadius: 3, marginTop: 3, backgroundColor: colors.muscle }}
            />
            <Caption tone="primary" style={{ flex: 1 }}>
              Principal: {muscleList(exercise.primary)}
            </Caption>
          </View>
        ) : null}
        {exercise.secondary.length ? (
          <View style={{ flexDirection: 'row', gap: space[2], alignItems: 'flex-start' }}>
            <View
              aria-hidden
              style={{
                width: 14,
                height: 14,
                borderRadius: 3,
                marginTop: 3,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: colors.muscle,
              }}
            >
              <Hatch width={14} height={14} color={colors.muscle} spacing={4} strokeWidth={1.5} />
            </View>
            <Caption tone="primary" style={{ flex: 1 }}>
              Secundario: {muscleList(exercise.secondary)}
            </Caption>
          </View>
        ) : null}
        {exercise.otherMuscles?.length ? (
          <Caption>También trabaja: {exercise.otherMuscles.join(', ')} (no aparece en el mapa).</Caption>
        ) : null}
      </View>
    </Card>
  );

  const content = (
    <Stack gap={6} style={{ flex: desktop ? 1 : undefined }}>
      <Stack gap={2}>
        <Heading level="section">Cómo hacerlo</Heading>
        {exercise.cues.map((cue, index) => (
          <View key={cue} style={{ flexDirection: 'row', gap: space[3] }}>
            <Text
              style={{
                fontFamily: fonts.metric,
                fontSize: type.body,
                color: colors.accentText,
                width: 18,
                lineHeight: 23,
              }}
            >
              {index + 1}
            </Text>
            <Body style={{ flex: 1 }}>{cue}</Body>
          </View>
        ))}
      </Stack>
      <Stack gap={2}>
        <Heading level="section">Errores comunes</Heading>
        {exercise.mistakes.map((mistake) => (
          <View key={mistake} style={{ flexDirection: 'row', gap: space[3] }}>
            <Text
              aria-hidden
              style={{
                fontFamily: fonts.bodyBold,
                fontSize: type.body,
                color: colors.textSecondary,
                width: 18,
                lineHeight: 23,
              }}
            >
              ·
            </Text>
            <Body style={{ flex: 1 }}>{mistake}</Body>
          </View>
        ))}
      </Stack>
      <Card elevated style={{ gap: space[2] }}>
        <Caption tone="primary">
          Indicaciones orientativas: no sustituyen a un médico, fisioterapeuta o entrenador. Si un ejercicio te duele,
          detente.
        </Caption>
        <Label>Fuentes</Label>
        {exercise.sources.map((source) =>
          source.url ? (
            <Link key={source.name} href={source.url as `https://${string}`} target="_blank" rel="noopener noreferrer">
              <Text
                style={{
                  fontFamily: fonts.bodyMedium,
                  fontSize: type.caption,
                  color: colors.accentText,
                  textDecorationLine: 'underline',
                }}
              >
                {source.name}
              </Text>
            </Link>
          ) : (
            <Caption key={source.name}>{source.name}</Caption>
          ),
        )}
      </Card>
    </Stack>
  );

  return (
    <Screen contentStyle={{ maxWidth: desktop ? 1100 : 760 }}>
      <BackButton label="Volver" onPress={goBack} />
      <Stack gap={2}>
        <Label>{categoryLabels[exercise.category]}</Label>
        <Heading level="page">{exercise.name}</Heading>
        {alias ? <Caption>También: {alias.charAt(0).toUpperCase() + alias.slice(1)}</Caption> : null}
        <Tag label={exercise.equipment} icon="barbell-outline" />
      </Stack>
      <View
        style={{
          flexDirection: desktop ? 'row' : 'column',
          gap: space[6],
          alignItems: desktop ? 'flex-start' : 'stretch',
        }}
      >
        {map}
        {content}
      </View>
    </Screen>
  );
}
