import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDeferredValue, useId, useMemo, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { DayCard } from '@/components/routine/DayCard';
import { WeekStrip } from '@/components/routine/WeekStrip';
import { BackButton, Notice, Tag } from '@/components/ui/Bits';
import { Button } from '@/components/ui/Button';
import { Field, Segmented } from '@/components/ui/Field';
import { Screen, Stack, useIsDesktop } from '@/components/ui/Layout';
import { Sheet } from '@/components/ui/Sheet';
import { Body, Caption, Heading, Label } from '@/components/ui/Typography';
import { plural } from '@/lib/format';
import { requestPersistentStorage } from '@/lib/platform/persistentStorage';
import { buildRoutine, newId } from '@/lib/routine/build';
import { AI_INSTRUCTIONS } from '@/lib/routine/flashFormat';
import { parseDate, parseRoutine } from '@/lib/routine/parse';
import { mondayOf, toISODate } from '@/lib/routine/schedule';
import { useTraining } from '@/stores/training';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radius, space } from '@/theme/tokens';

const MAX_FILE_BYTES = 500_000;
const NO_NAME = 'La rutina no tiene nombre; escríbelo arriba.';

export default function ImportRoutine() {
  const router = useRouter();
  const { colors } = useTheme();
  const desktop = useIsDesktop();
  const sourceId = useId();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useTraining((s) => s.routines.find((r) => r.id === id));
  const saveRoutine = useTraining((s) => s.saveRoutine);

  const [source, setSource] = useState(existing?.source ?? '');
  const [name, setName] = useState(existing?.name ?? '');
  const [startText, setStartText] = useState(existing?.schedule.kind === 'weekly' ? existing.schedule.startDate : '');
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [fileError, setFileError] = useState<string>();
  const [errors, setErrors] = useState<{ name?: string; start?: string }>({});

  const deferred = useDeferredValue(source);
  const parsed = useMemo(() => (deferred.trim() ? parseRoutine(deferred) : null), [deferred]);
  const finalName = name.trim() || parsed?.name || '';
  const weekly = parsed?.scheduleKind === 'weekly';
  const defaultStart = parsed?.startDate ?? toISODate(mondayOf(new Date()));
  const warnings = (parsed?.warnings ?? []).filter((w) => !(w.message === NO_NAME && finalName));
  const phaseCount = parsed?.phases.length ?? 0;

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/programs'));

  const copyInstructions = async () => {
    try {
      await navigator.clipboard.writeText(AI_INSTRUCTIONS);
      setCopied(true);
    } catch {
      setShowInstructions(true);
    }
  };

  const openFile = () => {
    if (Platform.OS !== 'web') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.md,text/plain';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (file.size > MAX_FILE_BYTES) {
        setFileError('El archivo es demasiado grande para ser una rutina. Pega solo el texto de la rutina.');
        return;
      }
      setFileError(undefined);
      setSource(await file.text());
    };
    input.click();
  };

  const save = async () => {
    if (!parsed || parsed.days.length === 0) return;
    const next: typeof errors = {};
    if (!finalName) next.name = 'Escribe un nombre para la rutina.';
    const start = weekly ? (startText.trim() ? parseDate(startText) : defaultStart) : undefined;
    if (weekly && !start) next.start = 'Escribe la fecha como AAAA-MM-DD, por ejemplo 2026-10-26.';
    setErrors(next);
    if (next.name || next.start) return;
    const routineId = existing?.id ?? newId();
    const routine = buildRoutine(parsed, {
      id: routineId,
      name: finalName,
      startDate: start,
      source,
      now: new Date(),
      createdAt: existing?.createdAt,
    });
    await saveRoutine(routine);
    void requestPersistentStorage();
    router.replace({ pathname: '/routine/[id]', params: { id: routineId } });
  };

  const editor = (
    <Stack gap={4} style={{ flex: desktop ? 1 : undefined }}>
      <Field
        label="Nombre"
        value={name}
        onChangeText={setName}
        placeholder={parsed?.name || 'Por ejemplo, Plan de 12 semanas'}
        error={errors.name}
        maxLength={80}
      />
      <Stack gap={2}>
        <Label nativeID={`${sourceId}-label`} tone="primary">
          Texto de la rutina
        </Label>
        <TextInput
          aria-labelledby={`${sourceId}-label`}
          multiline
          value={source}
          onChangeText={setSource}
          placeholder={'Día 1 · Empuje\nEtapa I x3\n- Press banca x 5\n- Fondos x 6'}
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          style={[
            {
              minHeight: desktop ? 520 : 280,
              padding: space[4],
              borderRadius: radius.button,
              borderWidth: 1.5,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              color: colors.textPrimary,
              fontFamily: fonts.metric,
              fontSize: 14,
              lineHeight: 21,
              textAlignVertical: 'top',
            },
            { outlineColor: colors.accent } as object,
          ]}
        />
        <Caption>
          ¿Tu rutina está en PDF? Ábrela, selecciona todo el texto, cópialo y pégalo aquí. Si la app no la entiende,
          copia las instrucciones para tu IA y pégale tu rutina.
        </Caption>
      </Stack>
      {fileError ? <Notice tone="error">{fileError}</Notice> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[3] }}>
        {Platform.OS === 'web' ? (
          <Button label="Abrir archivo de texto" variant="secondary" icon="document-text-outline" onPress={openFile} />
        ) : null}
        <Button
          label={copied ? 'Instrucciones copiadas' : 'Copiar instrucciones para tu IA'}
          variant="secondary"
          icon={copied ? 'checkmark' : 'copy-outline'}
          onPress={copyInstructions}
        />
      </View>
    </Stack>
  );

  const preview = (
    <Stack gap={4} style={{ flex: desktop ? 1 : undefined }}>
      <Heading level="section">Lo que entendió la app</Heading>
      {!parsed ? (
        <Body tone="secondary">Cuando pegues tu rutina, aquí verás cada día con sus ejercicios.</Body>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
            <Tag label={weekly ? 'Calendario semanal' : 'Rotación'} icon="calendar-outline" />
            <Tag label={plural(parsed.days.length, 'día', 'días')} />
            {phaseCount > 1 ? <Tag label={plural(phaseCount, 'fase', 'fases')} /> : null}
            {parsed.modules.length ? <Tag label={plural(parsed.modules.length, 'módulo', 'módulos')} /> : null}
          </View>
          {warnings.length ? (
            <Notice tone="warning" title={`Revisa ${plural(warnings.length, 'detalle', 'detalles')}`}>
              <Stack gap={1}>
                {warnings.map((w, i) => (
                  <Caption key={i} tone="primary">
                    {w.line ? `Línea ${w.line}: ` : ''}
                    {w.message}
                    {w.text && w.line ? ` "${w.text}"` : ''}
                  </Caption>
                ))}
              </Stack>
            </Notice>
          ) : null}
          {weekly ? (
            <Field
              label="Fecha de inicio"
              value={startText}
              onChangeText={setStartText}
              placeholder={defaultStart}
              hint="La semana 1 empieza el lunes de esa fecha. Vacío: la del texto o esta semana."
              error={errors.start}
              inputMode="numeric"
            />
          ) : null}
          {weekly && phaseCount > 0 && parsed.phases[0]!.weeks > 0 ? <WeekStrip routine={parsed} /> : null}
          {phaseCount > 1 ? (
            <Segmented<string>
              label="Ver la prescripción de"
              options={parsed.phases.map((p, i) => ({ value: String(i), label: p.name || `Fase ${i + 1}` }))}
              value={String(Math.min(phaseIndex, phaseCount - 1))}
              onChange={(v) => setPhaseIndex(Number(v))}
            />
          ) : null}
          {parsed.days.map((day) => (
            <DayCard
              key={day.id}
              routine={parsed}
              day={day}
              phaseIndex={Math.min(phaseIndex, phaseCount - 1)}
              showMissingFiche
            />
          ))}
          {parsed.ignoredLines > 0 ? (
            <Caption>
              Se ignoraron {plural(parsed.ignoredLines, 'línea', 'líneas')} fuera de los días (portada, encabezados o
              pies de página).
            </Caption>
          ) : null}
        </>
      )}
    </Stack>
  );

  return (
    <Screen contentStyle={{ maxWidth: desktop ? 1200 : 760 }}>
      <BackButton label="Programas" onPress={goBack} />
      <Heading level="page">{existing ? 'Editar rutina' : 'Cargar rutina'}</Heading>
      <View style={{ flexDirection: desktop ? 'row' : 'column', gap: desktop ? space[8] : space[8] }}>
        {editor}
        {preview}
      </View>
      <View style={{ gap: space[2] }}>
        <Button
          label={existing ? 'Guardar cambios' : 'Guardar rutina'}
          icon="checkmark"
          disabled={!parsed || parsed.days.length === 0}
          onPress={save}
          style={{ alignSelf: desktop ? 'flex-end' : 'stretch' }}
        />
        {parsed && parsed.days.length === 0 ? (
          <Caption style={{ textAlign: desktop ? 'right' : 'left' }}>
            Para guardar, la rutina necesita al menos un día con ejercicios.
          </Caption>
        ) : null}
      </View>

      <Sheet visible={showInstructions} title="Instrucciones para tu IA" onClose={() => setShowInstructions(false)}>
        <Caption>
          No se pudo copiar automáticamente. Selecciona el texto, cópialo y pégalo en tu IA junto con tu rutina.
        </Caption>
        <Text selectable style={{ fontFamily: fonts.metric, fontSize: 13, lineHeight: 20, color: colors.textPrimary }}>
          {AI_INSTRUCTIONS}
        </Text>
      </Sheet>
    </Screen>
  );
}
