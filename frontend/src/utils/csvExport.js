/**
 * Converts an array of flat objects into a CSV string and triggers a browser download.
 */
export function exportToCsv(filename, rows) {
  if (!rows || !rows.length) return false

  const headers = Object.keys(rows[0])
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val)
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(',')),
  ]

  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
  return true
}

/**
 * Parses CSV text into { headers, rows, totalRows } (capped at maxRows for fast UI preview).
 */
export function parseCsvPreview(csvText, maxRows = 100) {
  if (!csvText) return { headers: [], rows: [], totalRows: 0 }

  const lines = csvText.split(/\r?\n/).filter((line) => line.trim().length > 0)
  if (!lines.length) return { headers: [], rows: [], totalRows: 0 }

  const splitCsvLine = (line) => {
    const result = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"'
          i += 1
        } else {
          inQuotes = !inQuotes
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim())
        current = ''
      } else {
        current += ch
      }
    }
    result.push(current.trim())
    return result
  }

  const headers = splitCsvLine(lines[0])
  const totalRows = Math.max(0, lines.length - 1)
  const limit = Math.min(lines.length, maxRows + 1)
  const rows = []

  for (let i = 1; i < limit; i += 1) {
    const values = splitCsvLine(lines[i])
    const obj = {}
    headers.forEach((h, idx) => {
      obj[h] = values[idx] ?? ''
    })
    rows.push(obj)
  }

  return { headers, rows, totalRows }
}
