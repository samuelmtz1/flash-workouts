import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Layout';
import { Heading } from '@/components/ui/Typography';

export default function Programs() {
  return (
    <Screen>
      <Heading level="page">Programas</Heading>
      <EmptyState
        title="Carga tu rutina"
        body="Podrás subir el PDF que te dio tu coach o pegar el texto, revisar lo que la app entendió y ver qué toca cada día."
      />
    </Screen>
  );
}
