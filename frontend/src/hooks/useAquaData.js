import { useCallback, useEffect, useState } from 'react'
import { checkBackendHealth, getDashboardData, setSimulationScenario } from '../services/api'
import { generate24HourHistory } from '../services/mockData'

const INITIAL_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
).replace(/\/+$/, '')

export function useAquaData() {
  const [mode, setMode] = useState('demo')
  const [baseUrl, setBaseUrl] = useState(INITIAL_BASE_URL)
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

  // Auto-detect running FastAPI backend on startup so frontend integrates immediately
  useEffect(() => {
    let active = true
    checkBackendHealth(INITIAL_BASE_URL).then((ok) => {
      if (!active) return
      setBackendOnline(ok)
      // Keep demo data as the default; users can switch to the API in Settings.
    })
    return () => {
      active = false
    }
  }, [])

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
      if (mode === 'live') {
        setBackendOnline(true)
        if (result.scenario && result.scenario !== scenario) {
          setScenario(result.scenario)
          setHistory24h(generate24HourHistory(result.scenario))
        }
      }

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
      if (mode === 'live') {
        setBackendOnline(false)
      }
      setError(
        mode === 'live'
          ? `FastAPI backend unavailable at ${baseUrl} (${err.message}). Use demo data or start the backend.`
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
    try {
      await setSimulationScenario(nextScenario, { mode, baseUrl })
      if (mode === 'live') {
        setBackendOnline(true)
        setError('')
      }
    } catch (err) {
      if (mode === 'live') {
        setBackendOnline(false)
      }
      setError(`Failed to update scenario to '${nextScenario}' (${err.message}).`)
      return
    }

    setScenario(nextScenario)
    setSupplyOverrideLiters(null)
    setHistory24h(generate24HourHistory(nextScenario))
    localStorage.removeItem('aquasmart.acknowledged-alerts')
    setAcknowledgedAlertIds([])

    if (mode === 'live') {
      try {
        const result = await getDashboardData({
          mode: 'live',
          baseUrl,
          scenario: nextScenario,
          weatherParams,
          thresholds,
          supplyOverrideLiters: null,
          priorityWeighted,
        })
        setData(result)
      } catch (err) {
        setError(`Scenario updated, but refresh failed (${err.message}).`)
      }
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
