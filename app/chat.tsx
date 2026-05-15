import { PlaceholderScreen } from '@/components/placeholder-screen';

export default function ChatScreen() {
  return (
    <PlaceholderScreen
      eyebrow="Coyito"
      title="Asistente local"
      description="Aqui replicaremos el chat de la PWA en una experiencia conversacional nativa."
      bullets={[
        'Definir un backend seguro para el proxy de OpenAI fuera del cliente movil.',
        'Diseñar UI de chat compatible con contexto local y recomendaciones.',
        'Evitar exponer credenciales en la app nativa.',
      ]}
      icon="chat"
    />
  );
}
