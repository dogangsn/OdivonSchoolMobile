import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, Share, Text, TextInput, View } from "react-native";

import { useAuth } from "@/lib/auth";
import {
  addFriend,
  classmates as loadClassmates,
  duelErrorText,
  myFriendCode,
  removeFriend,
  respondFriend,
  watchFriends,
  watchIncoming,
  watchOutgoing,
  type Classmate,
} from "@/lib/duel";
import type { FriendEntry, FriendRequest } from "@/shared/models/duel-live";
import { font, radius, space } from "@/theme";
import { makeStyles, useTheme } from "@/theme/provider";
import {
  Avatar,
  Button,
  Card,
  Muted,
  PressableScale,
  SectionTitle,
} from "@/ui";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toLocaleUpperCase("tr-TR"))
    .join("") || "?";

/** Arkadaşlarım (web /arkadaslar): arkadaş kodu, istekler, sınıf arkadaşları, düello skoru. */
export default function FriendsScreen() {
  const { profile } = useAuth();
  const uid = profile?.uid;
  const t = useTheme();
  const s = useStyles();

  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [mates, setMates] = useState<Classmate[]>([]);
  const [code, setCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!uid) return;
    const offs = [
      watchFriends(uid, setFriends),
      watchIncoming(uid, setIncoming),
      watchOutgoing(uid, setOutgoing),
    ];
    myFriendCode()
      .then(setCode)
      .catch(() => setCode(null));
    loadClassmates().then(setMates);
    return () => offs.forEach((o) => o());
  }, [uid]);

  const addable = useMemo(() => {
    const taken = new Set([
      ...friends.map((f) => f.uid),
      ...outgoing.map((r) => r.to),
      ...incoming.map((r) => r.from),
    ]);
    return mates.filter((c) => !taken.has(c.uid));
  }, [friends, outgoing, incoming, mates]);

  async function run(key: string, fn: () => Promise<string | void>) {
    if (busy) return;
    setBusy(key);
    setMessage(null);
    try {
      const text = await fn();
      if (text) setMessage({ ok: true, text });
    } catch (err) {
      setMessage({ ok: false, text: duelErrorText(err) });
    } finally {
      setBusy(null);
    }
  }

  const sentText = (r: "sent" | "friends") =>
    r === "friends"
      ? "Artık arkadaşsınız! 🎉"
      : "İstek gönderildi. Kabul edince arkadaş olacaksınız.";

  return (
    <ScrollView
      style={{ backgroundColor: t.c.background }}
      contentContainerStyle={s.content}
      keyboardShouldPersistTaps="handled"
    >
      <Card>
        <Text style={s.title}>Arkadaş kodun</Text>
        <Text style={s.code} selectable>
          {code ?? "······"}
        </Text>
        <Muted>
          Farklı okuldan arkadaşın bu kodla seni ekleyebilir. İkiniz de
          onaylayınca arkadaş olursunuz.
        </Muted>
        {code ? (
          <Button
            variant="ghost"
            icon="share-social-outline"
            label="Kodu paylaş"
            onPress={() =>
              Share.share({ message: `Odivon'da arkadaş kodum: ${code}` })
            }
          />
        ) : null}
      </Card>

      <Card>
        <Text style={s.title}>Kodla arkadaş ekle</Text>
        <View style={s.row}>
          <TextInput
            value={codeInput}
            onChangeText={(v) => setCodeInput(v.toUpperCase())}
            placeholder="Arkadaş kodu"
            placeholderTextColor={t.c.textFaint}
            autoCapitalize="characters"
            autoCorrect={false}
            style={s.input}
            accessibilityLabel="Arkadaş kodu"
          />
          <View style={{ width: 100 }}>
            <Button
              label="Ekle"
              busy={busy === "code"}
              onPress={() =>
                codeInput.trim() &&
                run("code", async () => {
                  const r = await addFriend({ code: codeInput.trim() });
                  setCodeInput("");
                  return sentText(r);
                })
              }
            />
          </View>
        </View>
        {message ? (
          <Text
            style={{
              color: message.ok ? t.c.success : t.c.danger,
              fontWeight: "700",
            }}
          >
            {message.text}
          </Text>
        ) : null}
      </Card>

      {incoming.length ? (
        <>
          <SectionTitle>Gelen istekler</SectionTitle>
          {incoming.map((r) => (
            <View key={r.id} style={s.item}>
              <Avatar
                text={initials(r.fromName)}
                fg={t.c.accent}
                bg={t.c.accentSoft}
                size={40}
                round
              />
              <Text style={[s.name, { flex: 1 }]} numberOfLines={1}>
                {r.fromName}
              </Text>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Kabul et"
                onPress={() =>
                  run(r.id, () =>
                    respondFriend(r.from, true).then(
                      () => "Artık arkadaşsınız! 🎉",
                    ),
                  )
                }
                style={[s.pill, { backgroundColor: t.c.successSoft }]}
              >
                <Text style={[s.pillText, { color: t.c.success }]}>Kabul</Text>
              </PressableScale>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Reddet"
                onPress={() =>
                  run(r.id, () =>
                    respondFriend(r.from, false).then(() => undefined),
                  )
                }
                style={[s.pill, { backgroundColor: t.c.dangerSoft }]}
              >
                <Text style={[s.pillText, { color: t.c.danger }]}>Reddet</Text>
              </PressableScale>
            </View>
          ))}
        </>
      ) : null}

      <SectionTitle>Arkadaşlarım ({friends.length})</SectionTitle>
      {friends.length === 0 ? (
        <Muted>
          Henüz arkadaşın yok. Kodunu paylaş ya da sınıf arkadaşlarını ekle.
        </Muted>
      ) : null}
      {friends.map((f) => (
        <View key={f.uid} style={s.item}>
          <Avatar
            text={initials(f.name)}
            fg={t.c.primary}
            bg={t.c.primarySoft}
            size={40}
            round
          />
          <View style={{ flex: 1 }}>
            <Text style={s.name} numberOfLines={1}>
              {f.name}
            </Text>
            <Text style={s.sub}>
              Düello: {f.wins} G · {f.losses} M · {f.draws} B
            </Text>
          </View>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`${f.name} seçenekleri`}
            onPress={() =>
              Alert.alert(f.name, undefined, [
                { text: "Vazgeç", style: "cancel" },
                {
                  text: "Arkadaşlıktan çıkar",
                  onPress: () =>
                    run(f.uid, () => removeFriend(f.uid).then(() => undefined)),
                },
                {
                  text: "Engelle",
                  style: "destructive",
                  onPress: () =>
                    run(f.uid, () =>
                      removeFriend(f.uid, true).then(() => undefined),
                    ),
                },
              ])
            }
            style={{ padding: 6 }}
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={20}
              color={t.c.textMuted}
            />
          </PressableScale>
        </View>
      ))}

      {outgoing.length ? (
        <Muted>
          Bekleyen isteklerin: {outgoing.map((r) => r.toName).join(", ")}
        </Muted>
      ) : null}

      {addable.length ? (
        <>
          <SectionTitle>Sınıf arkadaşların</SectionTitle>
          {addable.map((c) => (
            <View key={c.uid} style={s.item}>
              <Avatar
                text={initials(c.name)}
                fg={t.c.info}
                bg={t.c.infoSoft}
                size={40}
                round
              />
              <View style={{ flex: 1 }}>
                <Text style={s.name} numberOfLines={1}>
                  {c.name}
                </Text>
                <Text style={s.sub}>{c.className}</Text>
              </View>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`${c.name} ekle`}
                onPress={() =>
                  run(c.uid, async () =>
                    sentText(await addFriend({ uid: c.uid })),
                  )
                }
                style={[s.pill, { backgroundColor: t.c.primarySoft }]}
              >
                <Text style={[s.pillText, { color: t.c.primary }]}>
                  {busy === c.uid ? "…" : "Ekle"}
                </Text>
              </PressableScale>
            </View>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const useStyles = makeStyles((t) => ({
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  title: { fontSize: font.h3, fontWeight: "800", color: t.c.text },
  code: {
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: 5,
    color: t.c.primary,
  },
  row: { flexDirection: "row", gap: space.sm, alignItems: "center" },
  input: {
    flex: 1,
    minWidth: 0,
    width: 0,
    borderWidth: 1.5,
    borderColor: t.c.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: font.body,
    fontWeight: "800",
    color: t.c.text,
    backgroundColor: t.c.surface,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    padding: space.md,
    backgroundColor: t.c.surface,
    borderRadius: radius.lg,
    borderWidth: t.mode === "dark" ? 1 : 0,
    borderColor: t.c.border,
  },
  name: { fontSize: font.body, fontWeight: "800", color: t.c.text },
  sub: { fontSize: 12, fontWeight: "600", color: t.c.textMuted },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  pillText: { fontWeight: "800", fontSize: font.small },
}));
