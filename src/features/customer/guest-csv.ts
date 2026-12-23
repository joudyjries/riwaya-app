/** Handles escaped quotes, commas and CRLF without a spreadsheet dependency. */
export function parseGuestCsv(content: string): { name: string; email: string; phone: string }[] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', quoted = false
  const input = content.replace(/^\uFEFF/, '')
  for (let index = 0; index <= input.length; index++) {
    const char = input[index]
    if (char === '"') {
      if (quoted && input[index + 1] === '"') { cell += '"'; index++ } else quoted = !quoted
    } else if ((char === ',' || char === '\n' || char === undefined) && !quoted) {
      row.push(cell.trim()); cell = ''
      if (char !== ',') { if (row.some(Boolean)) rows.push(row); row = [] }
    } else if (char !== '\r' || quoted) cell += char ?? ''
  }
  if (quoted || rows.length < 2) throw new Error('invalidCsv')
  const headers = rows[0].map((value) => value.toLowerCase())
  const nameIndex = headers.indexOf('name')
  if (nameIndex < 0) throw new Error('missingNameColumn')
  const seen = new Set<string>()
  return rows.slice(1).flatMap((values) => {
    const name = values[nameIndex]?.trim()
    const email = values[headers.indexOf('email')]?.trim() ?? ''
    const phone = values[headers.indexOf('phone')]?.trim() ?? ''
    const key = email ? `email:${email.toLowerCase()}` : phone ? `phone:${phone.replace(/\D/g, '')}` : undefined
    if (!name || key && seen.has(key)) return []
    if (key) seen.add(key)
    return [{ name, email, phone }]
  })
}
