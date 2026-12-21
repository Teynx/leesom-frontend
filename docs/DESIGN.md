# 내잎핏 디자인 기준

**FE-06 성장 리포트의 현재 구현이 모든 화면의 원본이다.** 기준 커밋은 `83e3937`이다. 첨부 기획서 0장, 1장, 8장과 화면별 와이어프레임 중 이 문서와 충돌하는 시각 지시는 아래 기준으로 대체한다. 기능과 데이터는 [작업표](PLAN.md)를 따른다.

## 원본과 적용 순서

1. [App.jsx](../src/App.jsx)의 로고, 메뉴, 헤더, 알림과 프로필을 그대로 사용한다. 현재 메뉴와 경로, 해당 화면의 데이터만 바꾼다.
2. [index.css](../src/index.css) 위에 [report.css](../src/report/report.css)의 `.report-page`가 적용된 **최종값**을 읽는다. 루트의 초기 색상과 폭을 그대로 복사하면 리포트와 달라진다.
3. [Report.jsx](../src/report/Report.jsx), [Section.jsx](../src/report/Section.jsx), [charts.css](../src/report/charts.css)를 기준으로 구조와 표현을 고른다. [Simulation.jsx](../src/simulation/Simulation.jsx)는 기간 입력과 표를 추가한 적용 예다.
4. 새 화면의 고유 규칙은 해당 폴더 CSS에서 페이지 클래스 또는 고유 접두사로 한정한다. `.report-page`, `.actions`, `.report-section`, `table`, `dialog` 등 공유 선택자를 전역으로 덮어쓰지 않는다.

## 고정 규격

| 대상 | 기존 리포트 기준 |
| --- | --- |
| 바탕과 구성 | 흰 본문, 왼쪽 `#f8f9fa` 사이드바, 본문 시작에 짙은 1px 선, 섹션 사이 얇은 회색 선 |
| 데스크톱 | 사이드바 224px, 헤더 안쪽 62px, 헤더와 본문 최대 1320px, 좌우 여백 `clamp(28px, 4.4vw, 76px)` |
| 본문 | 위 38px, 아래 72px, 제목 아래 28px, 왼쪽과 오른쪽 열 비율 1.2 대 1, 열 간격 `clamp(40px, 5vw, 84px)` |
| 섹션 | 위 27px, 아래 34px, 제목 줄 최소 30px, 내용까지 17px. 전체 폭은 `.wide` |
| 서체 | Pretendard Variable, 숫자 폭 고정. 본문 15px, 보조 13~14px, 페이지 제목 30px·730, 섹션 19px·680, 핵심 숫자 46px·680, 단위 22px·600 |
| 글자와 선 | `--text #1c2326`, `--muted #677178`, `--line #e6e9eb`, `--rule #d8dddf` |
| 강조 | `--green #138361` 그래프, `--deep #08694f` 증감과 링크, `--mint #e5f2ed` 선택, `#b8c3c4` 비교, `#b7653f` 주의 |
| 동작 | 제목 오른쪽 `.actions`에 38px 높이, 6px 모서리, 14px 글자. 주요 버튼은 본문색 바탕과 흰 글자. 선택기는 얇은 외곽선 |
| 표와 차트 | 첫 열 왼쪽, 수치 오른쪽, 열 제목 13px, 일반 행 48px, 요약 행 57px. 비교 막대 6px, 범례 8px. 단위는 점·곳·건·원·%·%p |
| 반응형 | 1220px 이하 사이드바 208px 및 균등 2열, 1040px 이하 메뉴 접기, 840px 이하 단일 열, 680px 이하 제목 25px 및 여백 20px, 365px 이하 여백 14px |

## 기획서의 화면 요소를 옮기는 법

| 기획 의도 | 적용 방식 |
| --- | --- |
| 핵심 성과와 지표 카드 | 상단 첫 두 섹션에 `.reading`과 요약 표를 나란히 둔다. 숫자와 비교 기준을 함께 쓴다. 큰 배너, 배경 일러스트, 카드 그림자는 추가하지 않는다. |
| AI 추천과 안내 | 실제로 바뀌는 수치와 이유를 짧게 쓰고 `.text-action`으로 다음 행동을 연결한다. 리포트 하단 ‘지원 서류 준비’를 참고한다. |
| 탭과 선택 상태 | `.switch`의 하단 선과 굵기, `aria-pressed`를 쓴다. 주요 메뉴는 기존 `aria-current`를 유지한다. |
| 기업·활동 목록 | 행 간격과 정렬을 맞추고 상세 정보는 기존 우측 패널 방식으로 연다. 가로 비교표·팀 매칭처럼 폭이 필요한 작업만 중앙 대화상자를 쓴다. |
| 동작 피드백 | 선택은 즉시 반영하고 숫자와 막대는 약 400ms에 맞춘다. 키보드 포커스, Esc 닫기, 동작 줄이기를 지원한다. |
| 로고와 문장 | 현재 SVG와 김민지의 프로필을 사용한다. 제목은 짧게, 단위는 숫자 옆에, 설명은 ‘해요’체로 쓴다. |

## 새 화면의 기본 구조

```jsx
<main className="report page-name">
  <div className="page-title">
    <div><h1>{title}</h1><p>김민지 · 마케팅</p></div>
    <div className="actions">{actions}</div>
  </div>
  <div className="report-grid">
    <Section title={primaryTitle} extra={controls}>{primary}</Section>
    <Section title={summaryTitle} className="summary">{summary}</Section>
    <Section title={detailTitle} className="wide">{details}</Section>
  </div>
</main>
```

<a id="check"></a>
## 화면을 넘기기 전

- [ ] 리포트의 제목, 섹션 순서, 기간 선택, 저장, 차트와 상세 패널, 인쇄 규칙에 변경이 없는지 확인한다.
- [ ] 새 화면에서 로고·사이드바·헤더를 다시 만들지 않았는지, 공통 클래스에 새 전역 CSS가 적용되지 않는지 검사한다.
- [ ] 1440px 기준선과 840px 단일 열, 390px·320px에서의 제목·버튼·표를 사용자 검수 항목에 포함한다. 긴 비교표만 내부 스크롤을 허용한다.
- [ ] 체크섬 불일치는 원본과 변경 경위를 먼저 확인한다. 검사를 통과시키기 위해 기준 파일을 재생성하지 않는다.
