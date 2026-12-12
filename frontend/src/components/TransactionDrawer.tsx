import {
  CheckCircle2,
  Cpu,
  MapPin,
  ShieldAlert,
  ShieldBan,
  User,
  X,
} from 'lucide-react'
import { resolveTransactionStatus } from '../data/apiClient'
import type { ActionStatus, TransactionRecord } from '../types/fraud'

interface TransactionDrawerProps {
  transaction: TransactionRecord | null
  threshold: number
  onClose: () => void
  onOverrideStatus: (fullHash: string, status: ActionStatus) => void
}

export function TransactionDrawer({
  transaction,
  threshold,
  onClose,
  onOverrideStatus,
}: TransactionDrawerProps) {
  if (!transaction) return null

  const currentStatus = resolveTransactionStatus(transaction, threshold)
  const maxImpact = Math.max(
    ...transaction.shapBreakdown.map((item) => Math.abs(item.impact)),
    0.01
  )

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 transition-opacity duration-150"
        onClick={onClose}
      />

      {/* Slide-Over Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#1E232D] bg-[#11141A]">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#1E232D] p-4 sm:p-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-[#38BDF8]">
                {transaction.id}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                  currentStatus === 'Blocked'
                    ? 'border-[#EF4444]/35 bg-[#EF4444]/12 text-[#EF4444]'
                    : currentStatus === '2FA Challenged'
                    ? 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#F59E0B]'
                    : 'border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]'
                }`}
              >
                {currentStatus}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                  transaction.actualFraud === 1
                    ? 'border-[#EF4444]/30 bg-[#EF4444]/10 text-[#EF4444]'
                    : 'border-[#1E232D] bg-[#0C0F14] text-[#9CA3AF]'
                }`}
              >
                Sparkov Label: {transaction.actualFraud === 1 ? 'Fraud (1)' : 'Normal (0)'}
              </span>
            </div>
            <h3 className="mt-1 truncate text-base font-semibold text-[#F3F4F6]">
              {transaction.merchant}
            </h3>
            <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] break-all">
              {transaction.fullHash}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close transaction inspector"
            className="ml-2 rounded-md border border-[#1E232D] bg-[#0C0F14] p-1.5 text-[#9CA3AF] transition-colors duration-150 hover:border-[#2A3140] hover:text-[#F3F4F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {/* Amount & Risk Score Hero */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-md border border-[#1E232D] bg-[#0C0F14] p-3">
              <div className="text-[11px] font-medium text-[#6B7280]">Transaction Amount</div>
              <div className="mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums text-[#F3F4F6]">
                ${transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#9CA3AF]">
                {transaction.merchantCategory} ({transaction.amtVsAvgRatio.toFixed(2)}x avg)
              </div>
            </div>

            <div className="rounded-md border border-[#1E232D] bg-[#0C0F14] p-3">
              <div className="text-[11px] font-medium text-[#6B7280]">Model Risk Score</div>
              <div
                className={`mt-1 font-mono text-xl font-semibold tracking-tight tabular-nums ${
                  transaction.riskScore >= threshold
                    ? 'text-[#EF4444]'
                    : transaction.riskScore >= Math.max(0.42, threshold - 0.18)
                    ? 'text-[#F59E0B]'
                    : 'text-[#10B981]'
                }`}
              >
                {transaction.riskScore.toFixed(2)}
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                IsoForest: {transaction.isAnomaly ? 'Outlier (-1)' : 'Normal (+1)'}
              </div>
            </div>
          </div>

          {/* Real Sparkov Cardholder & Geospatial Telemetry */}
          <div className="rounded-md border border-[#1E232D] bg-[#0C0F14] p-3.5">
            <div className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              <Cpu className="h-3.5 w-3.5 text-[#38BDF8]" />
              Sparkov Transaction Telemetry
            </div>
            <dl className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs">
              <div>
                <dt className="text-[#6B7280]">UTC Timestamp</dt>
                <dd className="mt-0.5 font-mono text-[11px] tabular-nums text-[#F3F4F6]">
                  {transaction.timestampUtc}
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Card Last 4</dt>
                <dd className="mt-0.5 font-mono text-[11px] tabular-nums text-[#F3F4F6]">
                  •••• {transaction.cardLast4}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-[#6B7280]">
                  <MapPin className="h-3 w-3" /> Cardholder Location
                </dt>
                <dd className="mt-0.5 font-mono text-[11px] text-[#F3F4F6]">
                  {transaction.cardLocation}
                  <div className="text-[#9CA3AF]">
                    Pop {transaction.cityPop.toLocaleString()} · {transaction.distanceKm.toFixed(1)} km
                  </div>
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-[#6B7280]">
                  <User className="h-3 w-3" /> Cardholder &amp; Velocity
                </dt>
                <dd className="mt-0.5 font-mono text-[11px] text-[#F3F4F6]">
                  Age {transaction.cardholderAge} · {transaction.gender}
                  <div className="text-[#9CA3AF]">
                    Last tx: {transaction.minsSinceLastTx.toFixed(0)}m ago
                  </div>
                </dd>
              </div>
            </dl>
          </div>

          {/* Model Feature Attribution */}
          <div className="rounded-md border border-[#1E232D] bg-[#0C0F14] p-3.5">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Model Feature Attribution
              </span>
              <span className="font-mono text-[10px] text-[#6B7280]">Δ risk contribution</span>
            </div>

            <div className="space-y-3">
              {transaction.shapBreakdown.map((item, idx) => {
                const isRisk = item.impact >= 0
                const pct = Math.round((Math.abs(item.impact) / maxImpact) * 100)
                return (
                  <div key={`${item.feature}-${idx}`}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-mono text-[11px] text-[#F3F4F6]">
                        {item.feature}
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[11px] font-semibold tabular-nums ${
                          isRisk ? 'text-[#EF4444]' : 'text-[#10B981]'
                        }`}
                      >
                        {isRisk ? '+' : ''}
                        {item.impact.toFixed(3)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#161B23]">
                        <div
                          className={`h-full rounded-full ${
                            isRisk ? 'bg-[#EF4444]' : 'bg-[#10B981]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[#6B7280]">
                        {item.value}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Quick Decision Override Footer */}
        <div className="border-t border-[#1E232D] bg-[#0C0F14] p-4">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#6B7280]">
            <span>Analyst Decision Override (SQLite)</span>
            {transaction.manualOverride && (
              <span className="font-mono text-[#38BDF8]">
                Saved: {transaction.manualOverride}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onOverrideStatus(transaction.fullHash, 'Approved')}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#10B981]/35 bg-[#10B981]/12 px-2.5 py-2 text-xs font-medium text-[#10B981] transition-colors duration-150 hover:bg-[#10B981]/20"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve
            </button>
            <button
              type="button"
              onClick={() => onOverrideStatus(transaction.fullHash, '2FA Challenged')}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-2.5 py-2 text-xs font-medium text-[#F59E0B] transition-colors duration-150 hover:bg-[#F59E0B]/20"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              2FA
            </button>
            <button
              type="button"
              onClick={() => onOverrideStatus(transaction.fullHash, 'Blocked')}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#EF4444]/35 bg-[#EF4444]/12 px-2.5 py-2 text-xs font-medium text-[#EF4444] transition-colors duration-150 hover:bg-[#EF4444]/20"
            >
              <ShieldBan className="h-3.5 w-3.5" />
              Block
            </button>
          </div>
        </div>
      </aside>
    </div>
  )
}
