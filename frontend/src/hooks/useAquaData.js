import { useCallback, useEffect, useState } from 'react'
import { checkBackendHealth, getDashboardData, setSimulationScenario } from '../services/api'
import { generate24HourHistory } from '../services/mockData'

export function useAquaData() {
  const [mode, setMode] = useState('demo') // 'demo' | 'live'
  const [baseUrl, setBaseUrl] = useState(
    import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
  )
  const [scenario, setScenario] = useState('normal')
  const [pollingMs, setPollingMs] = useState(3500)
  const [isPolling, setIsPolling] = useState(true)
  const [data, setData] = useState(null)
  const [history24h, setHistory24h] = useState(() => generate24HourHistory('normal'))
  const [liveBuffer, setLiveBuffer] = useState([])
  const [error, setError] = useState('')
  const [backendOnline, setBackendOnline] = useState(false)

  const [weatherParams, setWeatherParams] = useState({
    temperature_c: 30,
    rainfall_mm: 0,
    day_of_week_num: 1,
  })
  const [thresholds, setThresholds] = useState({
    lowTankPct: 20,
    minPressureBar: 1.8,
  })
  const [supplyOverrideLiters, setSupplyOverrideLiters] = useState(null)
  const [priorityWeighted, setPriorityWeighted] = useState(false)
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('aquasmart.acknowledged-alerts') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const refresh = useCallback(async () => {
    try {
      const result = await getDashboardData({
        mode,
        baseUrl,
        scenario,
        weatherParams,
        thresholds,
        supplyOverrideLiters,
        priorityWeighted,
      })
      setData(result)
      setError('')

      // Append aggregate reading to live stream buffer (keep last 18 points)
      if (result?.telemetry?.length) {
        const totalInlet = result.telemetry.reduce((s, t) => s + t.inlet_flow_lpm, 0)
        const totalOutlet = result.telemetry.reduce((s, t) => s + t.outlet_flow_lpm, 0)
        const avgPressure =
          result.telemetry.reduce((s, t) => s + t.pressure_bar, 0) / result.telemetry.length
        const timeLabel = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })

        setLiveBuffer((prev) => [
          ...prev.slice(-17),
          {
            time: timeLabel,
            inlet_lpm: Number(totalInlet.toFixed(1)),
            outlet_lpm: Number(totalOutlet.toFixed(1)),
            avg_pressure_bar: Number(avgPressure.toFixed(2)),
          },
        ])
      }
    } catch (err) {
      setError(
        mode === 'live'
          ? `FastAPI backend unreachable at ${baseUrl} (${err.message}). Switch to Demo Mode in Settings or start uvicorn.`
          : err.message
      )
    }
  }, [mode, baseUrl, scenario, weatherParams, thresholds, supplyOverrideLiters, priorityWeighted])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!isPolling) return undefined
    const id = setInterval(refresh, pollingMs)
    return () => clearInterval(id)
  }, [isPolling, pollingMs, refresh])

  const changeScenario = async (nextScenario) => {
    setScenario(nextScenario)
    setSupplyOverrideLiters(null)
    setHistory24h(generate24HourHistory(nextScenario))
    localStorage.removeItem('aquasmart.acknowledged-alerts')
    setAcknowledgedAlertIds([])
    try {
      await setSimulationScenario(nextScenario, { mode, baseUrl })
    } catch {
      // Ignore if backend is offline in demo mode
    }
  }

  const testBackend = async (urlToCheck = baseUrl) => {
    const ok = await checkBackendHealth(urlToCheck)
    setBackendOnline(ok)
    return ok
  }

  const acknowledgeAlert = (alertId) => {
    setAcknowledgedAlertIds((prev) => {
      const next = prev.includes(alertId) ? prev : [...prev, alertId]
      localStorage.setItem('aquasmart.acknowledged-alerts', JSON.stringify(next))
      return next
    })
  }

  const clearAcknowledgements = () => {
    localStorage.removeItem('aquasmart.acknowledged-alerts')
    setAcknowledgedAlertIds([])
  }

  return {
    mode,
    setMode,
    baseUrl,
    setBaseUrl,
    scenario,
    changeScenario,
    pollingMs,
    setPollingMs,
    isPolling,
    setIsPolling,
    data,
    history24h,
    liveBuffer,
    error,
    backendOnline,
    testBackend,
    refresh,
    weatherParams,
    setWeatherParams,
    thresholds,
    setThresholds,
    supplyOverrideLiters,
    setSupplyOverrideLiters,
    priorityWeighted,
    setPriorityWeighted,
    acknowledgedAlertIds,
    acknowledgeAlert,
    clearAcknowledgements,
  }
}
