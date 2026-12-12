import type {
  ActionStatus,
  DashboardApiResponse,
  ModelEndpoint,
  TimeRange,
  TransactionRecord,
} from '../types/fraud'

export function resolveTransactionStatus(
  tx: TransactionRecord,
  threshold: number
): ActionStatus {
  if (tx.manualOverride) return tx.manualOverride
  if (tx.riskScore >= threshold) return 'Blocked'
  const reviewFloor = Math.max(0.42, Number((threshold - 0.18).toFixed(2)))
  if (tx.riskScore >= reviewFloor) return '2FA Challenged'
  return 'Approved'
}

export async function fetchDashboardData(
  model: ModelEndpoint,
  threshold: number,
  range: TimeRange,
  signal?: AbortSignal
): Promise<DashboardApiResponse> {
  const params = new URLSearchParams({
    model,
    threshold: threshold.toFixed(2),
    range,
    limit: '25',
  })
  const resp = await fetch(`/api/dashboard?${params.toString()}`, { signal })
  if (!resp.ok) {
    throw new Error(`Dashboard API returned ${resp.status}`)
  }
  return (await resp.json()) as DashboardApiResponse
}

export async function fetchNextStreamTx(
  seq: number,
  model: ModelEndpoint,
  threshold: number
): Promise<TransactionRecord> {
  const params = new URLSearchParams({
    seq: String(seq),
    model,
    threshold: threshold.toFixed(2),
  })
  const resp = await fetch(`/api/stream/next?${params.toString()}`)
  if (!resp.ok) {
    throw new Error(`Stream API returned ${resp.status}`)
  }
  const data = (await resp.json()) as { transaction: TransactionRecord }
  return data.transaction
}

export async function persistTransactionOverride(
  txHash: string,
  status: ActionStatus
): Promise<void> {
  const resp = await fetch(`/api/transactions/${encodeURIComponent(txHash)}/override`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
  if (!resp.ok) {
    throw new Error(`Override API returned ${resp.status}`)
  }
}
