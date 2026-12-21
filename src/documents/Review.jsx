import { useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { Panel } from '../track/Dialogs'
import Clover from '../shared/Clover'
import { types } from './generate'
import { initial } from '../report/data'

export function Review({ account, company, job, profile, selected, close, edit, preview, submit }) {
  const [checked, setChecked] = useState(false)
  const [consent, setConsent] = useState(false)
  return <Panel title="지원서 최종 검토" close={close} className="fit-modal">
    <h3>{company.name} · {job.title}</h3>
    <p>직무 적합도 {company.pending ? '평가 전' : company.fit+'%'} · 마감 D-{job.deadline}</p>
    <h3>지원자 정보</h3>
    <p>{profile.name} · {profile.school} {profile.major}<br />{profile.email}</p>
    <button className="text-action" onClick={edit}>지원자 정보 수정</button>
    <h3>제출 서류</h3>
    {account && <p>선택한 서류를 저장하고 모의 지원 내역에 추가해요. 기업에 전송되지 않아요.</p>}
    {selected.map(i => <div className="doc-file" key={i}>
      {profile.name}_{company.name}_{types[i]}.pdf
      <button className="text-action" onClick={() => preview(i)}>미리보기</button>
    </div>)}
    <label className="track-consent"><input type="checkbox" checked={checked} onChange={() => setChecked(!checked)} />제출 서류와 지원 정보를 최종 확인했습니다.</label>
    <label className="track-consent"><input type="checkbox" checked={consent} onChange={() => setConsent(!consent)} />지원을 위한 개인정보 제공에 동의합니다.</label>
    {account?.error && <p role="alert">{account.error.message}</p>}
    <div className="actions track-buttons">
      <button className="secondary" onClick={close}>돌아가기</button>
      <button disabled={account?.busy || !checked || !consent} onClick={submit}>지원 내역에 추가</button>
    </div>
  </Panel>
}

export function Receipt({ baseline, receipt, report, again }) {
  const { name, job, score, companies, done, files } = receipt
  return <section className="doc-success">
    <div className="doc-celebration"><Clover complete /></div>
    <CircleCheck size={24} />
    <h1>지원 내역에 추가했어요</h1>
    <p>{name} · {job}</p>
    <dl className="track-facts">
      <div><dt>취업 경쟁력</dt><dd>{(baseline ?? initial).score}점 → {score}점</dd></div>
      <div><dt>추천 기업</dt><dd>{(baseline ?? initial).companies}곳 → {companies}곳</dd></div>
      <div><dt>완료한 활동</dt><dd>{done}개</dd></div>
      <div><dt>완성한 서류</dt><dd>{files.length}개</dd></div>
    </dl>
    <div className="actions">
      <button className="secondary" onClick={report}>성장 리포트 보기</button>
      <button onClick={again}>다른 기업 서류 준비하기</button>
    </div>
  </section>
}
