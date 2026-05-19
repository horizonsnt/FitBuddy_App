import { Layout } from "@/components/layout";
import { useGetWeeklyReport, useListWeightLogs, useAddWeightLog, useDeleteWeightLog, getListWeightLogsQueryKey } from "@workspace/api-client-react";
import { getTodayStr, formatDateStr } from "@/lib/date-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useApp } from "@/contexts/app-context";

export default function Progress() {
  const today = getTodayStr();
  const { t } = useApp();

  const d = new Date();
  d.setDate(d.getDate() - 6);
  const startDate = d.toISOString().split('T')[0];

  const { data: weekly } = useGetWeeklyReport({ startDate });
  const { data: weightLogs } = useListWeightLogs();

  const addWeight = useAddWeightLog();
  const deleteWeight = useDeleteWeightLog();
  const queryClient = useQueryClient();

  const [weightInput, setWeightInput] = useState("");
  const [weightDate, setWeightDate] = useState(today);

  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightInput) return;

    addWeight.mutate({
      data: {
        date: weightDate,
        weightLbs: Number(weightInput)
      }
    }, {
      onSuccess: () => {
        setWeightInput("");
        setWeightDate(today);
        queryClient.invalidateQueries({ queryKey: getListWeightLogsQueryKey() });
      }
    });
  };

  const handleDeleteWeight = (id: number) => {
    deleteWeight.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWeightLogsQueryKey() });
      }
    });
  };

  const sortedLogs = weightLogs ? [...weightLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) : [];

  return (
    <Layout>
      <div className="space-y-8 max-w-5xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.progress.title}</h1>
          <p className="text-muted-foreground">{t.progress.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>{t.progress.calorieAdherence}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                {weekly && weekly.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weekly}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={str => str.substring(5)} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="calories" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">{t.progress.noWeeklyData}</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.progress.weightTrend}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                {weightLogs && weightLogs.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weightLogs}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={str => str.substring(5)} />
                      <YAxis domain={['dataMin - 5', 'dataMax + 5']} />
                      <Tooltip />
                      <Area type="monotone" dataKey="weightLbs" stroke="var(--chart-2)" fill="var(--chart-2)" fillOpacity={0.2} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">{t.progress.noWeightData}</div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t.progress.logWeight}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddWeight} className="flex gap-4 mb-6">
                <Input
                  type="date"
                  value={weightDate}
                  onChange={e => setWeightDate(e.target.value)}
                  required
                />
                <Input
                  type="number"
                  step="0.1"
                  placeholder={t.progress.lbs}
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  required
                />
                <Button type="submit" disabled={addWeight.isPending}>{t.progress.add}</Button>
              </form>

              <div className="space-y-4">
                <h4 className="font-medium text-sm text-muted-foreground">{t.progress.recentLogs}</h4>
                {sortedLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t.progress.noWeightLogs}</p>
                ) : (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {sortedLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                        <div>
                          <p className="font-medium">{log.weightLbs} {t.progress.lbs}</p>
                          <p className="text-xs text-muted-foreground">{formatDateStr(log.date)}</p>
                        </div>
                        <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => handleDeleteWeight(log.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
