export default function ReportRows({ items }) {
  return <dl className="readiness-rows">
    {items.map(({ label, max, points, detail }) => <div key={label}>
      <dt>{label}</dt>
      <dd>
        <span className="skill-bar" aria-hidden="true"><span style={{ width: points / max * 100 + '%' }} /></span>
        <strong>{points} <small>/ {max}점</small></strong>
      </dd>
      <dd>{detail}</dd>
    </div>)}
  </dl>
}
