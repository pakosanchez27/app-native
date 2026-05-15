import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { IconName } from '@/constants/mock-data';
import { NezaPalette } from '@/constants/theme';

type SidebarLink = {
  label: string;
  route: string;
  icon: IconName;
};

type MobileSidebarProps = {
  open: boolean;
  activeRoute: string;
  items: SidebarLink[];
  onClose: () => void;
  onNavigate: (route: string) => void;
};

export function MobileSidebar({
  open,
  activeRoute,
  items,
  onClose,
  onNavigate,
}: MobileSidebarProps) {
  return (
    <Modal animationType="slide" transparent visible={open} onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <SafeAreaView edges={['top', 'bottom']} style={styles.panel}>
          <View style={styles.header}>
            <ThemedText style={styles.brand}>
              Explora
              <ThemedText style={styles.brandAccent}>Neza</ThemedText>
            </ThemedText>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <MaterialIcons color={NezaPalette.white} name="close" size={28} />
            </Pressable>
          </View>

          <View style={styles.list}>
            {items.map((item) => {
              const isActive = activeRoute === item.route;

              return (
                <Pressable
                  key={`${item.route}-${item.label}`}
                  onPress={() => onNavigate(item.route)}
                  style={[styles.item, isActive && styles.itemActive]}>
                  <MaterialIcons
                    color={NezaPalette.white}
                    name={item.icon}
                    size={28}
                    style={styles.itemIcon}
                  />
                  <ThemedText style={styles.itemLabel}>{item.label}</ThemedText>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(19, 5, 11, 0.28)',
  },
  backdrop: {
    flex: 1,
  },
  panel: {
    width: '84%',
    maxWidth: 320,
    backgroundColor: NezaPalette.primary,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 36,
    overflow: 'hidden',
  },
  header: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  brand: {
    color: NezaPalette.white,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 32,
  },
  brandAccent: {
    color: NezaPalette.sand,
    fontSize: 28,
    fontWeight: '900',
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingTop: 4,
  },
  item: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  itemActive: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  itemIcon: {
    marginRight: 14,
  },
  itemLabel: {
    flex: 1,
    color: NezaPalette.white,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 24,
  },
});
