import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from 'react-native';

import { Chip, Chips } from '@/features/tools/kit';
import { createClass } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { font, radius, space } from '@/theme';
import { useTheme } from '@/theme/provider';
import { Button, Field, Muted } from '@/ui';

const GRADES: { value: number; label: string }[] = [
  { value: -1, label: 'Okul öncesi' },
  ...Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}. sınıf` })),
];

/** Öğretmen için sınıf açma penceresi (web /ogretmen'deki formun aynısı). */
export function CreateClassSheet({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const t = useTheme();
  const { profile } = useAuth();
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!profile) return;
    if (!name.trim()) return setError('Sınıfa bir ad ver (ör. 5-A).');
    if (grade === null) return setError('Sınıf düzeyini seç.');
    setBusy(true);
    setError(null);
    try {
      const id = await createClass(profile, name.trim(), grade);
      setName('');
      setGrade(null);
      onClose();
      onCreated?.(id);
    } catch {
      setError('Sınıf açılamadı. İnternet bağlantını kontrol edip tekrar dene.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }}
          onPress={onClose}
          accessibilityLabel="Kapat"
        />
        <View
          style={{
            backgroundColor: t.c.surface,
            padding: space.xl,
            gap: space.lg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            width: '100%',
            maxWidth: 720,
            alignSelf: 'center',
          }}>
          <Text style={{ fontSize: font.h2, fontWeight: '800', color: t.c.text }}>Yeni sınıf aç</Text>
          <Field label="Sınıf adı" value={name} onChangeText={setName} placeholder="ör. 5-A" maxLength={40} />
          <View style={{ gap: space.sm }}>
            <Text style={{ fontSize: font.small, fontWeight: '700', color: t.c.textMuted }}>Sınıf düzeyi</Text>
            <Chips>
              {GRADES.map((g) => (
                <Chip key={g.value} label={g.label} on={grade === g.value} onPress={() => setGrade(g.value)} />
              ))}
            </Chips>
          </View>
          {error ? <Text style={{ color: t.c.danger, fontWeight: '700' }}>{error}</Text> : null}
          <Muted>Sınıf açılınca bir katılım kodu oluşur; öğrencilerin bu kodla katılır.</Muted>
          <Button label="Sınıfı aç" icon="add" onPress={submit} busy={busy} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
