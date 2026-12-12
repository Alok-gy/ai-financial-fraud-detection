import type {
  ActionStatus,
  KpiMetrics,
  ModelEndpoint,
  ShapSignalSummary,
  TimeRange,
  TimeSeriesPoint,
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

export const INITIAL_TRANSACTIONS: TransactionRecord[] = [
  {
    id: 'tx_9f4a...c821',
    fullHash: 'tx_9f4a8d2e1b074c559a32f1e08b7d4c821',
    timestampUtc: '2026-12-12 17:42:19 UTC',
    amount: 4820.0,
    currency: 'USD',
    merchant: 'BitVault Prime OTC',
    merchantCategory: 'Crypto Exchange',
    mcc: '6051',
    riskScore: 0.96,
    topShapReason: 'Velocity_1h_Spike',
    topShapDelta: 0.39,
    cardLast4: '4829',
    binCountry: 'US',
    ipAddress: '185.220.101.44',
    ipGeo: 'Frankfurt, DE (TOR Exit)',
    deviceId: 'dev_e891a20c',
    accountAgeDays: 4,
    velocity1h: 14,
    shapBreakdown: [
      { feature: 'Velocity_1h_Spike', value: '14 txns / 60m', impact: 0.39 },
      { feature: 'Geo_Impossible_Travel', value: '6,190 km / 18m', impact: 0.28 },
      { feature: 'Device_Fingerprint_Mismatch', value: 'Unseen emulator', impact: 0.19 },
      { feature: 'BIN_Country_Delta', value: 'US BIN -> DE IP', impact: 0.12 },
      { feature: 'Card_Present_Flag', value: 'CNP (3DS Bypass)', impact: -0.02 },
    ],
  },
  {
    id: 'tx_3c18...a904',
    fullHash: 'tx_3c187b940f214a668d21c7e4109ba904',
    timestampUtc: '2026-12-12 17:41:52 UTC',
    amount: 2195.5,
    currency: 'USD',
    merchant: 'Apex Global Wire',
    merchantCategory: 'Cross-Border Remittance',
    mcc: '4829',
    riskScore: 0.91,
    topShapReason: 'Device_Fingerprint_Mismatch',
    topShapDelta: 0.34,
    cardLast4: '9012',
    binCountry: 'GB',
    ipAddress: '91.132.147.88',
    ipGeo: 'Bucharest, RO',
    deviceId: 'dev_44f0c11b',
    accountAgeDays: 19,
    velocity1h: 6,
    shapBreakdown: [
      { feature: 'Device_Fingerprint_Mismatch', value: 'Canvas hash drift', impact: 0.34 },
      { feature: 'BIN_Country_Delta', value: 'GB BIN -> RO IP', impact: 0.25 },
      { feature: 'Amount_ZScore_30d', value: '+4.8σ vs mean', impact: 0.21 },
      { feature: 'Velocity_1h_Spike', value: '6 txns / 60m', impact: 0.14 },
      { feature: 'Email_Domain_Reputation', value: 'Aged corporate', impact: -0.03 },
    ],
  },
  {
    id: 'tx_7b22...f119',
    fullHash: 'tx_7b2201e49a8d44f281a2c90437abf119',
    timestampUtc: '2026-12-12 17:41:08 UTC',
    amount: 1480.0,
    currency: 'USD',
    merchant: 'Maison Verve Luxury',
    merchantCategory: 'High-Value Retail',
    mcc: '5944',
    riskScore: 0.84,
    topShapReason: 'Geo_Impossible_Travel',
    topShapDelta: 0.31,
    cardLast4: '1174',
    binCountry: 'US',
    ipAddress: '103.41.199.12',
    ipGeo: 'Singapore, SG',
    deviceId: 'dev_7a02f991',
    accountAgeDays: 142,
    velocity1h: 4,
    shapBreakdown: [
      { feature: 'Geo_Impossible_Travel', value: '15,340 km / 42m', impact: 0.31 },
      { feature: 'High_Risk_MCC_Ratio', value: 'MCC 5944 spike', impact: 0.24 },
      { feature: 'BIN_Country_Delta', value: 'US BIN -> SG IP', impact: 0.19 },
      { feature: 'Account_Tenure_Days', value: '142 days', impact: -0.07 },
      { feature: 'AVS_Postal_Match', value: 'Exact ZIP match', impact: -0.05 },
    ],
  },
  {
    id: 'tx_5d81...e402',
    fullHash: 'tx_5d8190bc3a114998b7c12a089412e402',
    timestampUtc: '2026-12-12 17:40:34 UTC',
    amount: 760.25,
    currency: 'USD',
    merchant: 'CloudScale Compute',
    merchantCategory: 'Cloud Infrastructure',
    mcc: '7372',
    riskScore: 0.77,
    topShapReason: 'BIN_Country_Delta',
    topShapDelta: 0.27,
    cardLast4: '6631',
    binCountry: 'CA',
    ipAddress: '172.98.33.190',
    ipGeo: 'Lagos, NG',
    deviceId: 'dev_991bc420',
    accountAgeDays: 11,
    velocity1h: 5,
    shapBreakdown: [
      { feature: 'BIN_Country_Delta', value: 'CA BIN -> NG IP', impact: 0.27 },
      { feature: 'Velocity_1h_Spike', value: '5 txns / 60m', impact: 0.22 },
      { feature: 'New_Account_Age_Delta', value: '11 days old', impact: 0.18 },
      { feature: 'Proxy_ASN_Risk', value: 'Datacenter ASN', impact: 0.14 },
      { feature: '3DS_Challenge_Success', value: 'Prior pass', impact: -0.04 },
    ],
  },
  {
    id: 'tx_8e04...b317',
    fullHash: 'tx_8e0449d211fe4c019801c6f7a122b317',
    timestampUtc: '2026-12-12 17:39:41 UTC',
    amount: 342.9,
    currency: 'USD',
    merchant: 'Nordic Air Express',
    merchantCategory: 'Travel & Airlines',
    mcc: '4511',
    riskScore: 0.68,
    topShapReason: 'Amount_ZScore_30d',
    topShapDelta: 0.23,
    cardLast4: '3308',
    binCountry: 'SE',
    ipAddress: '83.250.14.91',
    ipGeo: 'Stockholm, SE',
    deviceId: 'dev_1c73a88e',
    accountAgeDays: 410,
    velocity1h: 2,
    shapBreakdown: [
      { feature: 'Amount_ZScore_30d', value: '+3.1σ vs mean', impact: 0.23 },
      { feature: 'Night_Hour_Anomaly', value: '02:39 local', impact: 0.17 },
      { feature: 'Device_Fingerprint_Mismatch', value: 'OS minor update', impact: 0.11 },
      { feature: 'Geo_Consistency', value: 'Home city match', impact: -0.14 },
      { feature: 'Account_Tenure_Days', value: '410 days', impact: -0.09 },
    ],
  },
  {
    id: 'tx_1a92...d775',
    fullHash: 'tx_1a9255ea870b4776a9d2e01092cdd775',
    timestampUtc: '2026-12-12 17:38:59 UTC',
    amount: 920.0,
    currency: 'USD',
    merchant: 'QuickCard Digital',
    merchantCategory: 'Digital Gift Cards',
    mcc: '5947',
    riskScore: 0.89,
    topShapReason: 'High_Risk_MCC_Ratio',
    topShapDelta: 0.32,
    cardLast4: '7740',
    binCountry: 'US',
    ipAddress: '45.142.212.19',
    ipGeo: 'Chisinau, MD',
    deviceId: 'dev_5d910e22',
    accountAgeDays: 7,
    velocity1h: 9,
    shapBreakdown: [
      { feature: 'High_Risk_MCC_Ratio', value: '100% gift cards', impact: 0.32 },
      { feature: 'Velocity_1h_Spike', value: '9 txns / 60m', impact: 0.28 },
      { feature: 'BIN_Country_Delta', value: 'US BIN -> MD IP', impact: 0.22 },
      { feature: 'New_Account_Age_Delta', value: '7 days old', impact: 0.11 },
      { feature: 'CVV_Match', value: 'Matched', impact: -0.04 },
    ],
  },
  {
    id: 'tx_6f30...901c',
    fullHash: 'tx_6f3088c1a24b4f128812d019a21e901c',
    timestampUtc: '2026-12-12 17:38:12 UTC',
    amount: 189.4,
    currency: 'USD',
    merchant: 'Whole Harvest Market',
    merchantCategory: 'Grocery & Retail',
    mcc: '5411',
    riskScore: 0.12,
    topShapReason: 'Device_History_Trusted',
    topShapDelta: -0.24,
    cardLast4: '5519',
    binCountry: 'US',
    ipAddress: '73.162.88.204',
    ipGeo: 'Seattle, US',
    deviceId: 'dev_trusted_881a',
    accountAgeDays: 892,
    velocity1h: 1,
    shapBreakdown: [
      { feature: 'Device_History_Trusted', value: '892d consistent', impact: -0.24 },
      { feature: 'Geo_Consistency', value: '1.4 km from home', impact: -0.18 },
      { feature: 'Account_Tenure_Days', value: '892 days', impact: -0.11 },
      { feature: 'Amount_ZScore_30d', value: '+0.4σ vs mean', impact: 0.05 },
    ],
  },
  {
    id: 'tx_2c44...7e10',
    fullHash: 'tx_2c4412b7c93e40129c0198e772a17e10',
    timestampUtc: '2026-12-12 17:37:44 UTC',
    amount: 3310.0,
    currency: 'USD',
    merchant: 'Vanguard Electronics HK',
    merchantCategory: 'Consumer Electronics',
    mcc: '5732',
    riskScore: 0.72,
    topShapReason: 'Amount_ZScore_30d',
    topShapDelta: 0.25,
    cardLast4: '2189',
    binCountry: 'DE',
    ipAddress: '212.95.14.201',
    ipGeo: 'Munich, DE',
    deviceId: 'dev_0e22b41f',
    accountAgeDays: 215,
    velocity1h: 3,
    shapBreakdown: [
      { feature: 'Amount_ZScore_30d', value: '+4.1σ vs mean', impact: 0.25 },
      { feature: 'Shipping_Billing_Mismatch', value: 'DE -> HK forwarder', impact: 0.23 },
      { feature: 'Velocity_1h_Spike', value: '3 txns / 60m', impact: 0.14 },
      { feature: 'Device_History_Trusted', value: 'Known browser', impact: -0.12 },
    ],
  },
  {
    id: 'tx_4a19...8d03',
    fullHash: 'tx_4a1983f1a4d045e3b112f8a001928d03',
    timestampUtc: '2026-12-12 17:36:55 UTC',
    amount: 64.5,
    currency: 'USD',
    merchant: 'Metro Transit Pass',
    merchantCategory: 'Transit & Mobility',
    mcc: '4111',
    riskScore: 0.07,
    topShapReason: 'Recurring_Pattern_Match',
    topShapDelta: -0.29,
    cardLast4: '8820',
    binCountry: 'GB',
    ipAddress: '81.144.21.9',
    ipGeo: 'London, GB',
    deviceId: 'dev_trusted_102b',
    accountAgeDays: 640,
    velocity1h: 1,
    shapBreakdown: [
      { feature: 'Recurring_Pattern_Match', value: 'Weekly cadence', impact: -0.29 },
      { feature: 'Device_History_Trusted', value: 'Apple Pay token', impact: -0.19 },
      { feature: 'Amount_ZScore_30d', value: '-0.2σ vs mean', impact: -0.06 },
    ],
  },
  {
    id: 'tx_0e77...5a61',
    fullHash: 'tx_0e774a0123cd4819ab810023ef115a61',
    timestampUtc: '2026-12-12 17:36:10 UTC',
    amount: 1640.0,
    currency: 'USD',
    merchant: 'SwiftPay P2P Transfer',
    merchantCategory: 'P2P Money Transfer',
    mcc: '6538',
    riskScore: 0.61,
    topShapReason: 'Velocity_1h_Spike',
    topShapDelta: 0.21,
    cardLast4: '4490',
    binCountry: 'US',
    ipAddress: '98.114.72.18',
    ipGeo: 'Austin, US',
    deviceId: 'dev_c4918d02',
    accountAgeDays: 65,
    velocity1h: 4,
    shapBreakdown: [
      { feature: 'Velocity_1h_Spike', value: '4 txns / 60m', impact: 0.21 },
      { feature: 'High_Risk_MCC_Ratio', value: 'P2P cash-out', impact: 0.18 },
      { feature: 'Device_Fingerprint_Mismatch', value: 'New WebGL hash', impact: 0.14 },
      { feature: 'Geo_Consistency', value: 'Same metro IP', impact: -0.11 },
    ],
  },
]

export function getKpiMetrics(
  model: ModelEndpoint,
  range: TimeRange,
  threshold: number,
  blockedCount: number,
  totalCount: number
): KpiMetrics {
  const modelBoost = model === 'fraud-ensemble-v3.2' ? 0 : 0.004
  const rangeScale =
    range === '15M' ? 0.12 : range === '1H' ? 0.35 : range === '24H' ? 1 : 6.4
  const threshFactor = 1 + (0.75 - threshold) * 0.45

  const prevented = Math.round((284500 * rangeScale * threshFactor) + blockedCount * 1450)
  const fprBase = model === 'fraud-ensemble-v3.2' ? 0.42 : 0.36
  const fpr = Math.max(0.11, Number((fprBase + (0.75 - threshold) * 0.68).toFixed(2)))
  const prAuc = Number(
    Math.min(0.992, 0.944 + modelBoost - Math.abs(threshold - 0.72) * 0.025).toFixed(3)
  )
  const latency =
    model === 'fraud-ensemble-v3.2'
      ? Math.round(18 + (totalCount % 4))
      : Math.round(29 + (totalCount % 5))

  return {
    fraudPreventedUsd: prevented,
    fraudPreventedDelta: model === 'fraud-ensemble-v3.2' ? '+14.2%' : '+16.8%',
    fraudPreventedSpark: [
      { v: 18 },
      { v: 24 },
      { v: 21 },
      { v: 32 },
      { v: 29 },
      { v: 41 },
      { v: 38 },
      { v: 49 },
    ],
    falsePositiveRate: fpr,
    falsePositiveDelta: fpr <= 0.45 ? '-0.08%' : '+0.14%',
    falsePositiveSpark: [
      { v: 0.62 },
      { v: 0.58 },
      { v: 0.54 },
      { v: 0.49 },
      { v: 0.51 },
      { v: 0.46 },
      { v: 0.44 },
      { v: fpr },
    ],
    prAuc,
    prAucDelta: '+0.018',
    prAucSpark: [
      { v: 0.918 },
      { v: 0.922 },
      { v: 0.926 },
      { v: 0.931 },
      { v: 0.935 },
      { v: 0.939 },
      { v: 0.942 },
      { v: prAuc },
    ],
    p99LatencyMs: latency,
    p99LatencyDelta: model === 'fraud-ensemble-v3.2' ? '-3ms' : '+8ms',
    p99LatencySpark: [
      { v: latency + 4 },
      { v: latency + 2 },
      { v: latency + 5 },
      { v: latency + 1 },
      { v: latency + 3 },
      { v: latency },
      { v: latency - 1 },
      { v: latency },
    ],
  }
}

export function getVolumeSeries(
  model: ModelEndpoint,
  range: TimeRange,
  threshold: number
): TimeSeriesPoint[] {
  const sensitivity = 1 + (0.75 - threshold) * 0.85
  const modelMult = model === 'gnn-ring-detector-v1.4' ? 1.08 : 1.0

  const labelsByRange: Record<TimeRange, string[]> = {
    '15M': ['17:28', '17:30', '17:32', '17:34', '17:36', '17:38', '17:40', '17:42'],
    '1H': ['16:45', '16:53', '17:01', '17:09', '17:17', '17:25', '17:33', '17:42'],
    '24H': ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
    '7D': ['Dec 06', 'Dec 07', 'Dec 08', 'Dec 09', 'Dec 10', 'Dec 11', 'Dec 12', 'Now'],
  }

  const baseVolumes =
    range === '15M'
      ? [1120, 1180, 1290, 1240, 1610, 1480, 1890, 1740]
      : range === '1H'
      ? [3800, 4120, 4450, 4390, 5680, 5120, 6420, 5980]
      : range === '24H'
      ? [14200, 11800, 16400, 28900, 34200, 41800, 38400, 35900]
      : [182000, 194000, 205000, 241000, 219000, 268000, 254000, 279000]

  const baseFlagged =
    range === '15M'
      ? [11, 14, 18, 15, 49, 24, 67, 38]
      : range === '1H'
      ? [34, 41, 46, 39, 142, 68, 194, 108]
      : range === '24H'
      ? [118, 94, 142, 230, 512, 390, 748, 410]
      : [1420, 1580, 1690, 3890, 2140, 4420, 2850, 3190]

  const anomalyIndices = new Set([4, 6])

  return labelsByRange[range].map((time, idx) => ({
    time,
    volume: baseVolumes[idx],
    flagged: Math.max(1, Math.round(baseFlagged[idx] * sensitivity * modelMult)),
    isAnomaly: anomalyIndices.has(idx),
    anomalyNote:
      idx === 4
        ? 'Coordinated BIN velocity burst'
        : idx === 6
        ? 'TOR exit + emulator ring spike'
        : undefined,
  }))
}

export function getShapSignalSummary(model: ModelEndpoint): ShapSignalSummary[] {
  if (model === 'gnn-ring-detector-v1.4') {
    return [
      {
        feature: 'Shared_Device_Cluster_Degree',
        meanAbsShap: 0.41,
        direction: 'positive',
        description: 'Cards linked to the same device fingerprint graph within 24h',
        sampleTrigger: '>= 4 distinct PANs / device',
      },
      {
        feature: 'Device_Fingerprint_Mismatch',
        meanAbsShap: 0.35,
        direction: 'positive',
        description: 'Canvas/WebGL entropy drift from historical cardholder session',
        sampleTrigger: 'Headless / spoofed UA',
      },
      {
        feature: 'Velocity_1h_Spike',
        meanAbsShap: 0.29,
        direction: 'positive',
        description: 'Short-window authorization rate above account baseline',
        sampleTrigger: '>= 5 txns / 60m',
      },
      {
        feature: 'Geo_Impossible_Travel',
        meanAbsShap: 0.24,
        direction: 'positive',
        description: 'Physical distance between consecutive IP geolocations vs. elapsed time',
        sampleTrigger: '> 900 km/h implied speed',
      },
      {
        feature: 'BIN_Country_Delta',
        meanAbsShap: 0.19,
        direction: 'positive',
        description: 'Issuer BIN jurisdiction mismatch with egress IP country',
        sampleTrigger: 'Cross-border CNP',
      },
      {
        feature: 'Mule_Account_Centrality',
        meanAbsShap: 0.15,
        direction: 'mixed',
        description: '2-hop PageRank proximity to confirmed chargeback entities',
        sampleTrigger: '2-hop risk > 0.70',
      },
    ]
  }

  return [
    {
      feature: 'Velocity_1h_Spike',
      meanAbsShap: 0.38,
      direction: 'positive',
      description: 'Burst in authorization attempts relative to 30-day cardholder baseline',
      sampleTrigger: '>= 5 txns / 60m',
    },
    {
      feature: 'Device_Fingerprint_Mismatch',
      meanAbsShap: 0.32,
      direction: 'positive',
      description: 'New device signature combined with headless or emulator flags',
      sampleTrigger: 'Unseen device hash',
    },
    {
      feature: 'Geo_Impossible_Travel',
      meanAbsShap: 0.27,
      direction: 'positive',
      description: 'Implied travel velocity between consecutive authorizations > 900 km/h',
      sampleTrigger: 'Cross-continent jump',
    },
    {
      feature: 'BIN_Country_Delta',
      meanAbsShap: 0.22,
      direction: 'positive',
      description: 'Card issuer BIN country differs from billing & IP geolocation',
      sampleTrigger: 'BIN != IP ASN geo',
    },
    {
      feature: 'Amount_ZScore_30d',
      meanAbsShap: 0.18,
      direction: 'positive',
      description: 'Standard deviations above cardholder rolling 30-day ticket size',
      sampleTrigger: '> +3.0σ spend spike',
    },
    {
      feature: 'High_Risk_MCC_Ratio',
      meanAbsShap: 0.14,
      direction: 'mixed',
      description: 'Concentration in crypto OTC, digital gift cards, or wire MCCs',
      sampleTrigger: 'MCC 6051 / 5947 / 4829',
    },
  ]
}

const STREAM_TEMPLATES = [
  {
    merchant: 'Kraken Direct Settlement',
    merchantCategory: 'Crypto Exchange',
    mcc: '6051',
    amount: 3940.0,
    riskScore: 0.93,
    topShapReason: 'Velocity_1h_Spike',
    topShapDelta: 0.37,
    binCountry: 'US',
    ipGeo: 'Warsaw, PL (Proxy)',
  },
  {
    merchant: 'LuxeWatch Geneva',
    merchantCategory: 'High-Value Retail',
    mcc: '5944',
    amount: 2640.0,
    riskScore: 0.79,
    topShapReason: 'Geo_Impossible_Travel',
    topShapDelta: 0.28,
    binCountry: 'GB',
    ipGeo: 'Dubai, AE',
  },
  {
    merchant: 'FreshDirect Groceries',
    merchantCategory: 'Grocery & Retail',
    mcc: '5411',
    amount: 118.4,
    riskScore: 0.14,
    topShapReason: 'Device_History_Trusted',
    topShapDelta: -0.22,
    binCountry: 'US',
    ipGeo: 'Brooklyn, US',
  },
  {
    merchant: 'GlobalRemit Express',
    merchantCategory: 'Cross-Border Remittance',
    mcc: '4829',
    amount: 1850.0,
    riskScore: 0.87,
    topShapReason: 'Device_Fingerprint_Mismatch',
    topShapDelta: 0.33,
    binCountry: 'CA',
    ipGeo: 'Tallinn, EE',
  },
  {
    merchant: 'CloudGPU Cluster',
    merchantCategory: 'Cloud Infrastructure',
    mcc: '7372',
    amount: 640.0,
    riskScore: 0.64,
    topShapReason: 'BIN_Country_Delta',
    topShapDelta: 0.21,
    binCountry: 'DE',
    ipGeo: 'Singapore, SG',
  },
]

export function createLiveTransaction(seq: number): TransactionRecord {
  const tpl = STREAM_TEMPLATES[seq % STREAM_TEMPLATES.length]
  const hex = ((seq * 2654435761) >>> 0).toString(16).padStart(8, '0')
  const now = new Date()
  const hh = String(now.getUTCHours()).padStart(2, '0')
  const mm = String(now.getUTCMinutes()).padStart(2, '0')
  const ss = String(now.getUTCSeconds()).padStart(2, '0')
  const dateStr = now.toISOString().slice(0, 10)

  const jitter = ((seq % 5) - 2) * 0.02
  const riskScore = Math.max(0.05, Math.min(0.98, Number((tpl.riskScore + jitter).toFixed(2))))

  return {
    id: `tx_${hex.slice(0, 4)}...${hex.slice(4, 8)}`,
    fullHash: `tx_${hex}91a2c44f881b${hex}`,
    timestampUtc: `${dateStr} ${hh}:${mm}:${ss} UTC`,
    amount: Number((tpl.amount * (1 + ((seq % 3) - 1) * 0.08)).toFixed(2)),
    currency: 'USD',
    merchant: tpl.merchant,
    merchantCategory: tpl.merchantCategory,
    mcc: tpl.mcc,
    riskScore,
    topShapReason: tpl.topShapReason,
    topShapDelta: tpl.topShapDelta,
    cardLast4: String(1000 + ((seq * 317) % 8999)),
    binCountry: tpl.binCountry,
    ipAddress: `185.${100 + (seq % 120)}.${20 + (seq % 200)}.${11 + (seq % 220)}`,
    ipGeo: tpl.ipGeo,
    deviceId: `dev_${hex.slice(0, 6)}`,
    accountAgeDays: riskScore > 0.7 ? 6 + (seq % 15) : 340 + (seq % 500),
    velocity1h: riskScore > 0.7 ? 5 + (seq % 9) : 1,
    shapBreakdown: [
      {
        feature: tpl.topShapReason,
        value: riskScore > 0.7 ? 'Anomalous trigger' : 'Verified baseline',
        impact: tpl.topShapDelta,
      },
      {
        feature:
          tpl.topShapReason === 'BIN_Country_Delta'
            ? 'Device_Fingerprint_Mismatch'
            : 'BIN_Country_Delta',
        value:
          tpl.topShapReason === 'BIN_Country_Delta'
            ? 'New WebGL hash'
            : `${tpl.binCountry} -> ${tpl.ipGeo.split(',')[0]}`,
        impact: riskScore > 0.6 ? 0.21 : -0.09,
      },
      {
        feature: 'Amount_ZScore_30d',
        value: riskScore > 0.6 ? '+3.4σ vs mean' : '+0.3σ vs mean',
        impact: riskScore > 0.6 ? 0.16 : -0.04,
      },
    ],
  }
}
