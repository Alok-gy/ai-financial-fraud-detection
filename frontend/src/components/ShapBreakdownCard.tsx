import { useState } from 'react'
import { Info } from 'lucide-react'
import type { ModelEndpoint, ShapSignalSummary } from '../types/fraud'

interface ShapBreakdownCardProps {
  signals: ShapSignalSummary[]
  model: ModelEndpoint
  loading: boolean
}

export function ShapBreakdownCard({ signals, model, loading }: ShapBreakdownCardProps) {
  const [hoveredFeature, setHoveredFeature] = useState<string | null>(null)

  if (loading) {
    return (
      <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5 lg:col-span-1">
        <div className="h-4 w-44 animate-pulse rounded bg-[#1E232D]" />
        <div className="mt-4 space-y-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-9 animate-pulse rounded bg-[#0C0F14]" />
          ))}
        </div>
      </div>
    )
  }

  const maxImpact = Math.max(...signals.map((s) => s.meanAbsShap), 0.01)
  const activeSignal = signals.find((s) => s.feature === hoveredFeature) ?? signals[0]

  return (
    <div className="flex flex-col justify-between rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5 lg:col-span-1">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-medium text-[#F3F4F6]">
              Top Fraud Clues (Feature Impact)
            </h2>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              {model === 'rf-ensemble-v1' ? 'Random Forest (Balanced)' : 'Gradient Boosting (High Recall)'}
            </p>
          </div>
          <span className="rounded border border-[#1E232D] bg-[#0C0F14] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3AF]">
            Importance
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {signals.map((sig) => {
            const pct = Math.round((sig.meanAbsShap / maxImpact) * 100)
            const isHovered = hoveredFeature === sig.feature
            const barColor =
              sig.direction === 'positive' ? 'bg-[#EF4444]' : 'bg-[#F59E0B]'

            return (
              <div
                key={sig.feature}
                onMouseEnter={() => setHoveredFeature(sig.feature)}
                onMouseLeave={() => setHoveredFeature(null)}
                className={`rounded-md p-1.5 -mx-1.5 transition-colors duration-150 ${
                  isHovered ? 'bg-[#161B23]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-mono text-[12px] text-[#F3F4F6]">
                    {sig.feature}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[12px] font-medium tabular-nums ${
                      sig.direction === 'positive' ? 'text-[#EF4444]' : 'text-[#F59E0B]'
                    }`}
                  >
                    +{sig.meanAbsShap.toFixed(2)}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0C0F14]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-150 ease-out ${barColor}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Signal Attribution Context Footer */}
      {activeSignal && (
        <div className="mt-4 rounded-md border border-[#1E232D] bg-[#0C0F14] p-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] font-medium text-[#38BDF8]">
              <Info className="h-3 w-3 shrink-0" />
              <span className="truncate">{activeSignal.feature}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap rounded border border-[#1E232D] bg-[#11141A] px-1.5 py-0.5 font-mono text-[10px] text-[#9CA3AF]">
              {activeSignal.sampleTrigger}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#9CA3AF]">
            {activeSignal.description}
          </p>
        </div>
      )}
    </div>
  )
}
