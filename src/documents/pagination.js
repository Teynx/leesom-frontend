// 기존에 저장한 자유 형식 수정본에는 기간 줄이 없을 수 있다.
export function experienceRows(text) {
  return text.trim().split(/\n\s*\n/).filter(Boolean).map(row => {
    const [heading, ...body] = row.split('\n')
    const [name, ...roles] = heading.split(' · ')
    const period = /^\d{4}[.-]\d{2} ~ /.test(body[0]) ? body.shift() : ''
    return { name, role: roles.join(' · '), period, body }
  })
}

export function paginate(blocks, heights, capacity, headingHeight) {
  const pages = []
  let remaining = 0
  for (let i = 0; i < blocks.length; i++) {
    const { chapter, newPage } = blocks[i]
    const height = heights[i]
    if (!pages.length || newPage || height > remaining) {
      pages.push({ chapter, indexes: [] })
      remaining = capacity - (chapter ? headingHeight : 0)
    }
    pages.at(-1).indexes.push(i)
    remaining -= height
  }
  return pages
}

// 긴 본문은 폭과 줄 수를 함께 제한해 한 단락이 한 장보다 커지지 않게 한다.
export function chunks(text) {
  const parts = []
  let rest = text.trim()
  while (rest) {
    const lines = rest.split('\n', 13)
    const end = Math.min(420, lines.length > 12 ? lines.slice(0,12).join('\n').length : rest.length)
    const space = rest.lastIndexOf(' ', end)
    const limit = end === 420 && rest.length > end && space > 340 ? space : end
    parts.push(rest.slice(0,limit))
    rest = rest.slice(limit).trimStart()
  }
  return parts
}
