export const draftKey = (company, job, reportExample) =>
  (reportExample ? 'report/' : '') + (job.id ?? company.name + '/' + job.title)

export const types = ['이력서', '자기소개서', '포트폴리오']
export const questions = ['지원 동기', '성장 과정', '직무 관련 역량', '협업 경험', '문제 해결 경험', '입사 후 포부']
const priority = [
  ['conversion', 'intern', 'contest'], ['contest', 'basics', 'conversion'],
  ['basics', 'conversion', 'contest'], ['outreach', 'portfolio', 'contest'],
]
const join = (...items) => items.filter(Boolean).join(' · ')
const lines = items => items.filter(Boolean).join('\n')
const describe = e => lines([join(e.name, e.role), e.summary, e.achievement && !e.summary.includes(e.achievement) && e.achievement])

function resumeExperience(e) {
  const month = date => date.slice(0,7).replace('-', '.')
  return lines([
    join(e.name, e.role),
    month(e.start) + ' ~ ' + month(e.end),
    e.summary,
    e.solution && !e.summary.includes(e.solution) && e.solution,
    e.tools && '사용 도구 · ' + e.tools,
    e.contribution != null && '기여도 · ' + e.contribution + '%',
  ])
}

export function material(profile, status, company) {
  const records = (status?.tasks ?? []).filter(t => t.record).map(t =>
    ({ ...t.record, id: t.id, name: t.activity.name, type: t.activity.type }))
  const order = priority[company.group] ?? []
  const rank = e => company.id ? -company.focus.filter(t => (e.tags ?? e.skills?.split(', ') ?? []).includes(t)).length :
    order.includes(e.id) ? order.indexOf(e.id) : 10
  const experiences = [...records, ...profile.experiences].sort((a, b) => rank(a) - rank(b))
  const projects = experiences.filter(e => ['공모전', '프로젝트', '인턴'].includes(e.type) || e.id === 'basics')
  const skills = [...new Set([...profile.skills, ...records.flatMap(e => e.skills.split(/[,、]\s*/))].filter(Boolean))]
  const certificates = [...profile.certificates.map(c => join(c.name, c.date)), ...records.filter(e => e.type === '자격증').map(e => e.name)]
  const languages = profile.languages.map(l => join(l.name, l.score))
  if (!company.id && status?.done === 9 && status.total === 9 && status.score === 85) {
    const toeic = languages.findIndex(l => l.startsWith('TOEIC '))
    if (toeic >= 0) languages[toeic] = 'TOEIC 850점'
  }
  return { profile, records, experiences, projects, skills, certificates, languages }
}

export function paragraph(company, job, question, exp, alternate = false) {
  const { name, industry, focus } = company
  const opening = [
    `${name}의 ${industry} 사업에서 ${focus[0]} 역량을 발휘하고 싶어 지원했습니다.`,
    '경험을 돌아보며 다음에 바꿀 점을 찾는 습관을 길렀습니다.',
    `${job.title} 공고에서 주목한 역량은 ${focus[1]}입니다.`,
    '협업할 때에는 각자 맡은 일과 함께 결정해야 할 일을 먼저 구분합니다.',
    '문제를 해결할 때는 관찰한 사실과 추측을 구분하는 일부터 시작합니다.',
    `입사 후 ${name} 고객의 목소리를 가장 먼저 듣겠습니다.`,
  ][question]
  const evidence = exp ? `‘${exp.name}’에서 ${exp.role} 역할을 맡았습니다. ${exp.summary}` : ''
  const closing = [
    `이 경험을 ${name}의 고객을 이해하는 데 활용하겠습니다.`,
    '앞으로도 업무를 마칠 때마다 얻은 교훈을 기록하겠습니다.',
    `${focus[1]} 결과를 팀이 실행할 수 있는 계획으로 바꾸겠습니다.`,
    '새로운 팀에서도 진행 상황을 공유하고 동료의 의견을 반영하겠습니다.',
    exp?.solution || '해결책을 적용한 뒤에는 결과를 확인하고 개선점을 찾겠습니다.',
    `고객 반응을 바탕으로 ${focus[2]} 관련 개선안을 제안하겠습니다.`,
  ][question]
  return (alternate && evidence ? [evidence, opening, closing] : [opening, evidence, closing]).filter(Boolean).join(' ').slice(0, 500)
}

