import { ChevronDown, Menu, Radio, ShieldAlert } from 'lucide-react'
import type { ModelEndpoint, TimeRange } from '../types/fraud'

interface TopBarProps {
  model: ModelEndpoint
  onModelChange: (model: ModelEndpoint) => void
  threshold: number
  onThresholdChange: (value: number) => void
  liveStream: boolean
  onToggleLiveStream: () => void
  timeRange: TimeRange
  onTimeRangeChange: (range: TimeRange) => void
  flaggedCount: number
  blockedCount: number
  onOpenMobileMenu: () => void
}

const TIME_RANGES: TimeRange[] = ['15M', '1H', '24H', '7D']

export function TopBar({
  model,
  onModelChange,
  threshold,
  onThresholdChange,
  liveStream,
  onToggleLiveStream,
  timeRange,
  onTimeRangeChange,
  flaggedCount,
  blockedCount,
  onOpenMobileMenu,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1E232D] bg-[#090B0E]/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:px-6">
        {/* Left: Mobile Trigger + Title + Model Selector */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#1E232D] bg-[#11141A] text-[#9CA3AF] transition-colors duration-150 hover:border-[#2A3140] hover:text-[#F3F4F6] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Model Endpoint Selector */}
          <div className="relative">
            <label htmlFor="model-endpoint-select" className="sr-only">
              Model Endpoint
            </label>
            <select
              id="model-endpoint-select"
              value={model}
              onChange={(e) => onModelChange(e.target.value as ModelEndpoint)}
              className="h-8 appearance-none rounded-md border border-[#1E232D] bg-[#11141A] pl-2.5 pr-7 font-mono text-xs font-medium text-[#F3F4F6] transition-colors duration-150 hover:border-[#2A3140] focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="rf-ensemble-v1">rf-ensemble-v1 (RandomForest)</option>
              <option value="hgb-gradient-v1">hgb-gradient-v1 (HistGBDT)</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
          </div>

          {/* Dynamic Flagged Badge */}
          <div
            className="inline-flex h-8 items-center gap-2 rounded-md border border-[#1E232D] bg-[#11141A] px-2.5 text-xs"
            title="Live count updated by risk threshold slider"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#EF4444]" />
            <span className="text-[#9CA3AF] hidden sm:inline">Flagged:</span>
            <span className="font-mono font-semibold tabular-nums text-[#F3F4F6]">
              {flaggedCount}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#EF4444]">
              ({blockedCount} blk)
            </span>
          </div>
        </div>

        {/* Right: Threshold Slider + Live Stream + Time Range */}
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
          {/* Risk Threshold Slider (0.50 - 0.95) */}
          <div className="flex items-center gap-2.5 rounded-md border border-[#1E232D] bg-[#11141A] px-2.5 py-1.5 min-w-[185px] flex-1 sm:flex-initial">
            <span className="text-[11px] font-medium text-[#9CA3AF] whitespace-nowrap">
              Block ≥
            </span>
            <input
              type="range"
              aria-label="Risk block threshold"
              min={0.5}
              max={0.95}
              step={0.01}
              value={threshold}
              onChange={(e) => onThresholdChange(Number(e.target.value))}
              className="risk-slider w-full sm:w-24"
            />
            <span className="w-9 text-right font-mono text-xs font-semibold tabular-nums text-[#F59E0B]">
              {threshold.toFixed(2)}
            </span>
          </div>

          {/* Live Stream Toggle */}
          <button
            type="button"
            onClick={onToggleLiveStream}
            aria-pressed={liveStream}
            className={`inline-flex h-8 items-center gap-2 rounded-md border px-2.5 font-mono text-xs font-medium transition-colors duration-150 ${
              liveStream
                ? 'border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]'
                : 'border-[#1E232D] bg-[#11141A] text-[#9CA3AF] hover:border-[#2A3140] hover:text-[#F3F4F6]'
            }`}
          >
            <span className="relative flex h-2 w-2">
              {liveStream && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
              )}
              <span
                className={`relative inline-flex h-2 w-2 rounded-full ${
                  liveStream ? 'bg-[#10B981]' : 'bg-[#6B7280]'
                }`}
              />
            </span>
            <Radio className="h-3.5 w-3.5 hidden sm:inline" />
            <span>{liveStream ? 'LIVE' : 'PAUSED'}</span>
          </button>

          {/* Time-Range Filter */}
          <div
            role="group"
            aria-label="Time range"
            className="inline-flex h-8 items-center rounded-md border border-[#1E232D] bg-[#11141A] p-0.5"
          >
            {TIME_RANGES.map((range) => {
              const active = timeRange === range
              return (
                <button
                  key={range}
                  type="button"
                  onClick={() => onTimeRangeChange(range)}
                  className={`rounded px-2 py-1 font-mono text-[11px] font-medium transition-colors duration-150 ${
                    active
                      ? 'bg-[#1E232D] text-[#F3F4F6]'
                      : 'text-[#6B7280] hover:text-[#9CA3AF]'
                  }`}
                >
                  {range}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </header>
  )
}
