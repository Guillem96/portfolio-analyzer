import { currencyFormatter } from "@/services/utils"
import { CurrencyType } from "@/types"

interface TooltipPayloadItem {
  name?: string | number
  value?: number | string | (number | string)[]
  color?: string
  payload?: { fill?: string }
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string | number
}

// Tremor uses valueFormatter for both the axis and the tooltip, so the bar
// charts pass the compact formatter for readable axis labels and use this
// tooltip to keep showing exact amounts on hover/tap.
export const makeCurrencyTooltip = (currency: CurrencyType, privateMode: boolean) => {
  const CurrencyTooltip = ({ active, payload, label }: ChartTooltipProps) => {
    if (!active || !payload?.length) return null

    return (
      <div className="rounded-tremor-default border border-tremor-border bg-tremor-background px-3 py-2 shadow-tremor-dropdown dark:border-dark-tremor-border dark:bg-dark-tremor-background">
        {label !== undefined && (
          <p className="mb-1 text-tremor-label font-medium text-tremor-content-strong dark:text-dark-tremor-content-strong">
            {label}
          </p>
        )}
        {payload.map((item) => (
          <div key={String(item.name)} className="flex items-center gap-2 text-tremor-label">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: item.color ?? item.payload?.fill }}
            />
            <span className="text-tremor-content dark:text-dark-tremor-content">{item.name}</span>
            <span className="ml-auto pl-4 font-medium text-tremor-content-strong dark:text-dark-tremor-content-strong">
              {currencyFormatter(Number(item.value ?? 0), currency, privateMode)}
            </span>
          </div>
        ))}
      </div>
    )
  }
  CurrencyTooltip.displayName = "CurrencyTooltip"
  return CurrencyTooltip
}
