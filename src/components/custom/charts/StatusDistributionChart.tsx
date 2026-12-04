'use client';

import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { RadialBar, RadialBarChart } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';

type Props = { isShowTitle?: boolean; className?: string };

const chartData = [{ group: 'today', present: 220, leave: 12, sick: 7, wfh: 6 }];

const chartConfig = {
  present: { label: 'Present', color: 'hsl(var(--chart-1))' },
  leave: { label: 'Leave', color: 'hsl(var(--chart-2))' },
  sick: { label: 'Sick', color: 'hsl(var(--chart-3))' },
  wfh: { label: 'WFH', color: 'hsl(var(--chart-4))' },
} satisfies ChartConfig;

export function StatusDistributionChart({ isShowTitle = true, className }: Props) {
  return (
    <Card className={`relative min-w-80 p-5 shadow-sm xl:min-w-0 ${className ?? ''}`}>
      {isShowTitle && (
        <span className="text-base/5 font-semibold text-black">Status Distribution</span>
      )}

      <div className="mt-2 flex items-start justify-between">
        <div className="space-y-2.5 font-semibold">
          <p className="text-[10px]/none uppercase">Today</p>
          <h3 className="text-[26px]/8 text-black">245 Employees</h3>
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline-general">
              Monthly
              <ChevronDown />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full space-y-1.5 p-1.5">
            <button className="hover:bg-light-theme block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-black">
              Weekly
            </button>
            <button className="hover:bg-light-theme block w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-black">
              Today
            </button>
          </PopoverContent>
        </Popover>
      </div>

      <CardContent>
        <div className="relative mt-5">
          <CardContent className="relative z-10 flex flex-1 items-center pb-0">
            <ChartContainer
              config={chartConfig}
              className="mx-auto aspect-10/8 w-full sm:aspect-10/7"
            >
              <RadialBarChart data={chartData} endAngle={180} innerRadius={80} outerRadius={130}>
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      hideLabel
                      indicator="line"
                      className="min-w-[32px] border-none bg-black px-1.5 py-1 text-xs/[10px] text-white"
                    />
                  }
                />
                <RadialBar
                  dataKey="present"
                  stackId="a"
                  cornerRadius={5}
                  fill="#7C3AED"
                  stroke="white"
                  className="stroke-transparent stroke-2"
                />
                <RadialBar
                  dataKey="leave"
                  stackId="a"
                  cornerRadius={5}
                  fill="#EAB308"
                  stroke="white"
                  className="stroke-transparent stroke-2"
                />
                <RadialBar
                  dataKey="sick"
                  stackId="a"
                  cornerRadius={5}
                  fill="#22C55E"
                  stroke="white"
                  className="stroke-transparent stroke-2"
                />
                <RadialBar
                  dataKey="wfh"
                  stackId="a"
                  cornerRadius={5}
                  fill="#06B6D4"
                  stroke="white"
                  className="stroke-transparent stroke-2"
                />
              </RadialBarChart>
            </ChartContainer>
          </CardContent>
          <span className="absolute -right-4 bottom-10 -left-4 sm:bottom-5">
            <Image
              src="/images/triangle-grid.png"
              width={400}
              height={146}
              alt="grid"
              className="w-full"
            />
          </span>
        </div>

        <div className="relative z-10 -mt-10 flex justify-between gap-6 p-4 font-semibold">
          <div className="relative pr-1.5 pl-2.5">
            <span className="absolute top-0 left-0 h-full w-0.5 rounded-full bg-linear-to-b from-[#7C3AED] to-[#A78BFA]" />
            <h4 className="text-xs whitespace-nowrap">Present</h4>
            <p className="mt-1.5 text-lg text-black">220</p>
          </div>
          <div className="relative pr-1.5 pl-2.5">
            <span className="bg-warning absolute top-0 left-0 h-full w-0.5 rounded-full" />
            <h4 className="text-xs whitespace-nowrap">Leave</h4>
            <p className="mt-1.5 text-lg text-black">12</p>
          </div>
          <div className="relative pr-1.5 pl-2.5">
            <span className="bg-success absolute top-0 left-0 h-full w-0.5 rounded-full" />
            <h4 className="text-xs whitespace-nowrap">Sick</h4>
            <p className="mt-1.5 text-lg text-black">7</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
