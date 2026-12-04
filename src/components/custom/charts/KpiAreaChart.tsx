'use client';

import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

type UserChartItem = {
  label: string;
  value: number;
};

type Props = {
  title?: string;
  subtitle?: string;
  totalLabel?: string;
  totalValue: number | string;
  data: UserChartItem[];
  isShowTitle?: boolean;
  className?: string;
};

const chartConfig = {
  value: { label: 'Value', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

export function GenericAreaChart({
  title = 'Summary',
  subtitle = 'Trend',
  totalLabel = 'Total',
  totalValue,
  data,
  isShowTitle = true,
  className,
}: Props) {
  return (
    <Card
      className={`relative flex flex-col justify-between space-y-6 p-5 shadow-sm ${className ?? ''}`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-[10px]/none uppercase">{title}</p>
          <h3 className="text-[26px]/8 text-black">
            {totalValue}
            <span className="text-gray-600"> {totalLabel}</span>
          </h3>
        </div>

        <Badge variant="green" size="small" className="rounded-lg font-semibold">
          <Users /> Active
        </Badge>
      </div>

      {isShowTitle && <span className="text-base/5 font-semibold text-black">{subtitle}</span>}

      <CardContent className="mt-1">
        <ChartContainer config={chartConfig}>
          <AreaChart data={data} margin={{ left: 12, right: 12 }}>
            <CartesianGrid vertical strokeDasharray={4} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />

            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel
                  hideIndicator
                  className="min-w-[32px] border-none bg-black px-1.5 py-1 text-xs/[10px] text-white"
                  formatter={(v: unknown) => `${Number(v)} Users`}
                />
              }
            />

            <defs>
              <linearGradient id="fillValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34D399" stopOpacity={1} />
                <stop offset="95%" stopColor="#059669" stopOpacity={0.06} />
              </linearGradient>
            </defs>

            <Area
              dataKey="value"
              type="natural"
              fill="url(#fillValue)"
              stroke="#059669"
              strokeWidth={2}
              fillOpacity={0.2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
