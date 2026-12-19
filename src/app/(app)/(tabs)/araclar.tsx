import { useAuth } from '@/lib/auth';
import { menuFor } from '@/lib/menu';
import { MenuList } from '@/ui/section-list';

export default function Screen() {
  const { profile } = useAuth();
  return <MenuList sections={menuFor(profile, 'araclar')} />;
}
