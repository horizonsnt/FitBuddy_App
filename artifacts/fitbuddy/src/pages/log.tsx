import { Layout } from "@/components/layout";
import { useGetActivityLog } from "@workspace/api-client-react";
import { useApp } from "@/contexts/app-context";
import { Card, CardContent } from "@/components/ui/card";
import { Utensils, Dumbbell, Scale, ClipboardList } from "lucide-react";
import { getTodayStr } from "@/lib/date-utils";

function groupByDate(items: Array<{ date: string; createdAt: string; id: string; type: string; title: string; subtitle: string }>) {
  const groups: Record<string, typeof items> = {};
  for (const item of items) {
    if (!groups[item.date]) groups[item.date] = [];
    groups[item.date].push(item);
  }
  return groups;
}

function getTypeIcon(type: string) {
  if (type === "diary") return <Utensils className="w-4 h-4" />;
  if (type === "exercise") return <Dumbbell className="w-4 h-4" />;
  return <Scale className="w-4 h-4" />;
}

function getTypeColor(type: string) {
  if (type === "diary") return "bg-chart-1/10 text-chart-1";
  if (type === "exercise") return "bg-chart-2/10 text-chart-2";
  return "bg-chart-4/10 text-chart-4";
}

function formatTime(createdAt: string) {
  const d = new Date(createdAt);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDateLabel(date: string, today: string, t: ReturnType<typeof useApp>["t"]) {
  if (date === today) return t.activityLog.today;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date === yesterday.toISOString().split("T")[0]) return t.activityLog.yesterday;
  const d = new Date(date + "T00:00:00");
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
}

export default function Log() {
  const { t } = useApp();
  const today = getTodayStr();
  const { data: activities, isLoading } = useGetActivityLog({ limit: 100 });

  if (isLoading) {
    return (
      <Layout>
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-48" />
          <div className="space-y-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-20 bg-muted rounded-xl" />
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  const grouped = groupByDate(activities ?? []);
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <Layout>
      <div className="space-y-8 max-w-2xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.activityLog.title}</h1>
          <p className="text-muted-foreground">{t.activityLog.subtitle}</p>
        </div>

        {sortedDates.length === 0 ? (
          <div className="text-center py-16 border border-dashed rounded-xl text-muted-foreground flex flex-col items-center gap-4">
            <ClipboardList className="w-12 h-12 opacity-30" />
            <div>
              <p className="font-medium">{t.activityLog.noActivity}</p>
              <p className="text-sm mt-1">{t.activityLog.noActivityDesc}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {sortedDates.map(date => (
              <div key={date}>
                <div className="flex items-center gap-3 mb-4">
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    {formatDateLabel(date, today, t)}
                  </h2>
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground">{grouped[date].length} items</span>
                </div>

                <div className="space-y-2">
                  {grouped[date].map(item => (
                    <Card key={item.id} className="hover:border-primary/30 transition-colors">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className={`p-2.5 rounded-lg flex-shrink-0 ${getTypeColor(item.type)}`}>
                          {getTypeIcon(item.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold truncate">{item.title}</p>
                          <p className="text-sm text-muted-foreground truncate">{item.subtitle}</p>
                        </div>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatTime(item.createdAt)}
                        </span>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
