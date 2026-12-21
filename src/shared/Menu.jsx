import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import './menu.css'

export function Privacy({ reset, close, confirm }) {
  const [warning, setWarning] = useState(confirm)
  return <div className="report fit-page menu-overlay">
    <Panel title={warning ? '시연 데이터를 초기화할까요?' : '설정 · 개인정보 보호'} className="fit-modal" close={close}>
      {warning ? <>
        <p>이 브라우저에 저장된 내잎핏 프로필, 진단, 관심 기업, 모든 기간의 트랙·팀·활동 기록, 컨디션, 서류와 지원 내역을 삭제해요. 삭제한 기록은 복원할 수 없어요.</p>
        <p>고정 성장 리포트와 기본 예시는 그대로 남아요.</p>
        <div className="actions track-buttons">
          <button className="secondary" onClick={close}>취소</button>
          <button onClick={reset}>초기화하기</button>
        </div>
      </> : <>
        <h3>지금 저장하는 정보</h3>
        <p>이 브라우저의 로컬 저장소에 가상 프로필, 진단, 관심 기업, 성장 계획, 팀과 활동, 컨디션, 서류, 지원 내역과 알림 읽음 상태를 저장해요. 실제 이력서나 증빙 파일을 업로드하지 않아요.</p>
        <p>컨디션은 별도 항목으로 저장하며 지원 서류와 기업 평가에서 제외해요. 팀원 매칭은 공개 동의 후에만 진행해요. 외부 AI나 기업에는 정보를 보내지 않아요.</p>
        <p>현재는 암호화나 사용자별 접근 제한이 없어요. 같은 브라우저를 쓰는 사람도 볼 수 있으니 실제 개인정보는 입력하지 마세요.</p>
        <h3>정식 서비스 보호 계획</h3>
        <p>개인정보 암호화, 이력서와 포트폴리오의 비공개 관리, AI 분석 시 식별정보 최소화, 본인 확인 후 기록 열람과 삭제를 지원할 예정이에요.</p>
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
    <small>최초 진단과 생성 단계는 기존 트랙과 별도로 시연해요.</small>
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
