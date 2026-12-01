"use client"

import { TrendingUp } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { cn } from "@/lib/utils"
import { type RegistrationStats } from "@/lib/api/admin"

export const description = "A linear area chart for user registrations"

const chartConfig = {
  registered: {
    label: "Registrations",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

export type ChartRange = "6m" | "7d"

interface RegisteredUsersChartProps {
  data: RegistrationStats[]
  range: ChartRange
  onRangeChange: (range: ChartRange) => void
}

export function RegisteredUsersChart({
  data,
  range,
  onRangeChange,
}: RegisteredUsersChartProps) {
  const { t } = useTranslation()
  const dateRange =
    data.length > 0
      ? range === "7d"
        ? `${data[0].month} - ${data[data.length - 1].month}`
        : `${data[0].month} - ${data[data.length - 1].month} 2026`
      : ""

  // Calculate month-over-month trend
  let trendingPercent = 0
  let isTrendingUp = true
  if (data.length >= 2) {
    const prev = data[data.length - 2].count
    const last = data[data.length - 1].count
    if (prev > 0) {
      trendingPercent = Math.round(((last - prev) / prev) * 100)
      isTrendingUp = last >= prev
    } else if (last > 0) {
      trendingPercent = 100
      isTrendingUp = true
    }
  }

  return (
    <Card className="rounded-2xl border-none bg-card/40 backdrop-blur-md">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="grid gap-1.5">
            <CardTitle>{t("adminChart.titleUsers")}</CardTitle>
            <CardDescription>
              {range === "7d" ? t("adminChart.desc7d") : t("adminChart.desc6m")}
            </CardDescription>
          </div>
          <div className="flex shrink-0 items-center rounded-lg border border-input bg-transparent p-0.5">
            {(["7d", "6m"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRangeChange(r)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  range === r
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {r === "7d" ? t("adminChart.range7d") : t("adminChart.range6m")}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="aspect-auto h-[200px] w-full">
          <AreaChart
            accessibilityLayer
            data={data}
            margin={{
              left: 12,
              right: 12,
            }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => (range === "7d" ? value : value.slice(0, 3))}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" hideLabel />}
            />
            <Area
              dataKey="count"
              type="linear"
              fill="var(--color-registered)"
              fillOpacity={0.4}
              stroke="var(--color-registered)"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter>
        <div className="flex w-full items-start gap-2 text-sm">
          <div className="grid gap-2">
            <div className="flex items-center gap-2 leading-none font-medium">
              {trendingPercent !== 0 ? (
                <>
                  {t(
                    isTrendingUp
                      ? range === "7d"
                        ? "adminChart.trendUp7d"
                        : "adminChart.trendUp6m"
                      : range === "7d"
                        ? "adminChart.trendDown7d"
                        : "adminChart.trendDown6m",
                    { percent: Math.abs(trendingPercent) }
                  )}{" "}
                  <TrendingUp className="h-4 w-4" />
                </>
              ) : (
                t(range === "7d" ? "adminChart.trendSteady7d" : "adminChart.trendSteady6m")
              )}
            </div>
            <div className="flex items-center gap-2 leading-none text-muted-foreground">
              {dateRange}
            </div>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
