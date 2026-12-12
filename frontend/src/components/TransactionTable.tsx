import { ChevronRight, Search, SlidersHorizontal } from 'lucide-react'
import { resolveTransactionStatus } from '../data/mockFraudData'
import type { ActionStatus, TransactionRecord } from '../types/fraud'

interface TransactionTableProps {
  transactions: TransactionRecord[]
  threshold: number
  searchQuery: string
  onSearchChange: (value: string) => void
  statusFilter: 'All' | ActionStatus
  onStatusFilterChange: (status: 'All' | ActionStatus) => void
  onlyAboveThreshold: boolean
  onToggleOnlyAboveThreshold: () => void
  selectedTxId: string | null
  onSelectTransaction: (tx: TransactionRecord) => void
  loading: boolean
  title?: string
}

const STATUS_BADGE: Record<ActionStatus, string> = {
  Blocked: 'border-[#EF4444]/35 bg-[#EF4444]/12 text-[#EF4444]',
  '2FA Challenged': 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#F59E0B]',
  Approved: 'border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]',
}

function RiskGaugePill({ score, threshold }: { score: number; threshold: number }) {
  const isBlocked = score >= threshold
  const isReview = !isBlocked && score >= Math.max(0.42, threshold - 0.18)

  const barColor = isBlocked
    ? 'bg-[#EF4444]'
    : isReview
    ? 'bg-[#F59E0B]'
    : 'bg-[#10B981]'

  const textColor = isBlocked
    ? 'text-[#EF4444]'
    : isReview
    ? 'text-[#F59E0B]'
    : 'text-[#10B981]'

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#1E232D] bg-[#0C0F14] px-2.5 py-1">
      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-[#1E232D]">
        <div
          className={`h-full rounded-full transition-[width] duration-150 ${barColor}`}
          style={{ width: `${Math.round(score * 100)}%` }}
        />
      </div>
      <span className={`font-mono text-[11px] font-semibold tabular-nums ${textColor}`}>
        {score.toFixed(2)}
      </span>
    </div>
  )
}

export function TransactionTable({
  transactions,
  threshold,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onlyAboveThreshold,
  onToggleOnlyAboveThreshold,
  selectedTxId,
  onSelectTransaction,
  loading,
  title = 'Live High-Risk Transaction Triage',
}: TransactionTableProps) {
  const filtered = transactions.filter((tx) => {
    const status = resolveTransactionStatus(tx, threshold)
    if (statusFilter !== 'All' && status !== statusFilter) return false
    if (onlyAboveThreshold && tx.riskScore < threshold) return false

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase()
      const matches =
        tx.id.toLowerCase().includes(q) ||
        tx.fullHash.toLowerCase().includes(q) ||
        tx.merchant.toLowerCase().includes(q) ||
        tx.merchantCategory.toLowerCase().includes(q) ||
        tx.topShapReason.toLowerCase().includes(q) ||
        tx.ipAddress.toLowerCase().includes(q) ||
        tx.deviceId.toLowerCase().includes(q)
      if (!matches) return false
    }
    return true
  })

  const filterOptions: Array<'All' | ActionStatus> = [
    'All',
    'Blocked',
    '2FA Challenged',
    'Approved',
  ]

  return (
    <section className="rounded-lg border border-[#1E232D] bg-[#11141A]">
      {/* Table Controls Header */}
      <div className="flex flex-col gap-3 border-b border-[#1E232D] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-[#F3F4F6]">{title}</h2>
            <span className="rounded-full border border-[#1E232D] bg-[#0C0F14] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
              {filtered.length} rows
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Click any row to inspect full SHAP feature attribution and apply analyst overrides.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search hash, merchant, SHAP..."
              aria-label="Search transactions"
              className="h-8 w-full rounded-md border border-[#1E232D] bg-[#0C0F14] pl-8 pr-3 font-mono text-xs text-[#F3F4F6] placeholder-[#6B7280] transition-colors duration-150 focus:border-[#38BDF8] focus:outline-none sm:w-56"
            />
          </div>

          {/* Threshold Quick Filter */}
          <button
            type="button"
            onClick={onToggleOnlyAboveThreshold}
            aria-pressed={onlyAboveThreshold}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[11px] font-medium transition-colors duration-150 ${
              onlyAboveThreshold
                ? 'border-[#EF4444]/40 bg-[#EF4444]/12 text-[#EF4444]'
                : 'border-[#1E232D] bg-[#0C0F14] text-[#9CA3AF] hover:border-[#2A3140] hover:text-[#F3F4F6]'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>≥ {threshold.toFixed(2)}</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#1E232D] bg-[#0C0F14]/50 px-4 py-2">
        {filterOptions.map((opt) => {
          const active = statusFilter === opt
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onStatusFilterChange(opt)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                active
                  ? 'border border-[#2A3140] bg-[#161B23] text-[#F3F4F6]'
                  : 'border border-transparent text-[#6B7280] hover:text-[#9CA3AF]'
              }`}
            >
              {opt}
            </button>
          )
        })}
      </div>

      {/* Responsive Table Container */}
      {loading ? (
        <div className="space-y-2 p-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded bg-[#0C0F14]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="px-4 py-10 text-center text-xs text-[#6B7280]">
          No transactions match the active filters or risk threshold ({threshold.toFixed(2)}).
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#1E232D] bg-[#0C0F14] font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-[#6B7280]">
                <th className="px-4 py-2.5">Txn ID</th>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5 text-right">Amount</th>
                <th className="px-4 py-2.5">Merchant Category</th>
                <th className="px-4 py-2.5">Risk Score</th>
                <th className="px-4 py-2.5">Top SHAP Reason</th>
                <th className="px-4 py-2.5">Action Status</th>
                <th className="w-8 px-2 py-2.5" aria-label="Inspect" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E232D] text-[13px]">
              {filtered.map((tx) => {
                const status = resolveTransactionStatus(tx, threshold)
                const isSelected = selectedTxId === tx.fullHash
                const deltaSign = tx.topShapDelta >= 0 ? '+' : ''
                const deltaColor =
                  tx.topShapDelta >= 0 ? 'text-[#EF4444]' : 'text-[#10B981]'

                return (
                  <tr
                    key={tx.fullHash}
                    onClick={() => onSelectTransaction(tx)}
                    className={`cursor-pointer transition-colors duration-150 ${
                      isSelected ? 'bg-[#161B23]' : 'hover:bg-[#161B23]/70'
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-[#38BDF8]">
                      {tx.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs tabular-nums text-[#9CA3AF]">
                      {tx.timestampUtc}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#F3F4F6]">
                      ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-[#F3F4F6]">{tx.merchantCategory}</div>
                      <div className="text-[11px] text-[#6B7280]">{tx.merchant}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <RiskGaugePill score={tx.riskScore} threshold={threshold} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                      <span className="text-[#F3F4F6]">{tx.topShapReason}</span>{' '}
                      <span className={`tabular-nums ${deltaColor}`}>
                        ({deltaSign}
                        {tx.topShapDelta.toFixed(2)})
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_BADGE[status]}`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {status}
                        {tx.manualOverride && (
                          <span className="font-mono text-[10px] opacity-75">·OVR</span>
                        )}
                      </span>
                    </td>
                    <td className="px-2 py-3 text-[#6B7280]">
                      <ChevronRight className="h-4 w-4" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
