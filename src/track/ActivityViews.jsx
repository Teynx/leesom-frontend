import { useState } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import Section from '../report/Section'
import { forecast, won } from '../simulation/forecast'
import { activities, recommendations, relatedNames } from './activities'
import { expenses } from './management'
import { Panel } from './Dialogs'

const filters = ['전체', '공모전', '대외활동', '인턴', '자격증', '어학', '인강', '프로젝트']
const fee = activity => activity.cost ? won(activity.cost) : '무료'

export function Recommendations({ status, open, team, teams }) {
  const [filter, setFilter] = useState(filters[0])
  const items = status.items ?? activities
  const list = (status.recommendations ?? recommendations).filter(id => filter === filters[0] || items[id].type === filter)
  return <Section title="추천 활동" className="wide" extra={<div className="switch">
    {filters.map(type => <button key={type} aria-pressed={type === filter} onClick={() => setFilter(type)}>{type}</button>)}
  </div>}>
    {list.map(id => {
      const item = items[id]
      const task = status.tasks.find(entry => entry.id === id)
      return <div className="track-suggestion" key={id}>
        <div>
          <small>{item.type} · {item.host} {item.deadline && !task?.record && <span className="track-alert"> · D-{item.deadline}</span>}</small>
          <h3>{item.name}</h3>
          <small>{item.weeks}주 · {item.hours ? `주 ${item.hours}시간` : `${item.people ?? 1}명`} · {fee(item)}</small>
        </div>
        <div>
          AI 추천도 <em>{item.rating}%</em> · 예상 경쟁력 <em>+{item.score}점</em>
          <small>{item.skills.join(' · ')}</small>
        </div>
        <div className="track-links">
          <button className="text-action" onClick={() => open('detail', id)}>상세 보기</button>
          {item.people > 1 && !task?.record && !task?.legacy && <button className="text-action" onClick={() => open('team',id)}>{(id === 'contest' ? team : teams?.[id]) ? '팀원 보기' : 'AI 팀원 매칭'}</button>}
          <button className="text-action" onClick={() => open(task ? 'record' : 'detail', id)}>
            {task ? task.record ? '기록 보기' : '활동 완료' : '트랙에 추가'}<ChevronRight size={15} />
          </button>
        </div>
      </div>
    })}
  </Section>
}

export function ActivityDetail({ id, item = activities[id], task, period, month, team, schedule, open, close }) {
  const [selected, setSelected] = useState(month)
  const fields = [
    ['주관 기관', item.host], ['모집 기간', item.host && (item.deadline ? `마감 D-${item.deadline}` : '상시 모집')],
    ['활동 기간', item.weeks && `${item.weeks}주`], ['필요 인원', item.people ? `${item.people}명` : '개인'],
    ['참여 비용', item.feeNote ?? fee(item)], ['AI 추천도', item.rating && `${item.rating}%`],
    ['예상 경쟁력', `+${item.score}점`], ['확보 역량', item.skills.join(', ')],
    ['연관 기업', item.relatedNames?.join(', ') || (item.related && relatedNames(item).join(', '))],
  ]
  return <Panel title={item.name} close={close}>
    <small>{item.type} · {task ? `${month}개월 차 · ${task.required ? '필수' : '선택'}` : '선택 활동'}</small>
    <dl className="track-facts">
      {fields.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    {item.reason && <><h3>AI 추천 이유</h3><p>{item.reason}</p></>}
    {!task?.record && !task?.legacy && <div className="actions track-buttons">
      <label>활동 일정
        <select value={selected} onChange={e => setSelected(Number(e.target.value))}>
          {Array.from({ length: period }, (_, i) => <option key={i} value={i + 1}>{i + 1}개월 차</option>)}
        </select>
      </label>
      <button onClick={() => schedule(selected)} disabled={Boolean(task && selected === month)}>
        {task ? '일정 변경' : '트랙에 추가'}
      </button>
    </div>}
    <div className="track-links">
      {item.people > 1 && !task?.legacy && (!task?.record || team) && <button className="text-action" onClick={() => open('team',id)}>{team ? '팀원 보기' : 'AI 팀원 매칭'}</button>}
      {task && <button className="text-action" onClick={() => open('record', id)}>{task.record ? '기록 보기' : '활동 완료'}<ArrowRight size={16} /></button>}
    </div>
  </Panel>
}

export function ActivityHistory({ status, open }) {
  const completed = status.tasks.filter(task => task.record)
  return <Section title="나의 활동 이력" className="wide evaluation" extra={<small>완료 {completed.length}개</small>}>
    {!completed.length && <button className="text-action" onClick={() => open('record', status.tasks[0].id)}>활동 기록<ArrowRight size={16} /></button>}
    {completed.map(({ id, record, activity }) =>
      <button key={id} className="track-history" onClick={() => open('record', id)}>
        <span>
          <small>{record.start} ~ {record.end} · {record.role}</small>
          <b>{activity.name}</b>
          {record.summary}
          <small>{record.skills}{record.evidence && ' · 증빙 1건'}</small>
        </span>
        <ChevronRight size={16} />
      </button>)}
  </Section>
}

export function Costs({ plan, status }) {
  const estimate = status.goal?.cost ?? forecast(plan.period).cost
  const { categories, total, usage, rows } = expenses(status, plan.budget)
  const remaining = plan.budget - total
  const colors = ['var(--green)', '#6cae96', '#9fb7bc', '#d0dadd']
  const stops = categories.map(({amount},i) => {
    const start = categories.slice(0,i).reduce((sum,c) => sum + c.amount, 0)
    return colors[i] + ' ' + start / (total || 1) * 100 + '% ' + (start + amount) / (total || 1) * 100 + '%'
  })
  return <Section title="비용 관리" className="wide evaluation" extra={<small>준비 예산 {won(plan.budget)}</small>}>
    <div className="spending"><strong>{won(status.cost)}</strong> 지출 완료 · 예상 비용 {won(total)}
      <span className={remaining < 0 ? 'track-alert' : ''}>예상 {remaining < 0 ? '초과' : '잔여'} {won(Math.abs(remaining))}</span>
    </div>
    {remaining < 0 && <p>유료 강의 대신 무료 강의를 듣거나 교재로 독학해 보세요.</p>}
    <div className="track-expenses">
      <div>
        <h3>예산 사용률</h3>
        <p>{usage === null ? '예산이 0원이에요.' : `예상 ${usage}% · 실제 ${Math.round(status.cost / plan.budget * 100)}%`}</p>
        <div className="skill-bar track-meter"><span style={{width: Math.min(100, usage ?? 0) + '%'}} /></div>
        <small>지출 예정 {won(total - status.cost)}</small>
        {total !== estimate && <p className="roles">시뮬레이션 예상 비용 {won(estimate)}</p>}
      </div>
      <div>
        <h3>항목별 예상 비용</h3>
        <div className="track-breakdown">
          <div className="track-donut" aria-hidden="true" style={{ background:'conic-gradient(' + stops.join(',') + ')' }} />
          <ul className="costs">{categories.map(({name,amount,spent},i) =>
            <li key={name}><i style={{background:colors[i]}} /><span>{name}<small>지출 {won(spent)}</small></span><b>{won(amount)}</b></li>)}</ul>
        </div>
      </div>
    </div>
    <h3>활동별 지출 내역</h3>
    <ul className="costs">{rows.map(({id,name,category,amount,paid}) =>
      <li key={id}><span>{name}<small>{category}</small></span>
        <b>{won(amount)}</b><small>{amount ? paid ? '지출 완료' : '지출 예정' : '무료'}</small></li>)}</ul>
  </Section>
}
