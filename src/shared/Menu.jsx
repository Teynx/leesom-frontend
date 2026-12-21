import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import './menu.css'

export function Privacy({ reset, close, confirm }) {
  const [warning, setWarning] = useState(confirm)
  return <div className="report fit-page menu-overlay">
    <Panel title={warning ? '내 데이터를 초기화할까요?' : '설정 · 개인정보 보호'} className="fit-modal" close={close}>
      {warning ? <>
        <p>기본 예시를 제외한 내잎핏 기록이 모두 삭제돼요. 삭제 후에는 복구할 수 없어요.</p>
        <div className="actions track-buttons">
          <button className="secondary" onClick={close}>취소</button>
          <button onClick={reset}>초기화하기</button>
        </div>
      </> : <>
        <h3>브라우저에 저장된 정보</h3>
        <p>프로필, 진단, 관심 기업, 성장 계획, 팀과 활동, 컨디션, 서류, 지원 내역, 알림 읽음 상태</p>
        <p>기록은 암호화되지 않아 같은 브라우저를 쓰는 사람도 볼 수 있어요. 외부 AI나 기업에 정보를 보내지 않아요.</p>
        <div className="actions track-buttons"><button onClick={() => setWarning(true)}>내 데이터 초기화</button></div>
      </>}
    </Panel>
  </div>
}

const stages = [
  ['sample','예시 프로필 불러오기'], ['initial','최초 진단 상태로 이동'], ['created','성장 트랙 생성 상태로 이동'],
  ['finish','6개월 후로 이동'], ['reset','전체 데이터 초기화'],
]

export function DemoMenu({ select, practice }) {
  return <div className="menu-items">
    {practice && <button onClick={() => select('restore')}>기존 트랙으로 돌아가기<ChevronRight size={15} /></button>}
    {stages.map(([id,title]) => <button key={id} onClick={() => select(id)}>{title}<ChevronRight size={15} /></button>)}
  </div>
}

export function Alerts({ alerts: {items,seen,mark}, open }) {
  return <div className="menu-items">
    <div className="menu-title"><strong>알림</strong>
      <button className="text-action" onClick={() => mark(items.map(a => a.id))}>모두 읽음</button>
    </div>
    {items.map(a => <button key={a.id} className={seen.includes(a.id) ? 'seen' : 'new'} onClick={() => {
      mark([a.id])
      open(a.path,a.params)
    }}><span>{a.message}<small>{a.time}</small></span></button>)}
  </div>
}
