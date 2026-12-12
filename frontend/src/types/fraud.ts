export type ModelEndpoint = 'fraud-ensemble-v3.2' | 'gnn-ring-detector-v1.4'

export type TimeRange = '15M' | '1H' | '24H' | '7D'

export type SidebarSection =
  | 'live-monitor'
  | 'flagged-queue'
  | 'model-performance'
  | 'rules-thresholds'
  | 'entity-graph'

export type ActionStatus = 'Blocked' | '2FA Challenged' | 'Approved'

export interface ShapContribution {
  feature: string
  value: string
  impact: number // positive increases fraud risk, negative decreases risk
}

export interface TransactionRecord {
  id: string
  fullHash: string
  timestampUtc: string
  amount: number
  currency: string
  merchant: string
  merchantCategory: string
  mcc: string
  riskScore: number
  topShapReason: string
  topShapDelta: number
  manualOverride?: ActionStatus
  cardLast4: string
  binCountry: string
  ipAddress: string
  ipGeo: string
  deviceId: string
  accountAgeDays: number
  velocity1h: number
  shapBreakdown: ShapContribution[]
}

export interface TimeSeriesPoint {
  time: string
  volume: number
  flagged: number
  isAnomaly?: boolean
  anomalyNote?: string
}

export interface ShapSignalSummary {
  feature: string
  meanAbsShap: number
  direction: 'positive' | 'mixed'
  description: string
  sampleTrigger: string
}

export interface KpiMetrics {
  fraudPreventedUsd: number
  fraudPreventedDelta: string
  fraudPreventedSpark: { v: number }[]
  falsePositiveRate: number
  falsePositiveDelta: string
  falsePositiveSpark: { v: number }[]
  prAuc: number
  prAucDelta: string
  prAucSpark: { v: number }[]
  p99LatencyMs: number
  p99LatencyDelta: string
  p99LatencySpark: { v: number }[]
}

export interface PrCurvePoint {
  recall: number
  precision: number
}

export interface ModelSummary {
  testSize: number
  fraudCount: number
  precision: number
  recall: number
  f1: number
  rocAuc: number
  prAuc: number
}

export interface DashboardApiResponse {
  source: string
  timeRange: TimeRange
  kpis: KpiMetrics
  volumeSeries: TimeSeriesPoint[]
  shapSignals: ShapSignalSummary[]
  prCurve: PrCurvePoint[]
  modelSummary: ModelSummary
  transactions: TransactionRecord[]
}
