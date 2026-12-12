# Design Thesis & Tokens — AI Financial Fraud Detection & Risk Monitoring Dashboard

## 1. Design Thesis
Financial fraud operations demand **clinical legibility, zero-latency visual hierarchy, and unmistakable risk signaling** under high cognitive load. Inspired by **Stripe Radar** and **Linear**, this interface strips away decorative gradients, purple glows, and heavy drop shadows in favor of an **obsidian-and-hairline** architectural grid:

- **Obsidian Depth without Blur:** Surface separation relies on disciplined luminance steps (`#090B0E` canvas → `#11141A` cards → `#161A22` elevated hover/drawer surfaces) bounded by `1px` hairline borders (`#1E232D`).
- **Semantic Restraint:** Color is reserved strictly for operational state and telemetry:
  - **Electric Emerald (`#10B981`)** — Verified / Approved transactions and healthy system bounds.
  - **Amber (`#F59E0B`)** — Step-up authentication (`2FA Challenged`) and moderate-risk threshold bands.
  - **Crimson (`#EF4444`)** — Blocked high-risk fraud, anomaly spikes, and positive fraud-risk SHAP drivers.
  - **Steel Blue (`#38BDF8`)** — Neutral telemetry (baseline transaction volume, primary focus rings, active model endpoint indicators).
- **Precision Typography:** `Inter` carries UI labels, navigation, and narrative explanations; `JetBrains Mono` with strict `tabular-nums` renders every transaction hash, risk score (`0.00–1.00`), currency figure, IP/device fingerprint, and UTC timestamp so columns align vertically even during live streaming updates.
- **Responsive Operational Ergonomics:** Desktop (`1440px`) presents a command-center grid (`240px` collapsible sidebar, sticky control bar, 4-up KPI strip with sparklines, 2:1 dual-axis telemetry + SHAP signal breakdown, and triage table with a slide-over attribution drawer). Mobile (`375px`) collapses the sidebar into a slide-out navigation drawer, stacks KPI and chart panels cleanly without clipping, and preserves horizontal scroll discipline inside the triage table container.

---

## 2. Design Tokens

### Color Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#090B0E` | Primary app background / obsidian canvas |
| `--bg-surface` | `#11141A` | Cards, sidebar, sticky header, table surface |
| `--bg-surface-elevated` | `#161B23` | Hover states, drawer surface, tooltip surface |
| `--bg-surface-inset` | `#0C0F14` | Input fields, code/hash pills, track backgrounds |
| `--border-hairline` | `#1E232D` | 1px structural dividers and card borders |
| `--border-strong` | `#2A3140` | Interactive input borders and focused dividers |
| `--text-primary` | `#F3F4F6` | Primary headings, KPI values, active nav labels |
| `--text-secondary` | `#9CA3AF` | Table labels, metadata, inactive nav items |
| `--text-muted` | `#6B7280` | Axis ticks, helper captions, column headers |
| `--status-safe` | `#10B981` | Verified / Approved transactions, healthy latency |
| `--status-safe-bg` | `rgba(16, 185, 129, 0.12)` | Safe pill fill |
| `--status-warn` | `#F59E0B` | 2FA Challenged / Manual Review |
| `--status-warn-bg` | `rgba(245, 158, 11, 0.12)` | Review pill fill |
| `--status-block` | `#EF4444` | Blocked high-risk fraud & anomaly spikes |
| `--status-block-bg` | `rgba(239, 68, 68, 0.12)` | Blocked pill fill |
| `--accent-telemetry` | `#38BDF8` | Transaction volume baseline & active controls |

### Typography
| Role | Font Family | Properties |
| :--- | :--- | :--- |
| UI & Navigation | `'Inter', system-ui, sans-serif` | Clean geometric legibility, `tracking-tight` on headings/KPIs |
| Telemetry & Hashes | `'JetBrains Mono', ui-monospace, monospace` | `font-variant-numeric: tabular-nums`, `0.01em` tracking |

### Type Scale
- **KPI Hero Figure:** `24px` (`1.5rem`), `font-semibold`, `tracking-[-0.025em]`, `tabular-nums`
- **Panel Title:** `14px` (`0.875rem`), `font-medium`, `text-primary`
- **Table Header / Micro Label:** `11px` (`0.6875rem`), `font-medium`, `uppercase`, `tracking-[0.06em]`
- **Table Cell / Body:** `13px` (`0.8125rem`)
- **Hash / Timestamp / Badge:** `12px` (`0.75rem`), `JetBrains Mono`, `tabular-nums`

### Spacing, Radii & Motion
- **Sidebar Width:** `240px` expanded / `68px` collapsed (desktop), slide-over drawer (`260px`) on `< 1024px`
- **Grid Gap:** `16px` (`gap-4`) across KPI row and asymmetric `2:1` analytics row
- **Card Padding:** `16px`–`20px` (`p-4 sm:p-5`)
- **Border Radius:** `8px` (`rounded-lg`) for cards/drawers, `6px` (`rounded-md`) for inputs/buttons, `9999px` for status & risk gauge pills
- **Shadows:** None (`shadow-none`) — depth is strictly luminance + `1px` `#1E232D` hairline borders
- **Transitions:** `150ms cubic-bezier(0.16, 1, 0.3, 1)` for hover, sidebar collapse, threshold updates, and drawer slide-over
