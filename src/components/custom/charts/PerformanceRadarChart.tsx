'use client';

import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from 'recharts';
import { Card } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

type Props = { isShowTitle?: boolean; className?: string };

const chartData = [
  { metric: 'Communication', score: 78 },
  { metric: 'Problem Solving', score: 86 },
  { metric: 'Teamwork', score: 72 },
  { metric: 'Leadership', score: 64 },
  { metric: 'Technical', score: 90 },
];

const chartConfig = {
  score: { label: 'Score', color: '#000' },
} satisfies ChartConfig;

export function PerformanceRadarChart({ isShowTitle = true, className }: Props) {
  return (
    <Card className={`relative space-y-5 p-5 shadow-none ${className ?? ''}`}>
      {isShowTitle && (
        <span className="text-base/5 font-semibold text-black">Performance Radar</span>
      )}

      <ChartContainer config={chartConfig} className="h-full w-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart
            data={chartData}
            cx="50%" // center X
            cy="50%" // center Y
            outerRadius="80%" // biar proporsional
          >
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideLabel={false}
                  hideIndicator
                  className="min-w-[32px] border-none bg-black px-1.5 py-1 text-xs/[10px] text-white"
                  formatter={(v: unknown) => `${Number(v)}%`}
                />
              }
            />
            <PolarAngleAxis dataKey="metric" />
            <PolarGrid />
            <defs>
              <linearGradient id="fillRadar" x1="1" y1="0" x2="0" y2="0">
                <stop offset="5%" stopColor="#A78BFA" stopOpacity={1} />
                <stop offset="100%" stopColor="#7C3AED" stopOpacity={1} />
              </linearGradient>
            </defs>
            <Radar
              dataKey="score"
              fill="url(#fillRadar)"
              fillOpacity={1}
              stroke="white"
              activeDot={{
                className: 'fill-[#EAB308] stroke-[#EAB308]/20! stroke-[4px]',
                r: 4,
              }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </ChartContainer>
    </Card>
  );
}
