'use client';

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { cn } from '@/utils/utils';

type Point = { month: string; leaves: number };

type Props = {
  isShowTitle?: boolean;
  className?: string; // atur tinggi via className, contoh: "h-40"
  title?: string; // ganti judul
  valueSuffix?: string; // sufiks tooltip/label: "req", "kontrak", dll
  barColor?: string; // warna bar
  data?: Point[]; // kalau kosong, pakai default
};

// default: jumlah pengajuan cuti per bulan
const defaultData: Point[] = [
  { month: 'Jun', leaves: 9 },
  { month: 'Jul', leaves: 12 },
  { month: 'Aug', leaves: 10 },
  { month: 'Sep', leaves: 14 },
  { month: 'Oct', leaves: 11 },
  { month: 'Nov', leaves: 13 },
  { month: 'Dec', leaves: 16 },
];

const chartConfig = {
  leaves: { label: 'Leave Requests', color: 'hsl(var(--chart-2))' },
} satisfies ChartConfig;

export function LeaveRequestsBarChart({
  isShowTitle = true,
  className,
  title = 'Leave Requests',
  valueSuffix = 'req',
  barColor = '#FEF3C7',
  data = defaultData,
}: Props) {
  return (
    <Card
      className={cn('relative flex flex-col justify-between space-y-3 p-5 shadow-sm', className)}
    >
      {isShowTitle && <span className="text-base/5 font-semibold text-black">{title}</span>}

      <CardContent className="p-0">
        <ChartContainer config={chartConfig} className="h-full w-full">
          <BarChart data={data} barGap={6}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={10} />
            <YAxis hide />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideIndicator
                  className="min-w-[32px] border-none bg-black px-1.5 py-1 text-xs/[10px] text-white"
                  formatter={(v: unknown) => `${Number(v)} ${valueSuffix}`}
                />
              }
            />
            <Bar dataKey="leaves" fill={barColor} radius={8}>
              <LabelList position="top" offset={-12} fontSize={12} />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export default LeaveRequestsBarChart;
