import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type {
  EntityClusterData,
  ModelComparisonItem,
  ModelEndpoint,
  PrCurvePoint,
  RuleSummaryItem,
} from '../types/fraud'

export function ModelPerformanceView({
  model,
  prCurves,
  modelComparison,
}: {
  model: ModelEndpoint
  prCurves?: { rf: PrCurvePoint[]; hgb: PrCurvePoint[] }
  modelComparison?: ModelComparisonItem[]
}) {
  const rfCurve = prCurves?.rf ?? []
  const hgbCurve = prCurves?.hgb ?? []
  const len = Math.max(rfCurve.length, hgbCurve.length)

  const chartData = Array.from({ length: len }, (_, i) => ({
    recall: rfCurve[i]?.recall ?? hgbCurve[i]?.recall ?? 0,
    rf: rfCurve[i]?.precision ?? null,
    hgb: hgbCurve[i]?.precision ?? null,
  }))

  const activeSummary = modelComparison?.find((m) => m.id === model)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-[#F3F4F6]">
                Precision-Recall Tradeoff Curve (fraudTest.csv)
              </h2>
              <p className="mt-0.5 font-mono text-xs text-[#6B7280]">
                Active endpoint: {model}
                {activeSummary
                  ? ` · ${activeSummary.testSize.toLocaleString()} test rows (${activeSummary.fraudCount.toLocaleString()} frauds)`
                  : ''}
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                Random Forest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                Gradient Boosting
              </span>
            </div>
          </div>

          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#1E232D" strokeDasharray="3 3" />
                <XAxis
                  dataKey="recall"
                  minTickGap={24}
                  tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#1E232D' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 1]}
                  tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161B23',
                    border: '1px solid #1E232D',
                    borderRadius: '6px',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="rf"
                  name="RandomForest"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="hgb"
                  name="HistGradientBoosting"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5">
          <h2 className="text-sm font-medium text-[#F3F4F6]">Sparkov Test Benchmarks</h2>
          <div className="mt-4 space-y-3 text-xs">
            {(modelComparison ?? []).map((row) => (
              <div
                key={row.id}
                className={`rounded-md border p-3 ${
                  row.id === model
                    ? 'border-[#38BDF8]/40 bg-[#161B23]'
                    : 'border-[#1E232D] bg-[#0C0F14]'
                }`}
              >
                <div className="font-mono font-medium text-[#F3F4F6]">{row.name}</div>
                <div className="mt-0.5 text-[11px] text-[#6B7280]">{row.id}</div>
                <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono tabular-nums text-[11px]">
                  <div>
                    <div className="text-[#6B7280]">PR-AUC</div>
                    <div className="text-[#10B981]">{row.prAuc.toFixed(3)}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">ROC-AUC</div>
                    <div className="text-[#F3F4F6]">{row.rocAuc.toFixed(3)}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Recall</div>
                    <div className="text-[#F59E0B]">{(row.recall * 100).toFixed(1)}%</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export function RulesThresholdsView({
  threshold,
  rulesSummary,
}: {
  threshold: number
  rulesSummary: RuleSummaryItem[]
}) {
  return (
    <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5">
      <h2 className="text-sm font-medium text-[#F3F4F6]">Active Decision Policy Rules</h2>
      <p className="mt-0.5 text-xs text-[#6B7280]">
        Live hit counts across scored Sparkov transactions at block threshold{' '}
        <span className="font-mono text-[#F59E0B]">{threshold.toFixed(2)}</span>.
      </p>
      <div className="mt-4 space-y-2.5">
        {rulesSummary.map((rule) => (
          <div
            key={rule.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#1E232D] bg-[#0C0F14] p-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-[#38BDF8]">{rule.id}</span>
                <span className="text-xs font-medium text-[#F3F4F6]">{rule.name}</span>
              </div>
              <div className="mt-1 font-mono text-[11px] text-[#9CA3AF]">{rule.condition}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs tabular-nums text-[#6B7280]">
                {rule.hits.toLocaleString()} Sparkov txns
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                  rule.action === 'Blocked'
                    ? 'border-[#EF4444]/35 bg-[#EF4444]/12 text-[#EF4444]'
                    : rule.action === '2FA Challenged'
                    ? 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#F59E0B]'
                    : 'border-[#10B981]/35 bg-[#10B981]/12 text-[#10B981]'
                }`}
              >
                {rule.action}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function EntityGraphView({ entityCluster }: { entityCluster?: EntityClusterData | null }) {
  if (!entityCluster) return null

  const positions = [
    { x: 125, y: 55 },
    { x: 125, y: 185 },
    { x: 515, y: 55 },
    { x: 515, y: 185 },
  ]

  return (
    <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-[#F3F4F6]">
            {entityCluster.clusterName}
          </h2>
          <p className="mt-0.5 font-mono text-xs text-[#6B7280]">
            Real Sparkov high-risk category cluster · {entityCluster.totalInCluster} transactions in stream
          </p>
        </div>
        <span className="rounded-full border border-[#EF4444]/35 bg-[#EF4444]/12 px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-[#EF4444]">
          Avg Risk {entityCluster.avgRiskScore.toFixed(2)}
        </span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-md border border-[#1E232D] bg-[#0C0F14] p-4">
        <svg viewBox="0 0 640 240" className="h-[220px] w-full min-w-[460px]">
          {entityCluster.nodes.slice(0, 4).map((node, i) => {
            const pos = positions[i]
            const stroke =
              node.riskScore >= 0.75
                ? '#EF4444'
                : node.riskScore >= 0.5
                ? '#F59E0B'
                : '#10B981'
            return (
              <g key={node.txHash}>
                <line x1="320" y1="120" x2={pos.x} y2={pos.y} stroke="#2A3140" strokeWidth="1.5" />
                <rect
                  x={pos.x - 86}
                  y={pos.y - 24}
                  width="172"
                  height="48"
                  rx="6"
                  fill="#11141A"
                  stroke={stroke}
                  strokeWidth="1"
                />
                <text
                  x={pos.x}
                  y={pos.y - 4}
                  textAnchor="middle"
                  fill="#F3F4F6"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono"
                >
                  •••• {node.cardLast4} · ${node.amount.toFixed(0)}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 12}
                  textAnchor="middle"
                  fill={stroke}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono"
                >
                  {node.merchant.slice(0, 18)} ({node.riskScore.toFixed(2)})
                </text>
              </g>
            )
          })}

          {/* Central High-Risk Category Hub */}
          <rect
            x="236"
            y="94"
            width="168"
            height="52"
            rx="6"
            fill="#161B23"
            stroke="#38BDF8"
            strokeWidth="1.5"
          />
          <text
            x="320"
            y="116"
            textAnchor="middle"
            fill="#F3F4F6"
            fontSize="11"
            fontFamily="JetBrains Mono"
          >
            {entityCluster.rawCategory}
          </text>
          <text
            x="320"
            y="133"
            textAnchor="middle"
            fill="#38BDF8"
            fontSize="10"
            fontFamily="JetBrains Mono"
          >
            {entityCluster.totalInCluster} Sparkov txns
          </text>
        </svg>
      </div>
    </div>
  )
}
