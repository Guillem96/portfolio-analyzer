import { Skeleton } from "@/components/ui/Skeleton"
import { currencyFormatter } from "@/services/utils"
import { useBoundStore } from "@/store"
import { Country } from "@/types.d"
import { Button, Callout, Card } from "@tremor/react"
import { format } from "date-fns/format"
import { useState } from "react"
import { RiArrowDownSLine, RiArrowUpSLine } from "@remixicon/react"

const TAX_RATE: Record<Country, number> = {
  [Country.ES]: 19,
  [Country.FR]: 25,
  [Country.US]: 15,
  [Country.GR]: 26.38,
  [Country.UK]: 0,
}

const LoadingSkeleton = () => {
  return (
    <div className="flex flex-col gap-2 md:grid md:grid-cols-4">
      {Array.from({ length: 20 }, (_, i) => (
        <Skeleton height={96} width={250} key={`upcoming-dividends-skeleton-${i}`} />
      ))}
    </div>
  )
}

interface DividendCard {
  ticker: string
  exDividendDate: Date
  nextDividendValue: number
  dividendPaymentDate: Date | null
  country: Country
  units: number
  expectedAmount: number
}

// Whole months between the ex-dividend date's month and the current month:
// -1 = previous month, 0 = current month, 1 = next month.
const monthOffset = (date: Date, today: Date) =>
  (date.getFullYear() - today.getFullYear()) * 12 + (date.getMonth() - today.getMonth())

export default function UpcomingDividends() {
  const [assets, assetsLoading, mainCurrency, privateMode, selectDividend] = useBoundStore((state) => [
    state.assets,
    state.assetsLoading,
    state.mainCurrency,
    state.privateMode,
    state.selectDividend,
  ])
  const [showEarlier, setShowEarlier] = useState(false)
  const [showLater, setShowLater] = useState(false)

  const getCardColor = (exDividendDate: Date, dividendPaymentDate: Date | null) => {
    if (dividendPaymentDate === null) {
      return exDividendDate >= new Date() ? "teal" : "red"
    }
    return dividendPaymentDate > new Date() ? "teal" : "red"
  }

  const nextExDividends: DividendCard[] = assets
    .filter(({ units }) => units > 0)
    .map(({ ticker, country, units }) => ({
      ticker: ticker.ticker,
      exDividendDate: ticker.exDividendDate,
      nextDividendValue: ticker.nextDividendValue || 0,
      dividendPaymentDate: ticker.dividendPaymentDate,
      country,
      units,
      expectedAmount: (ticker.nextDividendValue || 0) * units,
    }))
    .sort((a, b) => a.exDividendDate.getTime() - b.exDividendDate.getTime())

  const today = new Date()
  const earlier = nextExDividends.filter(({ exDividendDate }) => monthOffset(exDividendDate, today) < -1)
  const later = nextExDividends.filter(({ exDividendDate }) => monthOffset(exDividendDate, today) > 1)
  // Previous, current and next month, grouped under their month heading.
  const visibleMonths = [-1, 0, 1]
    .map((offset) => ({
      offset,
      date: new Date(today.getFullYear(), today.getMonth() + offset, 1),
      dividends: nextExDividends.filter(({ exDividendDate }) => monthOffset(exDividendDate, today) === offset),
    }))
    .filter(({ dividends }) => dividends.length > 0)

  const renderCard = (
    { ticker, exDividendDate, dividendPaymentDate, units, nextDividendValue, expectedAmount, country }: DividendCard,
    index: number,
  ) => (
    <Callout
      key={`exdiv-${ticker}-${index}`}
      className="next-dividend-card"
      title={`${exDividendDate.toLocaleDateString("es")} - ${ticker} (${currencyFormatter(nextDividendValue, mainCurrency, privateMode)})`}
      color={getCardColor(exDividendDate, dividendPaymentDate)}
    >
      <div className="flex h-full flex-col justify-end">
        {dividendPaymentDate ? (
          <p className="mb-2">Dividend payment: {dividendPaymentDate.toLocaleDateString("es")}</p>
        ) : null}

        <div className="flex items-end justify-between">
          <span>
            <p>Approx. amount: </p>
            {`${units} shares x ${currencyFormatter(nextDividendValue, mainCurrency, privateMode)} = `}
            <b>{currencyFormatter(expectedAmount, mainCurrency, privateMode)}</b>
          </span>
          <Button
            variant="light"
            size="sm"
            color={getCardColor(exDividendDate, dividendPaymentDate)}
            onClick={() =>
              selectDividend({
                company: ticker,
                amount: expectedAmount,
                date: format(exDividendDate, "yyyy-MM-dd"),
                country,
                doubleTaxationOrigin: TAX_RATE[country],
                doubleTaxationDestination: 0,
                currency: mainCurrency,
                isReinvested: false,
              })
            }
          >
            Add
          </Button>
        </div>
      </div>
    </Callout>
  )

  // Single column on mobile, 4-column grid from md up (as before).
  const renderGrid = (dividends: DividendCard[]) => (
    <div className="flex flex-col gap-2 md:grid md:grid-cols-4">{dividends.map(renderCard)}</div>
  )

  const renderToggle = (label: string, count: number, expanded: boolean, onToggle: () => void) => (
    <Button
      variant="light"
      color="gray"
      icon={expanded ? RiArrowUpSLine : RiArrowDownSLine}
      onClick={onToggle}
      className="self-start"
    >
      {`${expanded ? "Hide" : "Show"} ${label} (${count})`}
    </Button>
  )

  return (
    <Card decoration="top" className="flex flex-col justify-between">
      <h1 className="mb-4 max-w-2xl text-3xl tracking-tight text-slate-900 dark:text-neutral-300">
        Upcoming Ex Dividends
      </h1>
      {assetsLoading ? (
        <LoadingSkeleton />
      ) : (
        <div className="flex flex-col gap-4">
          {earlier.length > 0 && (
            <>
              {renderToggle("earlier months", earlier.length, showEarlier, () => setShowEarlier(!showEarlier))}
              {showEarlier && renderGrid(earlier)}
            </>
          )}

          {visibleMonths.map(({ offset, date, dividends }) => (
            <section key={offset} className="flex flex-col gap-2">
              <h2 className="text-tremor-title font-medium capitalize text-tremor-content-strong dark:text-dark-tremor-content-strong">
                {date.toLocaleDateString("en", { month: "long", year: "numeric" })}
              </h2>
              {renderGrid(dividends)}
            </section>
          ))}

          {later.length > 0 && (
            <>
              {showLater && renderGrid(later)}
              {renderToggle("later months", later.length, showLater, () => setShowLater(!showLater))}
            </>
          )}
        </div>
      )}
    </Card>
  )
}
