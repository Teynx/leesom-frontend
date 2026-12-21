import { ChevronRight } from 'lucide-react'
import './menu.css'

const stages = [
  ['sample','예시 프로필 불러오기'], ['initial','최초 진단 상태로 이동'], ['created','성장 트랙 생성 상태로 이동'],
  ['finish','6개월 후로 이동'],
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
    }}><span>{a.message}{a.time && <small>{a.time}</small>}</span></button>)}
  </div>
}
