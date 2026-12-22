import { Card, Icon } from "@tremor/react"
import { useEffect, useMemo, useRef, useState } from "react"
import { useBoundStore } from "@/store"
import { currencyFormatter, getWebsiteLogo } from "@/services/utils"
import { RiTimeLine } from "@remixicon/react"
import { Skeleton } from "@/components/ui/Skeleton"

type Tile = {
  ticker: string
  name: string
  website: string | null
  value: number
  changeRate: number
  size: number
  x: number
  y: number
  width: number
  height: number
}

// Squarified treemap layout (Bruls, Huizing & van Wijk)
function layoutTiles(
  items: Omit<Tile, "x" | "y" | "width" | "height">[],
  width: number,
  height: number,
): Tile[] {
  const total = items.reduce((sum, item) => sum + item.size, 0)
  if (total <= 0 || width <= 0 || height <= 0) return []

  const scaled = items
    .filter((item) => item.size > 0)
    .sort((a, b) => b.size - a.size)
    .map((item) => ({ ...item, area: (item.size / total) * width * height }))

  const tiles: Tile[] = []
  let x = 0
  let y = 0
  let remainingWidth = width
  let remainingHeight = height
  let row: typeof scaled = []

  const worstRatio = (areas: number[], side: number) => {
    const sum = areas.reduce((a, b) => a + b, 0)
    return Math.max((side * side * Math.max(...areas)) / (sum * sum), (sum * sum) / (side * side * Math.min(...areas)))
  }

  const placeRow = () => {
    const sum = row.reduce((a, item) => a + item.area, 0)
    if (remainingWidth >= remainingHeight) {
      const rowWidth = sum / remainingHeight
      let rowY = y
      row.forEach((item) => {
        const tileHeight = item.area / rowWidth
        tiles.push({ ...item, x, y: rowY, width: rowWidth, height: tileHeight })
        rowY += tileHeight
      })
      x += rowWidth
      remainingWidth -= rowWidth
    } else {
      const rowHeight = sum / remainingWidth
      let rowX = x
      row.forEach((item) => {
        const tileWidth = item.area / rowHeight
        tiles.push({ ...item, x: rowX, y, width: tileWidth, height: rowHeight })
        rowX += tileWidth
      })
      y += rowHeight
      remainingHeight -= rowHeight
    }
    row = []
  }

  scaled.forEach((item) => {
    const side = Math.min(remainingWidth, remainingHeight)
    if (
      row.length === 0 ||
      worstRatio([...row.map((r) => r.area), item.area], side) <= worstRatio(row.map((r) => r.area), side)
    ) {
      row.push(item)
    } else {
      placeRow()
      row = [item]
    }
  })
  if (row.length > 0) placeRow()

  return tiles
}

const tileColor = (changeRate: number) => {
  const intensity = Math.min(Math.abs(changeRate) / 3, 1)
  if (Math.abs(changeRate) < 0.05) return "rgb(107 114 128)"
  if (changeRate > 0) {
    const lightness = 42 - intensity * 16
    return `hsl(152 65% ${lightness}%)`
  }
  const lightness = 45 - intensity * 14
  return `hsl(0 62% ${lightness}%)`
}

export default function AssetTreemap() {
  const [assets, loading, privateMode] = useBoundStore((state) => [
    state.assets,
    state.assetsLoading,
    state.privateMode,
  ])
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const height = 420

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const observer = new ResizeObserver((entries) => setContainerWidth(entries[0].contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [loading])

  const items = useMemo(
    () =>
      assets
        .filter((asset) => asset.units > 0 && asset.value > 0)
        .map((asset) => ({
          ticker: asset.ticker.ticker,
          name: asset.ticker.name,
          website: asset.ticker.website,
          value: asset.value,
          changeRate: asset.ticker.changeRate,
          // Tile area follows the size of today's move, not the position
          // weight. The floor keeps flat assets visible as small tiles
          // instead of collapsing them to nothing.
          size: Math.max(Math.abs(asset.ticker.changeRate), 0.1),
        })),
    [assets],
  )

  const totalValue = useMemo(() => items.reduce((sum, item) => sum + item.value, 0), [items])
  const tiles = useMemo(() => layoutTiles(items, containerWidth, height), [items, containerWidth])

  if (loading) {
    return (
      <Card>
        <h1 className="mb-4 max-w-2xl text-3xl tracking-tight text-slate-900 dark:text-neutral-300">Portfolio Map</h1>
        <Skeleton height={height}></Skeleton>
      </Card>
    )
  }

  if (items.length === 0) {
    return (
      <Card>
        <div className="flex flex-row justify-center align-middle">
          <Icon icon={RiTimeLine} />
          <p className="text-tremor-content dark:text-dark-tremor-content">No assets yet available</p>
        </div>
      </Card>
    )
  }

  return (
    <Card>
      <h1 className="mb-4 max-w-2xl text-3xl tracking-tight text-slate-900 dark:text-neutral-300">Portfolio Map</h1>
      <div ref={containerRef} className="relative w-full overflow-hidden rounded-tremor-default" style={{ height }}>
        {tiles.map((tile) => {
          const showLogo = tile.width >= 56 && tile.height >= 72
          const showLabel = tile.width >= 48 && tile.height >= 40
          const showChange = tile.width >= 48 && tile.height >= 56
          const weight = totalValue > 0 ? (tile.value / totalValue) * 100 : 0
          return (
            <div
              key={tile.ticker}
              title={`${tile.ticker} · ${tile.name}\n${currencyFormatter(tile.value, "€", privateMode)} (${weight.toFixed(2)}%)\n${tile.changeRate >= 0 ? "+" : ""}${tile.changeRate.toFixed(2)}% today`}
              className="absolute flex flex-col items-center justify-center gap-1 overflow-hidden border border-white/40 p-1 text-center text-white dark:border-black/40"
              style={{
                left: tile.x,
                top: tile.y,
                width: tile.width,
                height: tile.height,
                backgroundColor: tileColor(tile.changeRate),
              }}
            >
              {showLogo && (
                <img
                  className="h-8 w-8 rounded-full bg-white"
                  src={getWebsiteLogo(tile.website)}
                  alt={`${tile.ticker} company logo`}
                />
              )}
              {showLabel && <span className="max-w-full truncate text-sm font-medium">{tile.ticker}</span>}
              {showChange && (
                <span className="text-xs">
                  {tile.changeRate >= 0 ? "+" : ""}
                  {tile.changeRate.toFixed(2)}%
                </span>
              )}
            </div>
          )
        })}
      </div>
      <p className="mt-2 text-tremor-label text-tremor-content dark:text-dark-tremor-content">
        Tile size by daily change · colour by direction
      </p>
    </Card>
  )
}
