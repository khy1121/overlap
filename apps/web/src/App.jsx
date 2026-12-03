import { lazy, Suspense, useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import { useToast } from './hooks/useToast'
import AppBar from './components/AppBar'
import ErrorBoundary from './components/ErrorBoundary'
import Landing from './components/Landing'
import UpdateBanner from './components/UpdateBanner'
import TabBar from './components/TabBar'

// 첫 화면(Landing)에 필요 없는 화면은 따로 나눠, 들어갈 때 불러와요 (첫 화면 JS를 가볍게)
const Home = lazy(() => import('./components/Home'))
const InviteGate = lazy(() => import('./components/InviteGate'))
const Board = lazy(() => import('./components/Board'))
const NewMeeting = lazy(() => import('./components/NewMeeting'))
const MySchedule = lazy(() => import('./components/MySchedule'))
const Friends = lazy(() => import('./components/Friends'))
const Settings = lazy(() => import('./components/Settings'))
const Privacy = lazy(() => import('./components/Privacy'))
const Terms = lazy(() => import('./components/Terms'))
const DeleteAccountInfo = lazy(() => import('./components/DeleteAccountInfo'))
const Feedback = lazy(() => import('./components/Feedback'))
const Inbox = lazy(() => import('./components/Inbox'))

const params = new URLSearchParams(window.location.search)
const MID = params.get('m')
// 로그인 후 하위 페이지: /?page=new | schedule | friends | settings | feedback | inbox(관리자)
const PAGES = { new: NewMeeting, schedule: MySchedule, friends: Friends, settings: Settings, feedback: Feedback, inbox: Inbox }
const Page = PAGES[params.get('page')]
// 하단 탭이 보이는 화면: 홈(약속) · 내 일정 · 친구
const TAB = MID ? null : !params.get('page') ? 'home' : { schedule: 'schedule', friends: 'friends' }[params.get('page')] || null

// 저장된 로그인(supabase 기본 키 sb-…-auth-token)도, 주소창의 로그인 결과(code·error)도 없으면 확실히 '로그인 전'이에요.
// 이때는 세션 확인을 기다리지 않고 바로 그려서, index.html이 미리 그린 첫 화면을 '불러오는 중'으로 덮지 않아요 (같은 조건).
function isSignedOut() {
  if (params.get('code') || params.get('error') || params.get('error_description')) return false
  try {
    return !Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k))
  } catch {
    return false // 저장소 막힘: 예전처럼 확인을 기다려요
  }
}

export default function App() {
  const [session, setSession] = useState(() => (isSignedOut() ? null : undefined)) // undefined = 아직 모름
  const toast = useToast()

  useEffect(() => {
    // 다른 화면에서 이동하며 남긴 한 줄 알림 (예: 약속 삭제 후 홈으로)
    try {
      const flash = sessionStorage.getItem('overlap:flash')
      if (flash) {
        sessionStorage.removeItem('overlap:flash')
        toast(flash)
      }
    } catch { /* 저장소 막힘 */ }
    const err = params.get('error_description')
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      const back = MID ? `/?m=${MID}` : params.get('page') ? `/?${new URLSearchParams({ page: params.get('page'), ...(params.get('kakao_friends') ? { kakao_friends: '1' } : {}) })}` : '/'
      if (params.get('code') || err) window.history.replaceState(null, '', back)
      if (err) toast(/already linked/i.test(err) ? '이 카카오 계정은 이미 다른 Overlap 계정에 연결돼 있어요.' : `로그인하지 못했어요: ${err}`)
      else if (params.get('linked') === 'kakao') {
        window.history.replaceState(null, '', '/')
        toast('카카오 계정을 연결했어요. 이제 카카오로도 로그인할 수 있어요.')
      }
    })
    const { data } = supabase.auth.onAuthStateChange((_ev, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [toast])

  let view
  if (session === undefined) view = <Center>불러오는 중…</Center>
  else if (MID) view = session ? <Board key={MID} mid={MID} session={session} /> : <InviteGate mid={MID} />
  else if (params.get('page') === 'privacy') view = <Privacy /> // 로그인 없이도 볼 수 있어요
  else if (params.get('page') === 'terms') view = <Terms />
  else if (params.get('page') === 'delete-account') view = <DeleteAccountInfo /> // 스토어 정책: 앱 없이 삭제 요청하는 웹 주소
  else if (!session) view = <Landing />
  else view = Page ? <Page session={session} /> : <Home session={session} />

  return (
    <div className="wrap">
      <AppBar session={session} tab={session ? TAB : null} />
      {/* 화면 하나가 깨져도 위 막대는 남고, 이 자리에 '다시 시도' 안내가 떠요 */}
      <main className={session && TAB ? 'pb-[76px] md:pb-0' : ''}><ErrorBoundary><Suspense fallback={<Center>불러오는 중…</Center>}>{view}</Suspense></ErrorBoundary></main>
      {session && TAB && <TabBar active={TAB} />}
      <UpdateBanner />
    </div>
  )
}

export function Center({ children }) {
  return <div className="grid min-h-[40vh] place-items-center text-center text-ink2">{children}</div>
}
