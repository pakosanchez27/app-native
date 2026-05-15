import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function TransportRoutesScreen() {
  return (
    <PlaceholderScreen
      eyebrow="Movilidad"
      title="Rutas de transporte"
      description="Aqui aterrizaremos la parte de rutas urbanas y movilidad desde la PWA."
      bullets={[
        'Mapear datasets de transporte a componentes nativos.',
        'Agregar geolocalizacion y puntos de referencia clave.',
        'Preparar una experiencia ligera para consulta rapida en calle.',
      ]}
      icon="directions-bus"
    />
  );
}
