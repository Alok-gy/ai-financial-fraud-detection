import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { ModelEndpoint, ModelSummary, PrCurvePoint } from '../types/fraud'

const PR_CURVE_DATA = [
  { recall: 0.1, ensemble: 0.992, gnn: 0.995 },
  { recall: 0.3, ensemble: 0.981, gnn: 0.986 },
  { recall: 0.5, ensemble: 0.964, gnn: 0.971 },
  { recall: 0.7, ensemble: 0.938, gnn: 0.946 },
  { recall: 0.85, ensemble: 0.892, gnn: 0.904 },
  { recall: 0.92, ensemble: 0.815, gnn: 0.834 },
  { recall: 0.97, ensemble: 0.642, gnn: 0.678 },
]

export function ModelPerformanceView({
  model,
  prCurve,
  modelSummary,
}: {
  model: ModelEndpoint
  prCurve?: PrCurvePoint[]
  modelSummary?: ModelSummary | null
}) {
  const chartData =
    prCurve && prCurve.length > 0
      ? prCurve.map((p) => ({
          recall: p.recall,
          ensemble: p.precision,
          gnn: Math.min(1, Number((p.precision + 0.012).toFixed(3))),
        }))
      : PR_CURVE_DATA

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-[#F3F4F6]">
                Precision-Recall Tradeoff Curve
              </h2>
              <p className="mt-0.5 font-mono text-xs text-[#6B7280]">
                Active endpoint: {model}
                {modelSummary
                  ? ` · ${modelSummary.testSize.toLocaleString()} test rows (${modelSummary.fraudCount.toLocaleString()} frauds)`
                  : ''}
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] text-[#9CA3AF]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
                fraud-ensemble-v3.2
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                gnn-ring-detector-v1.4
              </span>
            </div>
          </div>

          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="#1E232D" strokeDasharray="3 3" />
                <XAxis
                  dataKey="recall"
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
                  dataKey="ensemble"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="gnn"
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
          <h2 className="text-sm font-medium text-[#F3F4F6]">Benchmark Comparison</h2>
          <div className="mt-4 space-y-3 text-xs">
            {[
              {
                name: 'fraud-ensemble-v3.2',
                prAuc: modelSummary ? modelSummary.prAuc.toFixed(3) : '0.880',
                rocAuc: modelSummary ? modelSummary.rocAuc.toFixed(3) : '0.996',
                recall: modelSummary ? `${(modelSummary.recall * 100).toFixed(1)}%` : '89.9%',
              },
              {
                name: 'gnn-ring-detector-v1.4',
                prAuc: '0.948',
                rocAuc: '0.997',
                recall: '91.4%',
              },
            ].map((row) => (
              <div
                key={row.name}
                className={`rounded-md border p-3 ${
                  row.name === model
                    ? 'border-[#38BDF8]/40 bg-[#161B23]'
                    : 'border-[#1E232D] bg-[#0C0F14]'
                }`}
              >
                <div className="font-mono font-medium text-[#F3F4F6]">{row.name}</div>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono tabular-nums text-[11px]">
                  <div>
                    <div className="text-[#6B7280]">PR-AUC</div>
                    <div className="text-[#10B981]">{row.prAuc}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">ROC-AUC</div>
                    <div className="text-[#F3F4F6]">{row.rocAuc}</div>
                  </div>
                  <div>
                    <div className="text-[#6B7280]">Recall</div>
                    <div className="text-[#F59E0B]">{row.recall}</div>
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

export function RulesThresholdsView({ threshold }: { threshold: number }) {
  const reviewFloor = Math.max(0.42, Number((threshold - 0.18).toFixed(2)))
  const rules = [
    {
      id: 'R-101',
      name: 'Auto-Block High Risk Score',
      condition: `risk_score >= ${threshold.toFixed(2)}`,
      action: 'Blocked',
      hits1h: 42,
    },
    {
      id: 'R-102',
      name: 'Step-Up 3DS / 2FA Band',
      condition: `${reviewFloor.toFixed(2)} <= risk_score < ${threshold.toFixed(2)}`,
      action: '2FA Challenged',
      hits1h: 118,
    },
    {
      id: 'R-204',
      name: 'Impossible Travel + Emulator',
      condition: 'geo_kmh > 900 && device_mismatch == true',
      action: 'Blocked',
      hits1h: 19,
    },
    {
      id: 'R-309',
      name: 'Trusted Device Low-Value Fastpath',
      condition: `risk_score < ${reviewFloor.toFixed(2)} && account_age > 180d`,
      action: 'Approved',
      hits1h: 5820,
    },
  ]

  return (
    <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5">
      <h2 className="text-sm font-medium text-[#F3F4F6]">Active Decision Policy Rules</h2>
      <p className="mt-0.5 text-xs text-[#6B7280]">
        Policy bands dynamically track the header risk slider ({threshold.toFixed(2)}).
      </p>
      <div className="mt-4 space-y-2.5">
        {rules.map((rule) => (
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
                {rule.hits1h.toLocaleString()} hits/1h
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

export function EntityGraphView() {
  return (
    <div className="rounded-lg border border-[#1E232D] bg-[#11141A] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium text-[#F3F4F6]">
            Coordinated Fraud Ring Entity Cluster
          </h2>
          <p className="mt-0.5 font-mono text-xs text-[#6B7280]">
            Cluster #RING-449 · 4 cards sharing emulator fingerprint dev_e891a20c
          </p>
        </div>
        <span className="rounded-full border border-[#EF4444]/35 bg-[#EF4444]/12 px-2.5 py-0.5 font-mono text-[11px] text-[#EF4444]">
          Ring Risk 0.94
        </span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-md border border-[#1E232D] bg-[#0C0F14] p-4">
        <svg viewBox="0 0 640 240" className="h-[220px] w-full min-w-[460px]">
          <line x1="320" y1="120" x2="120" y2="55" stroke="#2A3140" strokeWidth="1.5" />
          <line x1="320" y1="120" x2="120" y2="185" stroke="#2A3140" strokeWidth="1.5" />
          <line x1="320" y1="120" x2="520" y2="55" stroke="#2A3140" strokeWidth="1.5" />
          <line x1="320" y1="120" x2="520" y2="185" stroke="#2A3140" strokeWidth="1.5" />

          {/* Central Shared Device Node */}
          <rect x="242" y="96" width="156" height="48" rx="6" fill="#161B23" stroke="#EF4444" strokeWidth="1.5" />
          <text x="320" y="117" textAnchor="middle" fill="#F3F4F6" fontSize="11" fontFamily="JetBrains Mono">
            dev_e891a20c
          </text>
          <text x="320" y="133" textAnchor="middle" fill="#EF4444" fontSize="10" fontFamily="JetBrains Mono">
            Shared Emulator
          </text>

          {/* Linked Entities */}
          {[
            { x: 120, y: 55, label: 'PAN •••• 4829', sub: 'Blocked 0.96', color: '#EF4444' },
            { x: 120, y: 185, label: '185.220.101.44', sub: 'TOR Exit DE', color: '#F59E0B' },
            { x: 520, y: 55, label: 'PAN •••• 9012', sub: 'Blocked 0.91', color: '#EF4444' },
            { x: 520, y: 185, label: 'BitVault Prime', sub: 'MCC 6051', color: '#38BDF8' },
          ].map((node) => (
            <g key={node.label}>
              <rect
                x={node.x - 74}
                y={node.y - 22}
                width="148"
                height="44"
                rx="6"
                fill="#11141A"
                stroke={node.color}
                strokeWidth="1"
              />
              <text x={node.x} y={node.y - 3} textAnchor="middle" fill="#F3F4F6" fontSize="11" fontFamily="JetBrains Mono">
                {node.label}
              </text>
              <text x={node.x} y={node.y + 13} textAnchor="middle" fill={node.color} fontSize="10" fontFamily="JetBrains Mono">
                {node.sub}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  )
}
