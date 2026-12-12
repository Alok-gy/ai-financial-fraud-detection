export type ModelEndpoint = 'rf-ensemble-v1' | 'hgb-gradient-v1'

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
  impact: number
}

export interface TransactionRecord {
  id: string
  fullHash: string
  timestampUtc: string
  amount: number
  currency: string
  merchant: string
  merchantCategory: string
  rawCategory: string
  riskScore: number
  isAnomaly: boolean
  anomalyScore: number
  topShapReason: string
  topShapDelta: number
  manualOverride?: ActionStatus
  cardLast4: string
  cardLocation: string
  distanceKm: number
  cityPop: number
  cardholderAge: number
  gender: string
  minsSinceLastTx: number
  amtVsAvgRatio: number
  actualFraud: number
  shapBreakdown: ShapContribution[]
}

export interface TimeSeriesPoint {
  time: string
  volume: number
  flagged: number
  isAnomaly?: boolean
  anomalyNote?: string | null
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

export interface ModelComparisonItem {
  id: ModelEndpoint
  name: string
  prAuc: number
  rocAuc: number
  recall: number
  precision: number
  f1: number
  testSize: number
  fraudCount: number
}

export interface RuleSummaryItem {
  id: string
  name: string
  condition: string
  action: ActionStatus
  hits: number
}

export interface EntityClusterNode {
  txHash: string
  cardLast4: string
  merchant: string
  location: string
  amount: number
  riskScore: number
}

export interface EntityClusterData {
  clusterName: string
  rawCategory: string
  totalInCluster: number
  avgRiskScore: number
  nodes: EntityClusterNode[]
}

export interface DashboardApiResponse {
  source: string
  model: ModelEndpoint
  timeRange: TimeRange
  kpis: KpiMetrics
  volumeSeries: TimeSeriesPoint[]
  shapSignals: ShapSignalSummary[]
  prCurves: {
    rf: PrCurvePoint[]
    hgb: PrCurvePoint[]
  }
  modelComparison: ModelComparisonItem[]
  rulesSummary: RuleSummaryItem[]
  entityCluster: EntityClusterData
  transactions: TransactionRecord[]
}
