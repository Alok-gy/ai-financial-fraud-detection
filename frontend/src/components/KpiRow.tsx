import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { Area, AreaChart, ResponsiveContainer } from 'recharts'
import type { KpiMetrics } from '../types/fraud'

interface KpiRowProps {
  metrics: KpiMetrics
  loading: boolean
}

interface KpiCardSpec {
  id: string
  label: string
  value: string
  delta: string
  positiveIsGood: boolean
  isPositiveDelta: boolean
  stroke: string
  sparkData: { v: number }[]
}

export function KpiRow({ metrics, loading }: KpiRowProps) {
  if (loading) {
    return (
      <section
        aria-label="Key Performance Indicators"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-[118px] animate-pulse rounded-lg border border-[#1E232D] bg-[#11141A] p-4"
          >
            <div className="h-3 w-28 rounded bg-[#1E232D]" />
            <div className="mt-4 flex items-end justify-between">
              <div className="h-7 w-24 rounded bg-[#1E232D]" />
              <div className="h-9 w-20 rounded bg-[#1E232D]" />
            </div>
          </div>
        ))}
      </section>
    )
  }

  const cards: KpiCardSpec[] = [
    {
      id: 'fraud-prevented',
      label: 'Fraud Prevented ($)',
      value: `$${metrics.fraudPreventedUsd.toLocaleString('en-US')}`,
      delta: metrics.fraudPreventedDelta,
      positiveIsGood: true,
      isPositiveDelta: true,
      stroke: '#10B981',
      sparkData: metrics.fraudPreventedSpark,
    },
    {
      id: 'fpr',
      label: 'False Positive Rate (%)',
      value: `${metrics.falsePositiveRate.toFixed(2)}%`,
      delta: metrics.falsePositiveDelta,
      positiveIsGood: false,
      isPositiveDelta: metrics.falsePositiveDelta.startsWith('+'),
      stroke: metrics.falsePositiveRate <= 0.45 ? '#10B981' : '#F59E0B',
      sparkData: metrics.falsePositiveSpark,
    },
    {
      id: 'pr-auc',
      label: 'Precision-Recall AUC',
      value: metrics.prAuc.toFixed(3),
      delta: metrics.prAucDelta,
      positiveIsGood: true,
      isPositiveDelta: true,
      stroke: '#38BDF8',
      sparkData: metrics.prAucSpark,
    },
    {
      id: 'p99-latency',
      label: 'P99 Scoring Latency (ms)',
      value: `${metrics.p99LatencyMs} ms`,
      delta: metrics.p99LatencyDelta,
      positiveIsGood: false,
      isPositiveDelta: metrics.p99LatencyDelta.startsWith('+'),
      stroke: metrics.p99LatencyMs <= 25 ? '#10B981' : '#F59E0B',
      sparkData: metrics.p99LatencySpark,
    },
  ]

  return (
    <section
      aria-label="Key Performance Indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const isGood = card.positiveIsGood ? card.isPositiveDelta : !card.isPositiveDelta
        const deltaColor = isGood ? 'text-[#10B981]' : 'text-[#F59E0B]'

        return (
          <div
            key={card.id}
            className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 transition-colors duration-150 hover:border-[#2A3140]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9CA3AF]">{card.label}</span>
              <span
                className={`inline-flex items-center gap-0.5 font-mono text-[11px] font-medium tabular-nums ${deltaColor}`}
              >
                {card.isPositiveDelta ? (
                  <ArrowUpRight className="h-3 w-3" />
                ) : (
                  <ArrowDownRight className="h-3 w-3" />
                )}
                {card.delta}
              </span>
            </div>

            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="font-mono text-2xl font-semibold tracking-[-0.025em] tabular-nums text-[#F3F4F6]">
                {card.value}
              </div>

              <div className="h-10 w-24 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={card.sparkData}
                    margin={{ top: 2, right: 2, left: 2, bottom: 2 }}
                  >
                    <defs>
                      <linearGradient id={`spark-${card.id}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={card.stroke} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={card.stroke} stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <Area
                      type="monotone"
                      dataKey="v"
                      stroke={card.stroke}
                      strokeWidth={1.5}
                      fill={`url(#spark-${card.id})`}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )
      })}
    </section>
  )
}
