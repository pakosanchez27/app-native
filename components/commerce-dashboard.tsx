import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { NezaPalette } from '@/constants/theme';
import { AuthUser } from '@/services/explora-neza-api';

type CommerceDashboardProps = {
  user: AuthUser;
  establishment: Record<string, any> | null;
  coupons: Array<Record<string, any>>;
  errorMessage?: string;
  isClosingSession?: boolean;
  onLogout: () => void;
};

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function StatCard({
  label,
  value,
  helper,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  helper: string;
  tone?: 'default' | 'success' | 'accent';
}) {
  return (
    <View
      style={[
        styles.statCard,
        tone === 'success' ? styles.statCardSuccess : null,
        tone === 'accent' ? styles.statCardAccent : null,
      ]}>
      <ThemedText style={[styles.statLabel, tone === 'success' ? styles.statLabelSuccess : null]}>
        {label}
      </ThemedText>
      <ThemedText
        style={[
          styles.statValue,
          tone === 'success' ? styles.statValueSuccess : null,
          tone === 'accent' ? styles.statValueAccent : null,
        ]}>
        {value}
      </ThemedText>
      <ThemedText style={styles.statHelper}>{helper}</ThemedText>
    </View>
  );
}

function HeroMetric({
  label,
  value,
  inverted = false,
  accent = false,
}: {
  label: string;
  value: string | number;
  inverted?: boolean;
  accent?: boolean;
}) {
  return (
    <View
      style={[
        styles.heroMetric,
        inverted ? styles.heroMetricInverted : null,
        accent ? styles.heroMetricAccent : null,
      ]}>
      <ThemedText
        style={[
          styles.heroMetricLabel,
          inverted ? styles.heroMetricLabelInverted : null,
        ]}>
        {label}
      </ThemedText>
      <ThemedText style={[styles.heroMetricValue, inverted ? styles.heroMetricValueInverted : null]}>
        {value}
      </ThemedText>
    </View>
  );
}

function ChecklistItem({ label, isReady }: { label: string; isReady: boolean }) {
  return (
    <View style={styles.checklistItem}>
      <ThemedText style={styles.checklistLabel}>{label}</ThemedText>
      <View style={[styles.checklistBadge, isReady ? styles.checklistBadgeReady : styles.checklistBadgePending]}>
        <ThemedText style={[styles.checklistBadgeText, isReady ? styles.checklistBadgeTextReady : styles.checklistBadgeTextPending]}>
          {isReady ? 'Listo' : 'Pendiente'}
        </ThemedText>
      </View>
    </View>
  );
}

function StockCard({
  label,
  value,
  helper,
}: {
  label: string;
  value: string | number;
  helper: string;
}) {
  return (
    <View style={styles.stockCard}>
      <ThemedText style={styles.stockLabel}>{label}</ThemedText>
      <ThemedText style={styles.stockValue}>{value}</ThemedText>
      <ThemedText style={styles.stockHelper}>{helper}</ThemedText>
      <ThemedText style={styles.stockAction}>Configurar</ThemedText>
    </View>
  );
}

