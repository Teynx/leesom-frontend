export default function Section({ title, extra, children, className = '' }) {
  return <section className={`report-section ${className}`}>
    <div className="section-heading">
      <h2>{title}</h2>
      {extra}
    </div>
    {children}
  </section>
}
