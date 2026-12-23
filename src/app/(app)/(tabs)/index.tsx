import { GuestHome } from '@/features/guest-home';
import { ParentHome } from '@/features/parent-home';
import { StudentHome } from '@/features/student-home';
import { TeacherHome } from '@/features/teacher-home';
import { useAuth } from '@/lib/auth';
import { panelFor } from '@/lib/roles';

/** Girişten sonra açılan ilk sekme: role göre öğrenci, öğretmen ya da veli paneli. */
export default function HomeScreen() {
  const { profile, firebaseUser } = useAuth();
  if (!firebaseUser) return <GuestHome />;
  switch (panelFor(profile)) {
    case 'teacher':
      return <TeacherHome />;
    case 'parent':
      return <ParentHome />;
    default:
      return <StudentHome />;
  }
}
