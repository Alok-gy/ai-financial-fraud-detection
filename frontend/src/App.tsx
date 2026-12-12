import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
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
  resolveTransactionStatus,
} from './data/apiClient'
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

  const [model, setModel] = useState<ModelEndpoint>('rf-ensemble-v1')
  const [threshold, setThreshold] = useState(0.75)
  const [liveStream, setLiveStream] = useState(true)
  const [timeRange, setTimeRange] = useState<TimeRange>('7D')
  const [isLoading, setIsLoading] = useState(true)

  const [apiError, setApiError] = useState<string | null>(null)
  const [apiSnapshot, setApiSnapshot] = useState<DashboardApiResponse | null>(null)
  const [transactions, setTransactions] = useState<TransactionRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | ActionStatus>('All')
  const [onlyAboveThreshold, setOnlyAboveThreshold] = useState(false)
  const [selectedTxHash, setSelectedTxHash] = useState<string | null>(null)

  const streamSeqRef = useRef(0)

  // Fetch real Sparkov predictions, metrics, curves, rules, and cluster data from FastAPI
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setIsLoading(true)

    fetchDashboardData(model, threshold, timeRange, controller.signal)
      .then((data) => {
        if (!active) return
        setApiError(null)
        setApiSnapshot(data)
        setTransactions(data.transactions)
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setApiError(
          err instanceof Error ? err.message : 'Unable to reach FastAPI scoring server'
        )
        setIsLoading(false)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [model, threshold, timeRange])

  // Real live stream polling from /api/stream/next
  useEffect(() => {
    if (!liveStream || apiError) return
    const timer = window.setInterval(async () => {
      const seq = streamSeqRef.current++
      try {
        const realTx = await fetchNextStreamTx(seq, model, threshold)
        setTransactions((prev) => {
          const deduped = prev.filter((item) => item.fullHash !== realTx.fullHash)
          return [realTx, ...deduped].slice(0, 30)
        })
      } catch {
        // Ignore transient network hiccup during stream poll
      }
    }, 3200)
    return () => window.clearInterval(timer)
  }, [liveStream, apiError, model, threshold])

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

  const selectedTransaction = useMemo(
    () => transactions.find((tx) => tx.fullHash === selectedTxHash) ?? null,
    [transactions, selectedTxHash]
  )

  const handleOverrideStatus = (fullHash: string, status: ActionStatus) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.fullHash === fullHash ? { ...tx, manualOverride: status } : tx))
    )
    persistTransactionOverride(fullHash, status).catch(() => {
      // Ignore transient network error
    })
  }

  const queueTransactions = useMemo(() => {
    if (activeSection !== 'flagged-queue') return transactions
    return transactions.filter((tx) => {
      const status = resolveTransactionStatus(tx, threshold)
      return status === 'Blocked' || status === '2FA Challenged'
    })
  }, [activeSection, transactions, threshold])

  const emptyKpis = {
    fraudPreventedUsd: 0,
    fraudPreventedDelta: '0%',
    fraudPreventedSpark: [{ v: 0 }],
    falsePositiveRate: 0,
    falsePositiveDelta: '0%',
    falsePositiveSpark: [{ v: 0 }],
    prAuc: 0,
    prAucDelta: '0',
    prAucSpark: [{ v: 0 }],
    p99LatencyMs: 0,
    p99LatencyDelta: '-',
    p99LatencySpark: [{ v: 0 }],
  }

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
                {activeSection === 'entity-graph' && 'Fraud Category Cluster Graph'}
              </h1>
              <p className="text-xs text-[#6B7280]">
                Real-time Sparkov scoring, IsolationForest anomaly detection, and model feature attribution
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-[#6B7280]">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 ${
                  !apiError && apiSnapshot
                    ? 'border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]'
                    : 'border-[#EF4444]/35 bg-[#EF4444]/10 text-[#EF4444]'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {!apiError && apiSnapshot ? 'Live AI Connected' : 'API Offline'}
              </span>
              <span>
                Window: <span className="text-[#9CA3AF]">{timeRange}</span> · Model:{' '}
                <span className="text-[#38BDF8]">
                  {model === 'rf-ensemble-v1' ? 'Random Forest' : 'Gradient Boosting'}
                </span>
              </span>
            </div>
          </div>

          {apiError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#F3F4F6]">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" />
                <span>
                  Backend scoring API unreachable ({apiError}). Start it with{' '}
                  <code className="rounded bg-[#0C0F14] px-1.5 py-0.5 font-mono text-[#38BDF8]">
                    uvicorn api:app --reload --port 8002
                  </code>
                </span>
              </div>
            </div>
          )}

          {activeSection === 'live-monitor' && (
            <>
              <KpiRow metrics={apiSnapshot?.kpis ?? emptyKpis} loading={isLoading} />

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <VolumeAnomalyChart
                  data={apiSnapshot?.volumeSeries ?? []}
                  timeRange={timeRange}
                  threshold={threshold}
                  loading={isLoading}
                />
                <ShapBreakdownCard
                  signals={apiSnapshot?.shapSignals ?? []}
                  model={model}
                  loading={isLoading}
                />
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
              prCurves={apiSnapshot?.prCurves}
              modelComparison={apiSnapshot?.modelComparison}
            />
          )}

          {activeSection === 'rules-thresholds' && (
            <RulesThresholdsView
              threshold={threshold}
              rulesSummary={apiSnapshot?.rulesSummary ?? []}
            />
          )}

          {activeSection === 'entity-graph' && (
            <EntityGraphView entityCluster={apiSnapshot?.entityCluster} />
          )}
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
