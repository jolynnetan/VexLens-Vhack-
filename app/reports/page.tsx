'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  ChevronLeft, 
  FileText, 
  Clock, 
  CheckCircle2,
  TrendingUp,
  Activity,
  Zap,
  Volume2,
  Languages
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  CartesianGrid, 
  Cell
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { getStats, getHistoryData, VoxLensStats } from '@/lib/stats-service';

export default function ReportsPage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState<VoxLensStats | null>(null);
  const [historyData, setHistoryData] = useState<any[]>([]);

  useEffect(() => {
    setMounted(true);
    setStats(getStats());
    setHistoryData(getHistoryData());
  }, []);

  if (!stats) return null;

  return (
    <main className="min-h-screen bg-slate-50 p-6 flex flex-col">
      <header className="flex items-center justify-between mb-8">
        <Button variant="ghost" onClick={() => router.back()} className="p-0 h-auto hover:bg-transparent text-primary flex items-center gap-1 font-semibold">
          <ChevronLeft className="w-6 h-6" />
          <span>Back</span>
        </Button>
        <h1 className="font-headline text-2xl font-bold text-primary">Your Activity</h1>
        <div className="w-12" />
      </header>

      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <Card className="p-5 border-none shadow-sm bg-primary text-white rounded-3xl">
            <FileText className="w-5 h-5 mb-2 opacity-60" />
            <p className="text-[10px] font-body font-bold opacity-70 uppercase tracking-widest">Total Scanned</p>
            <h3 className="text-4xl font-headline">{stats.scans + stats.uploads}</h3>
          </Card>
          <Card className="p-5 border-none shadow-sm bg-white rounded-3xl">
            <Zap className="w-5 h-5 mb-2 text-primary" />
            <p className="text-[10px] font-body font-bold text-muted-foreground uppercase tracking-widest">AI Queries</p>
            <h3 className="text-4xl font-headline text-primary">{stats.translations + stats.scans}</h3>
          </Card>
        </div>

        <Card className="p-6 border-none shadow-sm bg-white rounded-3xl overflow-hidden">
          <CardHeader className="p-0 mb-6">
            <CardTitle className="font-headline text-lg flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Daily Usage (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <div className="h-[200px] w-full">
            {mounted && (
              <ChartContainer config={{
                count: { label: "Activity", color: "hsl(var(--primary))" }
              }}>
                <BarChart data={historyData}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold'}} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {historyData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === historyData.length - 1 ? "hsl(var(--primary))" : "hsl(var(--muted))"} />
                    ))}
                  </Bar>
                  <ChartTooltip content={<ChartTooltipContent />} />
                </BarChart>
              </ChartContainer>
            )}
          </div>
        </Card>

        <div className="space-y-3 pb-8">
          <p className="text-xs font-body font-bold text-muted-foreground uppercase tracking-widest">Usage Breakdown</p>
          <div className="grid gap-3">
             <div className="flex items-center gap-4 bg-white p-4 rounded-3xl shadow-sm">
                <div className="w-10 h-10 bg-slate-100 rounded-2xl flex items-center justify-center text-primary"><Languages className="w-5 h-5" /></div>
                <div className="flex-1"><h4 className="font-headline text-base">Translations</h4></div>
                <div className="font-bold text-primary">{stats.translations}</div>
             </div>
             <div className="flex items-center gap-4 bg-white p-4 rounded-3xl shadow-sm">
                <div className="w-10 h-10 bg-slate-100 rounded-2xl flex items-center justify-center text-primary"><Volume2 className="w-5 h-5" /></div>
                <div className="flex-1"><h4 className="font-headline text-base">Voice Guidance</h4></div>
                <div className="font-bold text-primary">{stats.voiceUsage}</div>
             </div>
             <div className="flex items-center gap-4 bg-white p-4 rounded-3xl shadow-sm">
                <div className="w-10 h-10 bg-slate-100 rounded-2xl flex items-center justify-center text-primary"><Activity className="w-5 h-5" /></div>
                <div className="flex-1"><h4 className="font-headline text-base">Manual Uploads</h4></div>
                <div className="font-bold text-primary">{stats.uploads}</div>
             </div>
          </div>
        </div>
      </div>
    </main>
  );
}