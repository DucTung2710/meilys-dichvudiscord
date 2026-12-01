import * as React from "react"
import { useTranslation } from "react-i18next"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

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
import { accountsApi, type ActivityDay } from "@/lib/api/auth"
import { useAuth } from "@/lib/auth/context"

const chartConfig = {
  actions: {
    label: "Actions",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

interface ActivityChartProps {
  accountId: number | null
  /** Bumps to trigger a refetch in step with the dashboard's log poll. */
  refreshKey?: number
}

export function ActivityChart({ accountId, refreshKey = 0 }: ActivityChartProps) {
  const { t } = useTranslation()
  const { accessToken } = useAuth()
  const [chartData, setChartData] = React.useState<ActivityDay[]>([])

  // Real 7-day activity histogram from the backend (action_log counts per
  // GMT+7 day). No simulated/fake values — a quiet day is genuinely 0, so the
  // chart no longer changes shape when the selfbot is toggled on/off.
  React.useEffect(() => {
    const token = accessToken()
    if (!token || accountId === null) {
      setChartData([])
      return
    }
    let cancelled = false
    accountsApi
      .activity(token, accountId)
      .then((rows) => {
        if (!cancelled) setChartData(Array.isArray(rows) ? rows : [])
      })
      .catch(() => {
        if (!cancelled) setChartData([])
      })
    return () => {
      cancelled = true
    }
  }, [accessToken, accountId, refreshKey])

  return (
    <Card className="rounded-2xl border-white/5 bg-card/45 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="grid gap-1">
          <CardTitle className="text-base font-semibold">
            {t("dashboard.chart.title")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("dashboard.chart.desc")}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <ChartContainer config={chartConfig} className="aspect-auto h-[160px] w-full">
          <AreaChart
            accessibilityLayer
            data={chartData}
            margin={{
              left: 4,
              right: 4,
              top: 8,
              bottom: 0,
            }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" className="stroke-muted/30" />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              className="text-[10px] fill-muted-foreground"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              allowDecimals={false}
              className="text-[10px] fill-muted-foreground"
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="line" />}
            />
            <defs>
              <linearGradient id="colorActions" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-actions)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="var(--color-actions)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <Area
              dataKey="actions"
              type="monotone"
              fill="url(#colorActions)"
              stroke="var(--color-actions)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="pt-2">
        <div className="flex w-full items-start gap-2 text-xs">
          <div className="grid gap-1">
            <div className="flex items-center gap-1 leading-none text-muted-foreground">
              {t("dashboard.chart.timeRange")}
            </div>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
