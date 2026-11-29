import { Component } from 'react'

/**
 * 화면을 그리다 오류가 나면 화면 전체가 하얗게 사라지는 대신 '다시 시도' 안내를 보여 줘요.
 * (React는 잡히지 않은 렌더 오류가 나면 화면을 통째로 내려요)
 * 페이지 이동은 주소(?m=, ?page=)를 새로 여는 방식이라, 다시 시도는 새로고침이에요.
 */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('[Overlap] 화면 오류', error, info?.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <section className="sheet mx-auto mt-6 max-w-[460px]" role="alert">
        <h1 className="mb-1 text-[24px] font-extrabold">화면을 불러오지 못했어요</h1>
        <p className="small m-0">잠시 문제가 생겼어요. 다시 시도해도 안 되면 홈에서 다시 열어 주세요.</p>
        <div className="mt-4 flex gap-2">
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>다시 시도</button>
          <a href="/" className="btn">홈으로</a>
        </div>
      </section>
    )
  }
}
