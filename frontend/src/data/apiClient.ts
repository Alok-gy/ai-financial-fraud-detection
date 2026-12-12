import type {
  ActionStatus,
  DashboardApiResponse,
  TimeRange,
  TransactionRecord,
} from '../types/fraud'

export async function fetchDashboardData(
  threshold: number,
  range: TimeRange,
  signal?: AbortSignal
): Promise<DashboardApiResponse> {
  const params = new URLSearchParams({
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
  threshold: number
): Promise<TransactionRecord> {
  const params = new URLSearchParams({
    seq: String(seq),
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
