import { useState } from 'react'
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Constants from 'expo-constants'
import { supabase } from '../lib/supabase'
import { type, useTheme } from '../lib/theme'
import { openPrivacy } from '../lib/web'
import { Button, Card } from '../ui'

// 웹 의견 보내기(/?page=feedback)와 같은 종류·서버 함수(submit_feedback)
const KINDS = [
  { key: 'bug', label: '🐞 버그 신고', hint: '어떤 화면에서, 무엇을 눌렀을 때, 어떻게 됐는지 적어 주세요.' },
  { key: 'idea', label: '💡 개선 아이디어', hint: '있으면 좋겠는 기능이나 불편했던 점을 알려 주세요.' },
  { key: 'etc', label: '💬 기타', hint: '무엇이든 편하게 남겨 주세요.' },
]
const ERRORS = {
  'too short': '내용을 5자 이상 적어 주세요.',
  'too long': '내용은 2000자까지 적을 수 있어요.',
  'rate limited': '잠시 후 다시 보내 주세요. (짧은 시간에 너무 많이 보냈어요)',
}
// 함께 보내는 정보: 화면(앱 설정), 앱 버전, 기기 OS
const CTX = {
  page: '앱 · 설정',
  version: `app ${Constants.expoConfig?.version || '?'}`,
  ua: `${Platform.OS} ${Platform.Version}`,
}

/** 의견 보내기 (설정 → 의견 보내기) */
export default function FeedbackScreen({ navigation }) {
  const insets = useSafeAreaInsets()
  const { c, radius } = useTheme()
  const [kind, setKind] = useState('bug')
  const [message, setMessage] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const current = KINDS.find((k) => k.key === kind)
  const len = message.trim().length

  async function submit() {
    if (len < 5) return Alert.alert('', ERRORS['too short'])
    setBusy(true)
    const { error } = await supabase.rpc('submit_feedback', {
      p_kind: kind,
      p_message: message.trim(),
      p_anonymous: anonymous,
      p_page: CTX.page,
      p_version: CTX.version,
      p_ua: CTX.ua,
    })
    setBusy(false)
    if (error) {
      const key = Object.keys(ERRORS).find((k) => error.message.includes(k))
      return Alert.alert('', key ? ERRORS[key] : '보내지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
    setSent(true)
  }

  if (sent) {
    return (
      <View style={[styles.wrap, { flex: 1, backgroundColor: c.paper }]}>
        <Card style={{ paddingVertical: 16, gap: 10 }}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: c.ink }}>고마워요! 🙌</Text>
          <Text style={[type.body, { color: c['ink-2'] }]}>보내 주신 내용은 꼼꼼히 읽고 서비스를 고치는 데 쓸게요.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button small kind="soft" label="하나 더 보내기" onPress={() => { setSent(false); setMessage('') }} />
            <Button small kind="plain" label="돌아가기" onPress={() => navigation.goBack()} />
          </View>
        </Card>
      </View>
    )
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.paper }} contentContainerStyle={[styles.wrap, { paddingBottom: 20 + insets.bottom }]} keyboardShouldPersistTaps="handled">
      <Text style={[type.body, { color: c['ink-2'] }]}>버그나 고치면 좋을 점을 알려 주세요. 하나하나 읽어요.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityRole="radiogroup">
        {KINDS.map((k) => (
          <Pressable
            key={k.key}
            accessibilityRole="radio"
            accessibilityState={{ checked: kind === k.key }}
            onPress={() => setKind(k.key)}
            style={[styles.kind, { borderRadius: radius.md, backgroundColor: kind === k.key ? c['pen-strong'] : c['rule-2'] }]}
          >
            <Text style={[type.caption, { fontWeight: '700', color: kind === k.key ? c['pen-ink'] : c.ink }]}>{k.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ gap: 4 }}>
        <TextInput
          accessibilityLabel="내용"
          style={[styles.input, { backgroundColor: c['rule-2'], color: c.ink, borderRadius: radius.md }]}
          multiline
          textAlignVertical="top"
          maxLength={2000}
          placeholder={current.hint}
          placeholderTextColor={c['ink-2']}
          value={message}
          onChangeText={setMessage}
        />
        <Text style={[type.caption, { alignSelf: 'flex-end', color: len < 5 ? c['ink-2'] : c.accent }]}>{len < 5 ? '최소 5자 · ' : ''}{message.length}/2000</Text>
      </View>
      <View style={[styles.anon, { backgroundColor: c['rule-2'], borderRadius: radius.md }]}>
        <View style={{ flex: 1 }}>
          <Text style={[type.body, { fontWeight: '700', color: c.ink }]}>익명으로 보내기</Text>
          <Text style={[type.caption, { color: c['ink-2'] }]}>켜면 내 계정 정보를 함께 저장하지 않아요. 대신 답변을 드릴 수 없어요.</Text>
        </View>
        <Switch accessibilityLabel="익명으로 보내기" value={anonymous} onValueChange={setAnonymous} trackColor={{ true: c.pen }} />
      </View>
      <Text style={[type.caption, { color: c['ink-2'] }]}>
        문제를 찾기 위해 앱 버전({CTX.version})과 기기 정보({CTX.ua})를 함께 저장해요. 자세한 내용은{' '}
        <Text style={{ color: c.accent, textDecorationLine: 'underline' }} onPress={openPrivacy}>개인정보처리방침</Text>을 확인해 주세요.
      </Text>
      {/* 짧아도 버튼은 눌리게 하고 이유를 알려 줘요 (웹과 같아요) */}
      <Button label={busy ? '보내는 중…' : '보내기'} busy={busy} onPress={submit} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  wrap: { padding: 20, gap: 14 },
  kind: { minHeight: 40, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 160, padding: 12, fontSize: 15, lineHeight: 22 },
  anon: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
})
