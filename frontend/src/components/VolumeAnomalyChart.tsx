import { AlertTriangle } from 'lucide-react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TimeRange, TimeSeriesPoint } from '../types/fraud'

interface VolumeAnomalyChartProps {
  data: TimeSeriesPoint[]
  timeRange: TimeRange
  threshold: number
  loading: boolean
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    name: string
    value: number
    dataKey: string
    payload: TimeSeriesPoint
  }>
  label?: string
}

function ChartTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null
  const point = payload[0].payload

  return (
    <div className="rounded-md border border-[#1E232D] bg-[#161B23] px-3 py-2 text-xs">
      <div className="mb-1.5 flex items-center justify-between gap-4 border-b border-[#1E232D] pb-1">
        <span className="font-mono font-medium text-[#F3F4F6]">{label} UTC</span>
        {point.isAnomaly && (
          <span className="inline-flex items-center gap-1 rounded bg-[#EF4444]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#EF4444]">
            <AlertTriangle className="h-2.5 w-2.5" />
            ANOMALY
          </span>
        )}
      </div>
      <div className="space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#9CA3AF]">
            <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
            Volume
          </span>
          <span className="font-medium text-[#F3F4F6]">
            {point.volume.toLocaleString('en-US')}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#9CA3AF]">
            <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
            Flagged
          </span>
          <span className="font-medium text-[#EF4444]">
            {point.flagged.toLocaleString('en-US')}
          </span>
        </div>
      </div>
      {point.anomalyNote && (
        <div className="mt-1.5 border-t border-[#1E232D] pt-1 text-[11px] text-[#F59E0B]">
          {point.anomalyNote}
        </div>
      )}
    </div>
  )
}

interface AnomalyDotProps {
  cx?: number
  cy?: number
  payload?: TimeSeriesPoint
}

function AnomalyDot({ cx, cy, payload }: AnomalyDotProps) {
  if (cx === undefined || cy === undefined || !payload) return null
  if (!payload.isAnomaly) {
    return <circle cx={cx} cy={cy} r={2.5} fill="#EF4444" stroke="#11141A" strokeWidth={1} />
  }
  return (
    <g>
      <circle cx={cx} cy={cy} r={7} fill="#EF4444" fillOpacity={0.18} />
      <circle cx={cx} cy={cy} r={4} fill="#EF4444" stroke="#090B0E" strokeWidth={1.5} />
    </g>
  )
}

export function VolumeAnomalyChart({
  data,
  timeRange,
  threshold,
  loading,
}: VolumeAnomalyChartProps) {
  if (loading) {
    return (
      <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5 lg:col-span-2">
        <div className="h-4 w-56 animate-pulse rounded bg-[#1E232D]" />
        <div className="mt-4 h-[260px] animate-pulse rounded bg-[#0C0F14]" />
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5 lg:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-[#F3F4F6]">
            Transaction Volume vs. Flagged Fraud Spike
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Dual-axis telemetry ({timeRange} window) at block threshold{' '}
            <span className="font-mono tabular-nums text-[#F59E0B]">
              {threshold.toFixed(2)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#9CA3AF]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
            Tx Volume
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
            Flagged Fraud
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#EF4444]">
            <span className="h-2.5 w-2.5 rounded-full border border-[#EF4444] bg-[#EF4444]/30" />
            Anomaly Spike
          </span>
        </div>
      </div>

      <div className="mt-4 h-[250px] sm:h-[270px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 4, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.18} />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1E232D" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="time"
              minTickGap={28}
              tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={{ stroke: '#1E232D' }}
              tickLine={false}
              dy={6}
            />
            <YAxis
              yAxisId="left"
              width={48}
              tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : String(v)
              }
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              width={40}
              tick={{ fill: '#EF4444', fontSize: 11, fontFamily: 'JetBrains Mono' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: number) =>
                v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v)
              }
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#2A3140', strokeWidth: 1 }} />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="volume"
              name="Volume"
              stroke="#38BDF8"
              strokeWidth={1.75}
              fill="url(#volumeFill)"
              isAnimationActive={false}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="flagged"
              name="Flagged"
              stroke="#EF4444"
              strokeWidth={2}
              dot={<AnomalyDot />}
              activeDot={{ r: 5, fill: '#EF4444', stroke: '#F3F4F6', strokeWidth: 1.5 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
