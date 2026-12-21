import './menu.css'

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
