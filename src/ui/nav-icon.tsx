import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Text } from 'react-native';

type IonName = ComponentProps<typeof Ionicons>['name'];

/** Web menüsündeki ikon adları (core/nav/nav-icons.ts) -> Ionicons. */
const MAP: Record<string, IonName> = {
  book: 'book-outline',
  bookmark: 'bookmark-outline',
  building: 'business-outline',
  calendar: 'calendar-outline',
  camera: 'camera-outline',
  chart: 'bar-chart-outline',
  checklist: 'list-outline',
  clipboard: 'clipboard-outline',
  clock: 'time-outline',
  compass: 'compass-outline',
  cube: 'cube-outline',
  dashboard: 'grid-outline',
  file: 'document-outline',
  flask: 'flask-outline',
  folder: 'folder-outline',
  gamepad: 'game-controller-outline',
  layers: 'layers-outline',
  mic: 'mic-outline',
  notebook: 'journal-outline',
  pen: 'create-outline',
  presentation: 'easel-outline',
  repeat: 'repeat-outline',
  ruler: 'resize-outline',
  scan: 'scan-outline',
  school: 'school-outline',
  shuffle: 'shuffle-outline',
  sparkles: 'sparkles-outline',
  star: 'star-outline',
  target: 'locate-outline',
  timer: 'timer-outline',
  trophy: 'trophy-outline',
  user: 'person-outline',
  users: 'people-outline',
  volume: 'volume-high-outline',
  wheel: 'aperture-outline',
  wrench: 'construct-outline',
};

/** Web ikon adı ya da (araç kataloğundaki gibi) bir emoji. */
export function NavIcon({ name, color, size = 22 }: { name: string; color: string; size?: number }) {
  const ion = MAP[name];
  if (ion) return <Ionicons name={ion} size={size} color={color} />;
  if (/^[a-z-]+$/.test(name)) return <Ionicons name="ellipse-outline" size={size} color={color} />;
  return <Text style={{ fontSize: size - 2 }}>{name}</Text>;
}
