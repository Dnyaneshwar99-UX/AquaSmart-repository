export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—'
  return Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatLiters(liters) {
  const num = Number(liters || 0)
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(2)} ML`
  }
  if (num >= 1_000) {
    return `${formatNumber(Math.round(num / 1_000))} kL`
  }
  return `${formatNumber(Math.round(num))} L`
}

export function formatTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function formatScenarioLabel(scenario) {
  const labels = {
    normal: 'Normal Operations',
    high_demand: 'High Demand Surge',
    leakage: 'Possible Leakage (Z3)',
    low_supply: 'Low Reservoir Supply',
  }
  return labels[scenario] || scenario
}
