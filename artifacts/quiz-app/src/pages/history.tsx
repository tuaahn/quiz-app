import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Storage, HistoryRecord } from "@/lib/storage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Trash2, TrendingUp, Target, Activity, Calendar } from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    setHistory(Storage.getHistory());
  }, []);

  const totalAttempts = history.length;
  const totalScore = history.reduce((acc, h) => acc + h.score, 0);
  const totalQuestions = history.reduce((acc, h) => acc + h.total, 0);
  const avgAccuracy = totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;
  
  const highestScoreObj = history.reduce((prev, curr) => {
    const prevPct = prev.total > 0 ? prev.score / prev.total : 0;
    const currPct = curr.total > 0 ? curr.score / curr.total : 0;
    return currPct > prevPct ? curr : prev;
  }, { score: 0, total: 1 } as HistoryRecord);
  
  const highestScorePct = highestScoreObj.total > 0 ? Math.round((highestScoreObj.score / highestScoreObj.total) * 100) : 0;

  const subjectStats = history.reduce((acc, h) => {
    if (!acc[h.categoryId]) {
      acc[h.categoryId] = { name: h.categoryName, score: 0, total: 0, attempts: 0 };
    }
    acc[h.categoryId].score += h.score;
    acc[h.categoryId].total += h.total;
    acc[h.categoryId].attempts += 1;
    return acc;
  }, {} as Record<string, { name: string, score: number, total: number, attempts: number }>);

  const clearHistory = () => {
    if (confirm("Bạn có chắc muốn xóa toàn bộ lịch sử?")) {
      Storage.clearHistory();
      setHistory([]);
    }
  };

  return (
    <Layout title="Lịch sử học tập" showBack>
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-primary/5 border-primary/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Tổng lượt thi</CardTitle>
              <Activity className="w-4 h-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{totalAttempts}</div>
            </CardContent>
          </Card>
          <Card className="bg-green-500/5 border-green-500/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Độ chính xác TB</CardTitle>
              <Target className="w-4 h-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 dark:text-green-400">{avgAccuracy}%</div>
            </CardContent>
          </Card>
          <Card className="bg-orange-500/5 border-orange-500/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Điểm cao nhất</CardTitle>
              <TrendingUp className="w-4 h-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">{highestScorePct}%</div>
            </CardContent>
          </Card>
        </div>

        {Object.entries(subjectStats).length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold mt-8">Thống kê theo môn</h3>
            {Object.entries(subjectStats).map(([id, stat]) => {
              const pct = Math.round((stat.score / stat.total) * 100) || 0;
              return (
                <div key={id} className="bg-card border border-border p-4 rounded-xl space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>{stat.name}</span>
                    <span className="text-muted-foreground">{stat.attempts} lượt thi</span>
                  </div>
                  <Progress value={pct} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{pct}% chính xác</span>
                    <span>{stat.score}/{stat.total} câu</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between mt-10 mb-4">
          <h3 className="text-lg font-bold">Lịch sử chi tiết</h3>
          {history.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearHistory} className="text-destructive">
              <Trash2 className="w-4 h-4 mr-2" /> Xóa lịch sử
            </Button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground">
            Chưa có dữ liệu thi
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((record) => (
              <div key={record.id} className="flex items-center justify-between p-4 rounded-lg border border-border/50 bg-card hover:bg-muted/50 transition-colors">
                <div className="space-y-1">
                  <div className="font-medium flex items-center gap-2">
                    {record.categoryName}
                    {record.isPractice && <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500 font-normal">Luyện nhanh</span>}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(record.date), "HH:mm - dd/MM/yyyy", { locale: vi })}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold font-mono">
                    {record.score}<span className="text-muted-foreground text-sm">/{record.total}</span>
                  </div>
                  <div className={`text-xs ${record.score === record.total ? 'text-green-500' : 'text-orange-500'}`}>
                    {Math.round((record.score / record.total) * 100)}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