export function CommerceDashboard({
  user,
  establishment,
  coupons,
  errorMessage,
  isClosingSession = false,
  onLogout,
}: CommerceDashboardProps) {
  const galleryItems = (establishment?.documentos ?? []).filter(
    (item: Record<string, any>) => item?.tipo_documento?.nombre?.toLowerCase?.() === 'galeria'
  );

  const stats = {
    activeCoupons: coupons.filter((coupon) => coupon?.is_active).length,
    draftCoupons: coupons.filter((coupon) => !coupon?.is_active).length,
    savedCoupons: coupons.reduce((sum, coupon) => sum + Number(coupon?.usuarios_cupones_count ?? 0), 0),
    redeemedCoupons: coupons.reduce((sum, coupon) => sum + Number(coupon?.redimidos_count ?? 0), 0),
  };

  const setupChecks = [
    {
      label: 'Perfil visible al publico',
      isReady: establishment?.is_visible !== false,
    },
    {
      label: 'Negocio aprobado',
      isReady: Boolean(establishment?.estatus),
    },
    {
      label: 'Logo cargado',
      isReady: Boolean(establishment?.logo),
    },
    {
      label: 'Descripcion capturada',
      isReady: Boolean(establishment?.descripcion?.trim?.()),
    },
    {
      label: 'Contacto registrado',
      isReady: Boolean(establishment?.contacto?.telefono || establishment?.contacto?.telefono_1),
    },
    {
      label: 'Ubicacion configurada',
      isReady: Boolean(establishment?.domicilio?.calle || establishment?.domicilio?.direccion),
    },
    {
      label: 'Horarios registrados',
      isReady: Boolean(establishment?.horarios?.length),
    },
    {
      label: 'Galeria con contenido',
      isReady: Boolean(galleryItems.length),
    },
    {
      label: 'Amenidades seleccionadas',
      isReady: Boolean(establishment?.amenidades?.length),
    },
  ];

  const readyCount = setupChecks.filter((item) => item.isReady).length;
  const progress = (readyCount / Math.max(setupChecks.length, 1)) * 100;

  return (
    <View style={styles.wrapper}>
      {errorMessage ? (
        <View style={styles.errorBanner}>
          <ThemedText style={styles.errorTitle}>Dashboard</ThemedText>
          <ThemedText style={styles.errorText}>{errorMessage}</ThemedText>
        </View>
      ) : null}

      <View style={styles.hero}>
        <View style={styles.heroGlowTop} />
        <View style={styles.heroGlowBottom} />
        <View style={styles.heroContent}>
          <View style={styles.heroCopy}>
            <ThemedText style={styles.heroEyebrow}>Centro de control</ThemedText>
            <ThemedText style={styles.heroTitle}>
              {establishment?.nombre_est || 'Panel del comercio'}
            </ThemedText>
            <ThemedText style={styles.heroSubtitle}>
              Responsable: {user.name || 'Sin dato'}. Aqui puedes revisar en segundos el estado del negocio,
              el alcance de tus cupones y que tan listo esta tu perfil para atraer mas visitas.
            </ThemedText>
          </View>

          <View style={styles.heroMetricsGrid}>
            <HeroMetric label="Perfil listo" value={formatPercent(progress)} />
            <HeroMetric label="Canjes" value={stats.redeemedCoupons} inverted />
            <HeroMetric label="Guardados" value={stats.savedCoupons} accent />
          </View>
        </View>
      </View>

      <View style={styles.sectionStack}>
        <StatCard
          label="Cupones activos"
          value={stats.activeCoupons}
          helper="Promociones publicadas y disponibles para guardarse."
          tone="success"
        />
        <StatCard
          label="Borradores"
          value={stats.draftCoupons}
          helper="Cupones que aun no estan activos para el publico."
        />
        <StatCard
          label="Cupones guardados"
          value={stats.savedCoupons}
          helper="Veces que los usuarios agregaron tus descuentos."
          tone="accent"
        />
        <StatCard
          label="Canjes realizados"
          value={stats.redeemedCoupons}
          helper="Beneficios que ya se usaron en tu establecimiento."
          tone="success"
        />
      </View>

      <View style={styles.module}>
        <ThemedText style={styles.moduleEyebrow}>Stock publicado</ThemedText>
        <ThemedText style={styles.moduleTitle}>Configura cada modulo del negocio</ThemedText>
        <ThemedText style={styles.moduleSubtitle}>
          Entra directo al bloque que quieras actualizar para mantener tu ficha completa y atractiva.
        </ThemedText>

        <View style={styles.stockGrid}>
          <StockCard
            label="Negocio"
            value={establishment?.nombre_est ? 'Listo' : 'Pendiente'}
            helper="Nombre, tipo, descripcion y direccion del establecimiento."
          />
          <StockCard
            label="Horarios"
            value={establishment?.horarios?.length || 0}
            helper="Define dias y horas de atencion al publico."
          />
          <StockCard
            label="Galeria"
            value={galleryItems.length}
            helper="Fotos, logo y material visual del negocio."
          />
          <StockCard
            label="Amenidades"
            value={establishment?.amenidades?.length || 0}
            helper="Servicios y facilidades disponibles para tus visitantes."
          />
          <StockCard
            label="Cupones"
            value={stats.activeCoupons}
            helper="Promociones activas publicadas para los usuarios."
          />
          <StockCard
            label="Perfil"
            value={establishment?.is_visible === false ? 'Oculto' : 'Visible'}
            helper="Ajusta datos del administrador y presencia del comercio."
          />
        </View>
      </View>

      <View style={styles.module}>
        <View style={styles.moduleHeaderRow}>
          <View style={styles.moduleHeaderCopy}>
            <ThemedText style={styles.moduleEyebrow}>Estado del perfil</ThemedText>
            <ThemedText style={styles.moduleTitle}>Preparacion de tu comercio</ThemedText>
            <ThemedText style={styles.moduleSubtitle}>
              Revisa rapidamente que elementos del negocio ya estan listos para mejorar tu presencia en la app.
            </ThemedText>
          </View>
          <View style={styles.moduleBadge}>
            <ThemedText style={styles.moduleBadgeText}>
              {readyCount}/{setupChecks.length} listo
            </ThemedText>
          </View>
        </View>

        <View style={styles.progressCard}>
          <View style={styles.progressRow}>
            <ThemedText style={styles.progressLabel}>Avance general del perfil</ThemedText>
            <ThemedText style={styles.progressValue}>{formatPercent(progress)}</ThemedText>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        <View style={styles.checklistStack}>
          {setupChecks.map((item) => (
            <ChecklistItem key={item.label} label={item.label} isReady={item.isReady} />
          ))}
        </View>
      </View>

      <View style={styles.module}>
        <ThemedText style={styles.moduleEyebrow}>Visibilidad</ThemedText>
        <ThemedText style={styles.moduleTitle}>Estado publico de tu negocio</ThemedText>
        <ThemedText style={styles.moduleSubtitle}>
          Este bloque resume como se esta presentando tu establecimiento dentro de la app.
        </ThemedText>

        <View style={styles.visibilityHero}>
          <ThemedText style={styles.visibilityHeroLabel}>Perfil</ThemedText>
          <ThemedText style={styles.visibilityHeroTitle}>
            {establishment?.is_visible === false ? 'Oculto temporalmente' : 'Visible en la app'}
          </ThemedText>
          <ThemedText style={styles.visibilityHeroCopy}>
            {establishment?.estatus
              ? 'Tu establecimiento ya esta aprobado y puede operar con las herramientas del panel.'
              : 'Tu establecimiento aun no aparece como aprobado para el publico.'}
          </ThemedText>
        </View>

        <View style={styles.twoUpGrid}>
          <View style={styles.miniCard}>
            <ThemedText style={styles.miniLabel}>Amenidades</ThemedText>
            <ThemedText style={styles.miniValue}>{establishment?.amenidades?.length || 0}</ThemedText>
          </View>
          <View style={styles.miniCard}>
            <ThemedText style={styles.miniLabel}>Horarios</ThemedText>
            <ThemedText style={styles.miniValue}>{establishment?.horarios?.length || 0} Dias</ThemedText>
          </View>
        </View>

        <View style={styles.opportunityCard}>
          <ThemedText style={styles.opportunityLabel}>Oportunidad inmediata</ThemedText>
          <ThemedText style={styles.opportunityTitle}>
            {stats.activeCoupons
              ? 'Tus cupones ya estan moviendo interaccion dentro de la app.'
              : 'Activa al menos un cupon para empezar a captar guardados y canjes.'}
          </ThemedText>
          <ThemedText style={styles.opportunityCopy}>
            {stats.savedCoupons
              ? `Hoy acumulas ${stats.savedCoupons} guardados y ${stats.redeemedCoupons} canjes registrados.`
              : 'Aun no hay guardados registrados. Una promocion activa puede ayudarte a generar traccion inicial.'}
          </ThemedText>
        </View>
      </View>

      <View style={styles.sessionCard}>
        <ThemedText style={styles.moduleEyebrow}>Sesion de comercio</ThemedText>
        <View style={styles.sessionRow}>
          <View style={styles.avatarWrap}>
            {user.profilePhotoUrl ? (
              <Image source={{ uri: user.profilePhotoUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <MaterialIcons color={NezaPalette.white} name="storefront" size={24} />
              </View>
            )}
          </View>

          <View style={styles.sessionCopy}>
            <ThemedText style={styles.sessionName}>{user.name}</ThemedText>
            <ThemedText style={styles.sessionMeta}>{user.email || 'Sin correo visible'}</ThemedText>
            <ThemedText style={styles.sessionMeta}>{user.role || 'Comercio'}</ThemedText>
          </View>
        </View>

        <Pressable disabled={isClosingSession} onPress={onLogout} style={styles.logoutButton}>
          <ThemedText style={styles.logoutButtonText}>
            {isClosingSession ? 'Cerrando sesion...' : 'Cerrar sesion de comercio'}
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 18,
  },
  errorBanner: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#F1C7D2',
    backgroundColor: '#FFF5F8',
    padding: 16,
  },
  errorTitle: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  errorText: {
    marginTop: 8,
    color: '#7A2144',
    fontSize: 14,
    lineHeight: 22,
  },
  hero: {
    overflow: 'hidden',
    borderRadius: 34,
    borderWidth: 1,
    borderColor: '#F1E6EA',
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
  heroGlowTop: {
    position: 'absolute',
    right: -36,
    top: -32,
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: 'rgba(255,209,117,0.24)',
  },
  heroGlowBottom: {
    position: 'absolute',
    left: -28,
    bottom: -40,
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: 'rgba(97,18,50,0.1)',
  },
  heroContent: {
    gap: 20,
    padding: 22,
  },
  heroCopy: {
    gap: 10,
  },
  heroEyebrow: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  heroTitle: {
    color: NezaPalette.text,
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '900',
  },
  heroSubtitle: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  heroMetricsGrid: {
    gap: 10,
  },
  heroMetric: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.76)',
    backgroundColor: 'rgba(255,255,255,0.92)',
    padding: 16,
  },
  heroMetricAccent: {
    borderColor: '#F0E0BA',
    backgroundColor: '#FFFAF0',
  },
  heroMetricInverted: {
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: NezaPalette.primary,
  },
  heroMetricLabel: {
    color: NezaPalette.gold,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  heroMetricLabelInverted: {
    color: '#FFD175',
  },
  heroMetricValue: {
    marginTop: 10,
    color: NezaPalette.text,
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '900',
  },
  heroMetricValueInverted: {
    color: NezaPalette.white,
  },
  sectionStack: {
    gap: 14,
  },
  statCard: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: '#F1E6EA',
    backgroundColor: 'rgba(255,255,255,0.94)',
    padding: 18,
  },
  statCardSuccess: {
    borderColor: '#D4EADC',
    backgroundColor: '#F4FBF6',
  },
  statCardAccent: {
    borderColor: '#F1DFB7',
    backgroundColor: '#FFF8E8',
  },
  statLabel: {
    color: NezaPalette.gold,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  statLabelSuccess: {
    color: '#256C41',
  },
  statValue: {
    marginTop: 12,
    color: NezaPalette.text,
    fontSize: 34,
    lineHeight: 36,
    fontWeight: '900',
  },
  statValueSuccess: {
    color: '#256C41',
  },
  statValueAccent: {
    color: '#8D6B10',
  },
  statHelper: {
    marginTop: 12,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 22,
  },
  module: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#F1E6EA',
    backgroundColor: 'rgba(255,255,255,0.93)',
    padding: 20,
  },
  moduleHeaderRow: {
    gap: 12,
  },
  moduleHeaderCopy: {
    gap: 8,
  },
  moduleEyebrow: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  moduleTitle: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '900',
  },
  moduleSubtitle: {
    marginTop: 10,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  moduleBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#F8F2F4',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  moduleBadgeText: {
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  stockGrid: {
    marginTop: 16,
    gap: 12,
  },
  stockCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEE2E7',
    backgroundColor: NezaPalette.white,
    padding: 16,
  },
  stockLabel: {
    color: '#7E6870',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  stockValue: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  stockHelper: {
    marginTop: 8,
    color: '#6F6166',
    fontSize: 13,
    lineHeight: 22,
  },
  stockAction: {
    marginTop: 10,
    color: NezaPalette.primary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
  },
  progressCard: {
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: NezaPalette.white,
    padding: 16,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  progressLabel: {
    color: '#4C3940',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  progressValue: {
    color: NezaPalette.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  progressTrack: {
    marginTop: 12,
    height: 10,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: '#F3E8EC',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: NezaPalette.primary,
  },
  checklistStack: {
    marginTop: 16,
    gap: 10,
  },
  checklistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1E6EA',
    backgroundColor: NezaPalette.white,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  checklistLabel: {
    flex: 1,
    color: '#3F3137',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  checklistBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  checklistBadgeReady: {
    backgroundColor: '#ECF8F0',
  },
  checklistBadgePending: {
    backgroundColor: '#FFF4DF',
  },
  checklistBadgeText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.1,
  },
  checklistBadgeTextReady: {
    color: '#256C41',
  },
  checklistBadgeTextPending: {
    color: '#8D6B10',
  },
  visibilityHero: {
    marginTop: 16,
    borderRadius: 24,
    backgroundColor: '#FFF9F3',
    padding: 16,
  },
  visibilityHeroLabel: {
    color: NezaPalette.gold,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  visibilityHeroTitle: {
    marginTop: 10,
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '900',
  },
  visibilityHeroCopy: {
    marginTop: 8,
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 24,
  },
  twoUpGrid: {
    marginTop: 14,
    gap: 12,
  },
  miniCard: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#EEE2E7',
    backgroundColor: NezaPalette.white,
    padding: 16,
  },
  miniLabel: {
    color: '#7E6870',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  miniValue: {
    marginTop: 8,
    color: NezaPalette.text,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '900',
  },
  opportunityCard: {
    marginTop: 14,
    borderRadius: 22,
    backgroundColor: NezaPalette.primary,
    padding: 18,
  },
  opportunityLabel: {
    color: '#FFD175',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  opportunityTitle: {
    marginTop: 10,
    color: NezaPalette.white,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '900',
  },
  opportunityCopy: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.84)',
    fontSize: 14,
    lineHeight: 24,
  },
  sessionCard: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: '#F1E6EA',
    backgroundColor: 'rgba(255,255,255,0.93)',
    padding: 20,
  },
  sessionRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 14,
  },
  avatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    backgroundColor: NezaPalette.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionCopy: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  sessionName: {
    color: NezaPalette.text,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900',
  },
  sessionMeta: {
    color: '#6F6166',
    fontSize: 14,
    lineHeight: 22,
  },
  logoutButton: {
    marginTop: 18,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E6C9D3',
    backgroundColor: '#FFF5F8',
    paddingHorizontal: 18,
  },
  logoutButtonText: {
    color: NezaPalette.primary,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '800',
  },
});