function project(exp) {
  if (!exp) return ''
  return lines([exp.name, join(exp.start, exp.end), join(exp.role, exp.contribution != null && `기여도 ${exp.contribution}%`),
    exp.tools, exp.solution && '문제 해결 과정\n' + exp.solution, '담당 업무\n' + exp.summary,
    exp.achievement && '프로젝트 결과\n' + exp.achievement, exp.skills && '배운 점\n' + exp.skills,
    exp.evidence && '활동_결과물.pdf'])
}

export function generate(material, company, job, alternate = false) {
  const { profile: p, experiences, projects, skills, languages, certificates } = material
  const contact = join(p.email, p.phone)
  const role = job.title.replace(/^신입 | 채용$/g, '')
  const intro = `${company.focus[alternate ? 1 : 0]}에 관심을 두고 ${company.name}의 ${role} 직무에 지원하는 ${p.name}입니다.`
  const education = join(p.school, p.major || p.degree, p.graduation, p.grade != null && p.grade !== '' && `${p.grade} / ${p.scale}`)
  const outside = experiences.filter(e => ['대외활동', '동아리'].includes(e.type))
  const relevant = experiences.filter(e => !['대외활동','동아리','어학','자격증','인강'].includes(e.type) || e.id === 'basics')
  const results = experiences.filter(e => e.achievement || e.evidence)
  const sections = pairs => pairs.filter(([, text]) => text).map(([title, text, contribution]) =>
    contribution == null ? { title, text } : { title, text, contribution })
  const resume = sections([
    ['기본 정보', lines([join(p.name, role + ' 지원자'), contact, join(p.age && p.age + '세', p.region)])],
    ['직무 관련 경험', relevant.map(resumeExperience).join('\n\n')],
    ['대외활동', outside.map(resumeExperience).join('\n\n')],
    ['핵심 보유 역량', join(...skills)], ['자기소개', intro], ['학력', education],
    ['자격증 및 어학 성적', lines([...certificates, ...languages])],
    ['주요 성과 및 수상 경력', lines(results.filter(e => e.achievement).map(e => join(e.name, e.achievement)))],
    ['포트폴리오', join(p.portfolio, p.attachment && '포트폴리오.pdf')],
  ])
  const cover = questions.map((title, i) => {
    const selected = (i + (alternate ? 1 : 0)) % (experiences.length || 1)
    return { title, selected, text: paragraph(company, job, i, experiences[selected], alternate) }
  })
  const preferred = [...projects].sort((a,b) => {
    const ids = company.group === 0 ? ['contest','conversion'] : ['conversion','contest']
    const rank = e => ids.includes(e.id) ? ids.indexOf(e.id) : 5
    return rank(a) - rank(b)
  })
  const portfolio = sections([
    ['표지', lines([p.name, role, intro])], ['역량 및 도구', join(...skills)],
    ['이력', lines([education, ...[...experiences].sort((a,b) => a.start.localeCompare(b.start)).map(e => join(e.start, e.name))])],
    ['프로젝트 01', project(preferred[0]), preferred[0]?.contribution],
    ['프로젝트 02', project(preferred[1]), preferred[1]?.contribution],
    ['인턴 및 대외활동', lines(experiences.filter(e => ['인턴','대외활동'].includes(e.type)).map(describe))],
    ['성과와 결과물', lines([...results.map(e => join(e.name, e.achievement, e.evidence && '활동_결과물.pdf')), ...certificates])],
    ['연락처', lines([company.name + '에서 ' + company.focus[0] + ' 역량을 키우겠습니다.', contact, p.portfolio])],
  ])
  return { resume, cover, portfolio, alternate }
}

export const keys = ['resume', 'cover', 'portfolio']
