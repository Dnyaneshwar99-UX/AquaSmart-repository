import { useState } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Database,
  Download,
  Droplets,
  FileSpreadsheet,
  Gauge,
  GitBranch,
  Layers,
  Map as MapIcon,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import { exportToCsv } from '../utils/csvExport'
import { formatLiters, formatNumber, formatScenarioLabel } from '../utils/formatters'

import Localize from '../utils/localize'

export default function OverviewPage({
  data,
  history24h,
  liveBuffer = [],
  scenario,
  onChangeScenario,
  onNavigate,
  language = 'en',
  onChangeLanguage,
}) {
  const [chartMode, setChartMode] = useState('24h') // '24h' | 'live'
  const [exportMsg, setExportMsg] = useState('')

  const copy = {
    en: { language: 'Language', map: '3D Network Map', pipeline: 'Pipeline Structure', forecast: 'AI Forecast', allocation: 'Smart Allocation', reservoirs: 'Reservoirs', datasets: '13 CSV Datasets', restore: 'Restore Normal', leakage: 'Test Leakage Alert', export: 'Export Snapshot', inflow: 'Total Network Inflow', pressure: 'Avg Distribution Pressure', nextDay: 'Next-Day AI Forecast', alerts: 'Active Anomalies & Alerts', flowChart: '24-Hour Diurnal Flow Profile (Demo)', liveChart: 'Live Streaming Network Flow (Demo)', aggregate: 'Aggregate inlet vs. accounted outlet flow across 5 illustrative zones', profile: '24h Profile', live: 'Live Stream', details: 'Details', activeAlerts: 'Active System Alerts', checks: 'Real-time anomaly & tank checks', manage: 'Manage', noAlerts: 'No Active Alerts', expected: 'All 5 illustrative zones are operating within expected thresholds.', simulate: 'Simulate Leakage Scenario', comparison: 'Zone Flow Comparison', zoneFlow: 'Inlet vs. Outlet L/min across illustrative zones', hydraulics: 'Hydraulics â†’', telemetry: 'Illustrative Zone Telemetry Summary', simulated: 'Simulated sensor readings â€” not official Butibori ward measurements', viewMap: 'View 3D Map â†’', zone: 'Zone', inlet: 'Inlet', tank: 'Tank', status: 'Status', actions: 'Actions', attention: 'Attention', normal: 'Normal', monitor: 'Monitor' },
    hi: { language: 'à¤­à¤¾à¤·à¤¾', map: '3D à¤¨à¥‡à¤Ÿà¤µà¤°à¥à¤• à¤®à¤¾à¤¨à¤šà¤¿à¤¤à¥à¤°', pipeline: 'à¤ªà¤¾à¤‡à¤ªà¤²à¤¾à¤‡à¤¨ à¤¸à¤‚à¤°à¤šà¤¨à¤¾', forecast: 'AI à¤ªà¥‚à¤°à¥à¤µà¤¾à¤¨à¥à¤®à¤¾à¤¨', allocation: 'à¤¸à¥à¤®à¤¾à¤°à¥à¤Ÿ à¤†à¤µà¤‚à¤Ÿà¤¨', reservoirs: 'à¤œà¤²à¤¾à¤¶à¤¯', datasets: '13 CSV à¤¡à¥‡à¤Ÿà¤¾ à¤¸à¥‡à¤Ÿ', restore: 'à¤¸à¤¾à¤®à¤¾à¤¨à¥à¤¯ à¤¸à¥à¤¥à¤¿à¤¤à¤¿ à¤¬à¤¹à¤¾à¤² à¤•à¤°à¥‡à¤‚', leakage: 'à¤°à¤¿à¤¸à¤¾à¤µ à¤…à¤²à¤°à¥à¤Ÿ à¤œà¤¾à¤à¤šà¥‡à¤‚', export: 'à¤¸à¥à¤¨à¥ˆà¤ªà¤¶à¥‰à¤Ÿ à¤¨à¤¿à¤°à¥à¤¯à¤¾à¤¤ à¤•à¤°à¥‡à¤‚', inflow: 'à¤•à¥à¤² à¤¨à¥‡à¤Ÿà¤µà¤°à¥à¤• à¤œà¤² à¤ªà¥à¤°à¤µà¤¾à¤¹', pressure: 'à¤”à¤¸à¤¤ à¤µà¤¿à¤¤à¤°à¤£ à¤¦à¤¬à¤¾à¤µ', nextDay: 'à¤…à¤—à¤²à¥‡ à¤¦à¤¿à¤¨ à¤•à¤¾ AI à¤ªà¥‚à¤°à¥à¤µà¤¾à¤¨à¥à¤®à¤¾à¤¨', alerts: 'à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤µà¤¿à¤¸à¤‚à¤—à¤¤à¤¿à¤¯à¤¾à¤ à¤”à¤° à¤…à¤²à¤°à¥à¤Ÿ', flowChart: '24 à¤˜à¤‚à¤Ÿà¥‡ à¤•à¤¾ à¤œà¤² à¤ªà¥à¤°à¤µà¤¾à¤¹ (à¤¡à¥‡à¤®à¥‹)', liveChart: 'à¤²à¤¾à¤‡à¤µ à¤¨à¥‡à¤Ÿà¤µà¤°à¥à¤• à¤œà¤² à¤ªà¥à¤°à¤µà¤¾à¤¹ (à¤¡à¥‡à¤®à¥‹)', aggregate: '5 à¤‰à¤¦à¤¾à¤¹à¤°à¤£ à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¥‹à¤‚ à¤®à¥‡à¤‚ à¤•à¥à¤² à¤‡à¤¨à¤²à¥‡à¤Ÿ à¤”à¤° à¤†à¤‰à¤Ÿà¤²à¥‡à¤Ÿ à¤ªà¥à¤°à¤µà¤¾à¤¹', profile: '24 à¤˜à¤‚à¤Ÿà¥‡ à¤•à¤¾ à¤µà¤¿à¤µà¤°à¤£', live: 'à¤²à¤¾à¤‡à¤µ à¤ªà¥à¤°à¤µà¤¾à¤¹', details: 'à¤µà¤¿à¤µà¤°à¤£', activeAlerts: 'à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤¸à¤¿à¤¸à¥à¤Ÿà¤® à¤…à¤²à¤°à¥à¤Ÿ', checks: 'à¤°à¥€à¤¯à¤²-à¤Ÿà¤¾à¤‡à¤® à¤µà¤¿à¤¸à¤‚à¤—à¤¤à¤¿ à¤”à¤° à¤Ÿà¥ˆà¤‚à¤• à¤œà¤¾à¤à¤š', manage: 'à¤ªà¥à¤°à¤¬à¤‚à¤§à¤¿à¤¤ à¤•à¤°à¥‡à¤‚', noAlerts: 'à¤•à¥‹à¤ˆ à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤…à¤²à¤°à¥à¤Ÿ à¤¨à¤¹à¥€à¤‚', expected: 'à¤¸à¤­à¥€ 5 à¤‰à¤¦à¤¾à¤¹à¤°à¤£ à¤•à¥à¤·à¥‡à¤¤à¥à¤° à¤¨à¤¿à¤°à¥à¤§à¤¾à¤°à¤¿à¤¤ à¤¸à¥€à¤®à¤¾ à¤®à¥‡à¤‚ à¤•à¤¾à¤® à¤•à¤° à¤°à¤¹à¥‡ à¤¹à¥ˆà¤‚à¥¤', simulate: 'à¤°à¤¿à¤¸à¤¾à¤µ à¤¸à¥à¤¥à¤¿à¤¤à¤¿ à¤•à¤¾ à¤…à¤¨à¥à¤•à¤°à¤£ à¤•à¤°à¥‡à¤‚', comparison: 'à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¤µà¤¾à¤° à¤œà¤² à¤ªà¥à¤°à¤µà¤¾à¤¹ à¤¤à¥à¤²à¤¨à¤¾', zoneFlow: 'à¤‰à¤¦à¤¾à¤¹à¤°à¤£ à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¥‹à¤‚ à¤®à¥‡à¤‚ à¤‡à¤¨à¤²à¥‡à¤Ÿ à¤”à¤° à¤†à¤‰à¤Ÿà¤²à¥‡à¤Ÿ à¤ªà¥à¤°à¤µà¤¾à¤¹', hydraulics: 'à¤¹à¤¾à¤‡à¤¡à¥à¤°à¥‹à¤²à¤¿à¤•à¥à¤¸ â†’', telemetry: 'à¤•à¥à¤·à¥‡à¤¤à¥à¤° à¤Ÿà¥‡à¤²à¥€à¤®à¥‡à¤Ÿà¥à¤°à¥€ à¤¸à¤¾à¤°à¤¾à¤‚à¤¶ (à¤‰à¤¦à¤¾à¤¹à¤°à¤£)', simulated: 'à¤¸à¤¿à¤®à¥à¤¯à¥à¤²à¥‡à¤Ÿà¥‡à¤¡ à¤¸à¥‡à¤‚à¤¸à¤° à¤°à¥€à¤¡à¤¿à¤‚à¤— â€” à¤†à¤§à¤¿à¤•à¤¾à¤°à¤¿à¤• à¤†à¤à¤•à¤¡à¤¼à¥‡ à¤¨à¤¹à¥€à¤‚', viewMap: '3D à¤®à¤¾à¤¨à¤šà¤¿à¤¤à¥à¤° à¤¦à¥‡à¤–à¥‡à¤‚ â†’', zone: 'à¤•à¥à¤·à¥‡à¤¤à¥à¤°', inlet: 'à¤‡à¤¨à¤²à¥‡à¤Ÿ', tank: 'à¤Ÿà¥ˆà¤‚à¤•', status: 'à¤¸à¥à¤¥à¤¿à¤¤à¤¿', actions: 'à¤•à¤¾à¤°à¥à¤°à¤µà¤¾à¤ˆ', attention: 'à¤§à¥à¤¯à¤¾à¤¨ à¤¦à¥‡à¤‚', normal: 'à¤¸à¤¾à¤®à¤¾à¤¨à¥à¤¯', monitor: 'à¤¨à¤¿à¤—à¤°à¤¾à¤¨à¥€' },
    mr: { language: 'à¤­à¤¾à¤·à¤¾', map: '3D à¤¨à¥‡à¤Ÿà¤µà¤°à¥à¤• à¤¨à¤•à¤¾à¤¶à¤¾', pipeline: 'à¤ªà¤¾à¤‡à¤ªà¤²à¤¾à¤‡à¤¨ à¤°à¤šà¤¨à¤¾', forecast: 'AI à¤…à¤‚à¤¦à¤¾à¤œ', allocation: 'à¤¸à¥à¤®à¤¾à¤°à¥à¤Ÿ à¤µà¤¾à¤Ÿà¤ª', reservoirs: 'à¤œà¤²à¤¾à¤¶à¤¯', datasets: '13 CSV à¤¡à¥‡à¤Ÿà¤¾ à¤¸à¤‚à¤š', restore: 'à¤¸à¤¾à¤®à¤¾à¤¨à¥à¤¯ à¤¸à¥à¤¥à¤¿à¤¤à¥€ à¤ªà¥à¤¨à¥à¤¹à¤¾ à¤•à¤°à¤¾', leakage: 'à¤—à¤³à¤¤à¥€ à¤¸à¥‚à¤šà¤¨à¤¾ à¤¤à¤ªà¤¾à¤¸à¤¾', export: 'à¤¸à¥à¤¨à¥…à¤ªà¤¶à¥‰à¤Ÿ à¤¨à¤¿à¤°à¥à¤¯à¤¾à¤¤ à¤•à¤°à¤¾', inflow: 'à¤à¤•à¥‚à¤£ à¤¨à¥‡à¤Ÿà¤µà¤°à¥à¤• à¤œà¤²à¤ªà¥à¤°à¤µà¤¾à¤¹', pressure: 'à¤¸à¤°à¤¾à¤¸à¤°à¥€ à¤µà¤¿à¤¤à¤°à¤£ à¤¦à¤¾à¤¬', nextDay: 'à¤ªà¥à¤¢à¥€à¤² à¤¦à¤¿à¤µà¤¸à¤¾à¤šà¤¾ AI à¤…à¤‚à¤¦à¤¾à¤œ', alerts: 'à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤µà¤¿à¤¸à¤‚à¤—à¤¤à¥€ à¤†à¤£à¤¿ à¤¸à¥‚à¤šà¤¨à¤¾', flowChart: '24 à¤¤à¤¾à¤¸à¤¾à¤‚à¤šà¤¾ à¤œà¤²à¤ªà¥à¤°à¤µà¤¾à¤¹ (à¤¡à¥‡à¤®à¥‹)', liveChart: 'à¤¥à¥‡à¤Ÿ à¤¨à¥‡à¤Ÿà¤µà¤°à¥à¤• à¤œà¤²à¤ªà¥à¤°à¤µà¤¾à¤¹ (à¤¡à¥‡à¤®à¥‹)', aggregate: '5 à¤‰à¤¦à¤¾à¤¹à¤°à¤£ à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¤¾à¤‚à¤¤à¥€à¤² à¤à¤•à¥‚à¤£ à¤‡à¤¨à¤²à¥‡à¤Ÿ à¤†à¤£à¤¿ à¤†à¤‰à¤Ÿà¤²à¥‡à¤Ÿ à¤ªà¥à¤°à¤µà¤¾à¤¹', profile: '24 à¤¤à¤¾à¤¸à¤¾à¤‚à¤šà¤¾ à¤†à¤²à¥‡à¤–', live: 'à¤¥à¥‡à¤Ÿ à¤ªà¥à¤°à¤µà¤¾à¤¹', details: 'à¤¤à¤ªà¤¶à¥€à¤²', activeAlerts: 'à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤¸à¤¿à¤¸à¥à¤Ÿà¤® à¤¸à¥‚à¤šà¤¨à¤¾', checks: 'à¤°à¥€à¤…à¤²-à¤Ÿà¤¾à¤‡à¤® à¤µà¤¿à¤¸à¤‚à¤—à¤¤à¥€ à¤†à¤£à¤¿ à¤Ÿà¤à¤• à¤¤à¤ªà¤¾à¤¸à¤£à¥€', manage: 'à¤µà¥à¤¯à¤µà¤¸à¥à¤¥à¤¾à¤ªà¤¨', noAlerts: 'à¤¸à¤•à¥à¤°à¤¿à¤¯ à¤¸à¥‚à¤šà¤¨à¤¾ à¤¨à¤¾à¤¹à¥€à¤¤', expected: 'à¤¸à¤°à¥à¤µ 5 à¤‰à¤¦à¤¾à¤¹à¤°à¤£ à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¥‡ à¤…à¤ªà¥‡à¤•à¥à¤·à¤¿à¤¤ à¤®à¤°à¥à¤¯à¤¾à¤¦à¥‡à¤¤ à¤•à¤¾à¤°à¥à¤¯à¤°à¤¤ à¤†à¤¹à¥‡à¤¤.', simulate: 'à¤—à¤³à¤¤à¥€ à¤ªà¤°à¤¿à¤¸à¥à¤¥à¤¿à¤¤à¥€à¤šà¥‡ à¤…à¤¨à¥à¤•à¤°à¤£ à¤•à¤°à¤¾', comparison: 'à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¤¨à¤¿à¤¹à¤¾à¤¯ à¤œà¤²à¤ªà¥à¤°à¤µà¤¾à¤¹ à¤¤à¥à¤²à¤¨à¤¾', zoneFlow: 'à¤‰à¤¦à¤¾à¤¹à¤°à¤£ à¤•à¥à¤·à¥‡à¤¤à¥à¤°à¤¾à¤‚à¤¤à¥€à¤² à¤‡à¤¨à¤²à¥‡à¤Ÿ à¤†à¤£à¤¿ à¤†à¤‰à¤Ÿà¤²à¥‡à¤Ÿ à¤ªà¥à¤°à¤µà¤¾à¤¹', hydraulics: 'à¤¹à¤¾à¤¯à¤¡à¥à¤°à¥‰à¤²à¤¿à¤•à¥à¤¸ â†’', telemetry: 'à¤•à¥à¤·à¥‡à¤¤à¥à¤° à¤Ÿà¥‡à¤²à¥€à¤®à¥‡à¤Ÿà¥à¤°à¥€ à¤¸à¤¾à¤°à¤¾à¤‚à¤¶ (à¤‰à¤¦à¤¾à¤¹à¤°à¤£)', simulated: 'à¤¸à¤¿à¤®à¥à¤¯à¥à¤²à¥‡à¤Ÿà¥‡à¤¡ à¤¸à¥‡à¤¨à¥à¤¸à¤° à¤µà¤¾à¤šà¤¨ â€” à¤…à¤§à¤¿à¤•à¥ƒà¤¤ à¤†à¤•à¤¡à¥‡à¤µà¤¾à¤°à¥€ à¤¨à¤¾à¤¹à¥€', viewMap: '3D à¤¨à¤•à¤¾à¤¶à¤¾ à¤ªà¤¹à¤¾ â†’', zone: 'à¤•à¥à¤·à¥‡à¤¤à¥à¤°', inlet: 'à¤‡à¤¨à¤²à¥‡à¤Ÿ', tank: 'à¤Ÿà¤¾à¤•à¥€', status: 'à¤¸à¥à¤¥à¤¿à¤¤à¥€', actions: 'à¤•à¥ƒà¤¤à¥€', attention: 'à¤²à¤•à¥à¤· à¤¦à¥à¤¯à¤¾', normal: 'à¤¸à¤¾à¤®à¤¾à¤¨à¥à¤¯', monitor: 'à¤¨à¤¿à¤°à¥€à¤•à¥à¤·à¤£' },
  }[language]

  const zones = data?.zones || []
  const telemetry = data?.telemetry || []
  const alerts = data?.alerts || []
  const forecast = data?.forecast || []
  const allocation = data?.allocation || { allocations: [] }

  const totalInlet = telemetry.reduce((sum, t) => sum + t.inlet_flow_lpm, 0)
  const totalOutlet = telemetry.reduce((sum, t) => sum + t.outlet_flow_lpm, 0)
  const unaccountedPct =
    totalInlet > 0 ? Math.max(0, ((totalInlet - totalOutlet) / totalInlet) * 100) : 0
  const avgPressure = telemetry.length
    ? telemetry.reduce((sum, t) => sum + t.pressure_bar, 0) / telemetry.length
    : 0
  const avgTank = telemetry.length
    ? telemetry.reduce((sum, t) => sum + t.tank_level_pct, 0) / telemetry.length
    : 0
  const totalForecastDemand = forecast.reduce((sum, f) => sum + f.predicted_demand_liters, 0)
  const totalShortage = (allocation.allocations || []).reduce(
    (sum, a) => sum + a.shortage_liters,
    0
  )

  const totalStoredLiters = zones.reduce((sum, z) => {
    const t = telemetry.find((item) => item.zone_id === z.zone_id)
    const pct = t?.tank_level_pct ?? 0
    return sum + (pct / 100) * (z.tank_capacity_liters || 300000)
  }, 0)

  const zoneComparisonData = telemetry.map((t) => {
    const fc = forecast.find((f) => f.zone_id === t.zone_id)
    return {
      zone: t.zone_id,
      name: t.zone_name,
      inlet_lpm: t.inlet_flow_lpm,
      outlet_lpm: t.outlet_flow_lpm,
      forecast_kl: fc ? Math.round(fc.predicted_demand_liters / 1000) : 0,
    }
  })

  const mainChartData =
    chartMode === 'live' && liveBuffer.length > 1 ? liveBuffer : history24h

  const handleQuickExport = () => {
    const rows = telemetry.map((t) => {
      const fc = forecast.find((f) => f.zone_id === t.zone_id)
      const alloc = (allocation.allocations || []).find((a) => a.zone_id === t.zone_id)
      return {
        zone_id: t.zone_id,
        zone_name: t.zone_name,
        inlet_flow_lpm: t.inlet_flow_lpm,
        outlet_flow_lpm: t.outlet_flow_lpm,
        pressure_bar: t.pressure_bar,
        tank_level_pct: t.tank_level_pct,
        predicted_demand_liters: fc?.predicted_demand_liters ?? 0,
        recommended_allocation_liters: alloc?.recommended_allocation_liters ?? 0,
        shortage_liters: alloc?.shortage_liters ?? 0,
        scenario,
      }
    })
    const filename = `aquasmart_overview_${scenario}_${new Date().toISOString().slice(0, 10)}.csv`
    exportToCsv(filename, rows)
    setExportMsg(`Exported ${rows.length} zones to ${filename}`)
    setTimeout(() => setExportMsg(''), 4000)
  }

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* Command Center Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('network')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <MapIcon className="h-3.5 w-3.5 text-cyan-300" /> {copy.map}
          </button>
          <button
            onClick={() => onNavigate('pipeline')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {copy.pipeline}
          </button>
          <button
            onClick={() => onNavigate('forecast')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <BrainCircuit className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {copy.forecast}
          </button>
          <button
            onClick={() => onNavigate('allocation')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <GitBranch className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {copy.allocation}
          </button>
          <button
            onClick={() => onNavigate('reservoirs')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Database className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {copy.reservoirs}
          </button>
          <button
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> {copy.datasets}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
            {copy.language}
            <select aria-label={copy.language} value={language} onChange={(event) => onChangeLanguage(event.target.value)} className="bg-transparent text-slate-900 outline-none dark:text-white">
              <option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिन्दी</option>
            </select>
          </label>
          <button
            onClick={() => onChangeScenario(scenario === 'leakage' ? 'normal' : 'leakage')}
            className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
              scenario === 'leakage'
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300'
            }`}
          >
            {scenario === 'leakage' ? copy.restore : copy.leakage}
          </button>
          <button
            onClick={handleQuickExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Download className="h-3.5 w-3.5" /> {copy.export}
          </button>
        </div>
      </div>

      {exportMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {exportMsg}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title={copy.inflow}
          value={formatNumber(totalInlet, 1)}
          unit="L/min"
          subtitle={`Outlet: ${formatNumber(totalOutlet, 1)} L/m Â· Loss ${unaccountedPct.toFixed(1)}%`}
          trend={formatScenarioLabel(scenario)}
          icon={Droplets}
          accent="blue"
        />
        <KpiCard
          title={copy.pressure}
          value={avgPressure.toFixed(2)}
          unit="bar"
          subtitle={`Stored: ${formatLiters(totalStoredLiters)} (${avgTank.toFixed(1)}%)`}
          trend={avgPressure < 1.8 ? 'Low pressure' : 'Nominal'}
          icon={Gauge}
          accent={avgPressure < 1.8 ? 'amber' : 'cyan'}
        />
        <KpiCard
          title={copy.nextDay}
          value={formatLiters(totalForecastDemand)}
          subtitle={
            totalShortage > 0
              ? `Est. shortage: ${formatLiters(totalShortage)}`
              : 'Supply meets predicted demand'
          }
          trend="5 demo zones"
          icon={TrendingUp}
          accent={totalShortage > 0 ? 'amber' : 'emerald'}
        />
        <KpiCard
          title={copy.alerts}
          value={alerts.length}
          unit={alerts.length === 1 ? 'alert' : 'alerts'}
          subtitle={
            alerts.length > 0
              ? 'Requires operator review'
              : 'All monitored zones nominal'
          }
          trend="Heuristic + Tank"
          icon={AlertTriangle}
          accent={alerts.length > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {chartMode === 'live'
                  ? copy.liveChart
                  : copy.flowChart}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {copy.aggregate}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  onClick={() => setChartMode('24h')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    chartMode === '24h'
                      ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {copy.profile}
                </button>
                <button
                  onClick={() => setChartMode('live')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                    chartMode === 'live'
                      ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {copy.live}
                </button>
              </div>
              <button
                onClick={() => onNavigate('monitoring')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                {copy.details} <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={mainChartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="inletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="outletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="inlet_lpm"
                  name="Inlet Flow (L/min)"
                  stroke="#2563eb"
                  strokeWidth={2.2}
                  fill="url(#inletGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="outlet_lpm"
                  name="Outlet Flow (L/min)"
                  stroke="#06b6d4"
                  strokeWidth={2.2}
                  fill="url(#outletGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Alerts Preview */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {copy.activeAlerts}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {copy.checks}
              </p>
            </div>
            <button
              onClick={() => onNavigate('alerts')}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-400"
            >
              {copy.manage} <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <Activity className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  {copy.noAlerts}
                </p>
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  {copy.expected}
                </p>
                <button
                  onClick={() => onChangeScenario('leakage')}
                  className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {copy.simulate}
                </button>
              </div>
            ) : (
              alerts.map((a, idx) => (
                <div
                  key={a.id || idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {a.zone_id} Â· {a.zone_name}
                    </span>
                    <StatusBadge variant={a.severity}>{a.severity.toUpperCase()}</StatusBadge>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{a.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Zone Snapshot & Bar Comparison */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {copy.comparison}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {copy.zoneFlow}
              </p>
            </div>
            <button
              onClick={() => onNavigate('pipeline')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              {copy.hydraulics}
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneComparisonData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="zone" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="inlet_lpm" name="Inlet (L/min)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outlet_lpm" name="Outlet (L/min)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5 Zone Cards Table with Action Buttons */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {copy.telemetry}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {copy.simulated}
              </p>
            </div>
            <button
              onClick={() => onNavigate('network')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              {copy.viewMap}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">{copy.zone}</th>
                  <th className="pb-2.5 font-semibold">{copy.inlet}</th>
                  <th className="pb-2.5 font-semibold">Pressure</th>
                  <th className="pb-2.5 font-semibold">{copy.tank}</th>
                  <th className="pb-2.5 font-semibold">{copy.status}</th>
                  <th className="pb-2.5 text-right font-semibold">{copy.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {telemetry.map((t) => {
                  const hasAlert = alerts.some((a) => a.zone_id === t.zone_id)
                  return (
                    <tr key={t.zone_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 font-medium text-slate-900 dark:text-white">
                        <span className="mr-1.5 font-bold text-blue-600 dark:text-blue-400">
                          {t.zone_id}
                        </span>
                        {t.zone_name}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.inlet_flow_lpm} L/m
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.pressure_bar} bar
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.tank_level_pct}%
                      </td>
                      <td className="py-3">
                        <StatusBadge variant={hasAlert ? 'high' : 'low'}>
                          {hasAlert ? copy.attention : copy.normal}
                        </StatusBadge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => onNavigate('monitoring')}
                            className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-600 hover:text-white dark:bg-slate-800 dark:text-slate-300"
                          >
                            {copy.monitor}
                          </button>
                          <button
                            onClick={() => onNavigate('reservoirs')}
                            className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-blue-600 hover:text-white dark:bg-slate-800 dark:text-slate-300"
                          >
                            Tank
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
    </Localize>
  )
}
