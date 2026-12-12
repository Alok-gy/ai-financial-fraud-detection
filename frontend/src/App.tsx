import { useEffect, useMemo, useRef, useState } from 'react'
import { KpiRow } from './components/KpiRow'
import {
  EntityGraphView,
  ModelPerformanceView,
  RulesThresholdsView,
} from './components/SecondaryViews'
import { ShapBreakdownCard } from './components/ShapBreakdownCard'
import { Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { TransactionDrawer } from './components/TransactionDrawer'
import { TransactionTable } from './components/TransactionTable'
import { VolumeAnomalyChart } from './components/VolumeAnomalyChart'
import {
  fetchDashboardData,
  fetchNextStreamTx,
  persistTransactionOverride,
} from './data/apiClient'
import {
  createLiveTransaction,
  getKpiMetrics,
  getShapSignalSummary,
  getVolumeSeries,
  INITIAL_TRANSACTIONS,
  resolveTransactionStatus,
} from './data/mockFraudData'
import type {
  ActionStatus,
  DashboardApiResponse,
  ModelEndpoint,
  SidebarSection,
  TimeRange,
  TransactionRecord,
} from './types/fraud'

export function App() {
  const [activeSection, setActiveSection] = useState<SidebarSection>('live-monitor')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [model, setModel] = useState<ModelEndpoint>('fraud-ensemble-v3.2')
  const [threshold, setThreshold] = useState(0.75)
  const [liveStream, setLiveStream] = useState(true)
  const [timeRange, setTimeRange] = useState<TimeRange>('1H')
  const [isLoading, setIsLoading] = useState(true)

  const [apiConnected, setApiConnected] = useState(false)
  const [apiSnapshot, setApiSnapshot] = useState<DashboardApiResponse | null>(null)
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | ActionStatus>('All')
  const [onlyAboveThreshold, setOnlyAboveThreshold] = useState(false)
  const [selectedTxHash, setSelectedTxHash] = useState<string | null>(null)

  const streamSeqRef = useRef(0)

  // Load real Sparkov predictions, metrics, and persisted overrides from FastAPI
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setIsLoading(true)

    fetchDashboardData(threshold, timeRange, controller.signal)
      .then((data) => {
        if (!active) return
        setApiConnected(true)
        setApiSnapshot(data)
        setTransactions((prev) => {
          // Preserve already-streamed unique rows on threshold adjustment while updating overrides
          const byHash = new Map<string, TransactionRecord>()
          for (const tx of data.transactions) {
            byHash.set(tx.fullHash, tx)
          }
          for (const tx of prev) {
            if (!byHash.has(tx.fullHash) && prev !== INITIAL_TRANSACTIONS) {
              byHash.set(tx.fullHash, tx)
            }
          }
          return Array.from(byHash.values()).slice(0, 30)
        })
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setApiConnected(false)
        setApiSnapshot(null)
        setIsLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [threshold, timeRange, model])

  // Live stream polling: uses real FastAPI /api/stream/next when connected, mock fallback otherwise
  useEffect(() => {
    if (!liveStream) return
    const timer = window.setInterval(async () => {
      const seq = streamSeqRef.current++
      if (apiConnected) {
        try {
          const realTx = await fetchNextStreamTx(seq, threshold)
          setTransactions((prev) => {
            const deduped = prev.filter((item) => item.fullHash !== realTx.fullHash)
            return [realTx, ...deduped].slice(0, 30)
          })
          return
        } catch {
          // Fall back cleanly if backend stops mid-session
        }
      }
      const nextTx = createLiveTransaction(seq + 1)
      setTransactions((prev) => [nextTx, ...prev].slice(0, 30))
    }, 3200)
    return () => window.clearInterval(timer)
  }, [liveStream, apiConnected, threshold])

  const { blockedCount, flaggedCount } = useMemo(() => {
    let blocked = 0
    let flagged = 0
    for (const tx of transactions) {
      const status = resolveTransactionStatus(tx, threshold)
      if (status === 'Blocked') blocked += 1
      if (status === 'Blocked' || status === '2FA Challenged') flagged += 1
    }
    return { blockedCount: blocked, flaggedCount: flagged }
  }, [transactions, threshold])

  const kpiMetrics = useMemo(() => {
    if (apiConnected && apiSnapshot && model === 'fraud-ensemble-v3.2') {
      return apiSnapshot.kpis
    }
    return getKpiMetrics(model, timeRange, threshold, blockedCount, transactions.length)
  }, [apiConnected, apiSnapshot, model, timeRange, threshold, blockedCount, transactions.length])

  const volumeSeries = useMemo(() => {
    if (apiConnected && apiSnapshot && model === 'fraud-ensemble-v3.2') {
      return apiSnapshot.volumeSeries
    }
    return getVolumeSeries(model, timeRange, threshold)
  }, [apiConnected, apiSnapshot, model, timeRange, threshold])

  const shapSignals = useMemo(() => {
    if (apiConnected && apiSnapshot && model === 'fraud-ensemble-v3.2') {
      return apiSnapshot.shapSignals
    }
    return getShapSignalSummary(model)
  }, [apiConnected, apiSnapshot, model])

  const selectedTransaction = useMemo(
    () => transactions.find((tx) => tx.fullHash === selectedTxHash) ?? null,
    [transactions, selectedTxHash]
  )

  const handleOverrideStatus = (fullHash: string, status: ActionStatus) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.fullHash === fullHash ? { ...tx, manualOverride: status } : tx))
    )
    if (apiConnected) {
      persistTransactionOverride(fullHash, status).catch(() => {
        // Optimistic UI already updated; ignore transient network error
      })
    }
  }

  const queueTransactions = useMemo(() => {
    if (activeSection !== 'flagged-queue') return transactions
    return transactions.filter((tx) => {
      const status = resolveTransactionStatus(tx, threshold)
      return status === 'Blocked' || status === '2FA Challenged'
    })
  }, [activeSection, transactions, threshold])

  return (
    <div className="flex min-h-screen bg-[#090B0E] text-[#F3F4F6]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        flaggedCount={flaggedCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          model={model}
          onModelChange={setModel}
          threshold={threshold}
          onThresholdChange={setThreshold}
          liveStream={liveStream}
          onToggleLiveStream={() => setLiveStream((v) => !v)}
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          flaggedCount={flaggedCount}
          blockedCount={blockedCount}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-4 px-4 py-4 lg:px-6 lg:py-5">
          {/* Page Context Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#F3F4F6]">
                {activeSection === 'live-monitor' && 'Live Fraud & Risk Monitor'}
                {activeSection === 'flagged-queue' && 'Flagged Triage Queue'}
                {activeSection === 'model-performance' && 'Model Evaluation & Calibration'}
                {activeSection === 'rules-thresholds' && 'Policy Rules & Thresholds'}
                {activeSection === 'entity-graph' && 'Fraud Ring Entity Graph'}
              </h1>
              <p className="text-xs text-[#6B7280]">
                Real-time authorization scoring, anomaly telemetry, and feature attribution
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-[#6B7280]">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 ${
                  apiConnected
                    ? 'border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#F59E0B]'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {apiConnected ? 'Sparkov API Connected' : 'Local Sample Fallback'}
              </span>
              <span>
                Window: <span className="text-[#9CA3AF]">{timeRange}</span> · Endpoint:{' '}
                <span className="text-[#38BDF8]">{model}</span>
              </span>
            </div>
          </div>

          {activeSection === 'live-monitor' && (
            <>
              <KpiRow metrics={kpiMetrics} loading={isLoading} />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <VolumeAnomalyChart
                  data={volumeSeries}
                  timeRange={timeRange}
                  threshold={threshold}
                  loading={isLoading}
                />
                <ShapBreakdownCard signals={shapSignals} model={model} loading={isLoading} />
              </div>

              <TransactionTable
                transactions={transactions}
                threshold={threshold}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                onlyAboveThreshold={onlyAboveThreshold}
                onToggleOnlyAboveThreshold={() => setOnlyAboveThreshold((v) => !v)}
                selectedTxId={selectedTxHash}
                onSelectTransaction={(tx) => setSelectedTxHash(tx.fullHash)}
                loading={isLoading}
              />
            </>
          )}

          {activeSection === 'flagged-queue' && (
            <TransactionTable
              title="Flagged & Step-Up Review Queue"
              transactions={queueTransactions}
              threshold={threshold}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              onlyAboveThreshold={onlyAboveThreshold}
              onToggleOnlyAboveThreshold={() => setOnlyAboveThreshold((v) => !v)}
              selectedTxId={selectedTxHash}
              onSelectTransaction={(tx) => setSelectedTxHash(tx.fullHash)}
              loading={isLoading}
            />
          )}

          {activeSection === 'model-performance' && (
            <ModelPerformanceView
              model={model}
              prCurve={apiSnapshot?.prCurve}
              modelSummary={apiSnapshot?.modelSummary}
            />
          )}

          {activeSection === 'rules-thresholds' && <RulesThresholdsView threshold={threshold} />}

          {activeSection === 'entity-graph' && <EntityGraphView />}
        </main>
      </div>

      <TransactionDrawer
        transaction={selectedTransaction}
        threshold={threshold}
        onClose={() => setSelectedTxHash(null)}
        onOverrideStatus={handleOverrideStatus}
      />
    </div>
  )
}

export default App
