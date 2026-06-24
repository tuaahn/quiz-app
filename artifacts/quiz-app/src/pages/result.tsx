import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { Layout } from "@/components/layout";
import { Storage, HistoryRecord, Subject } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Zap, RotateCcw, History as HistoryIcon, Target, Trophy, Award } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function ResultPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [location, setLocation] = useLocation();
  const [record, setRecord] = useState<HistoryRecord | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);

  useEffect(() => {
    if (!categoryId) return;
    const sub = Storage.getSubjects().find(s => s.id === categoryId);
    if (!sub) {
      setLocation("/");
      return;
    }
    setSubject(sub);

    // Get the most recent history record for this subject
    const history = Storage.getHistory();
    const latest = history.find(h => h.categoryId === categoryId);
    if (latest) {
      setRecord(latest);
    } else {
      setLocation("/");
    }
  }, [categoryId, setLocation]);

  if (!record || !subject) return null;

  const percentage = Math.round((record.score / record.total) * 100);
  const hasWrongAnswers = record.wrongQuestionIds.length > 0;

  let message = "Cần cố gắng hơn";
  let icon = <Target className="w-12 h-12 text-blue-500 mb-4" />;
  let colorClass = "text-blue-500";
  let progressColor = "bg-blue-500";

  if (percentage === 100) {
    message = "Xuất sắc! Hoàn hảo!";
    icon = <Trophy className="w-16 h-16 text-yellow-500 mb-4" />;
    colorClass = "text-yellow-500";
    progressColor = "bg-yellow-500";
  } else if (percentage >= 80) {
    message = "Rất tốt!";
    icon = <Award className="w-16 h-16 text-green-500 mb-4" />;
    colorClass = "text-green-500";
    progressColor = "bg-green-500";
  } else if (percentage >= 50) {
    message = "Đạt yêu cầu";
    icon = <Target className="w-16 h-16 text-orange-500 mb-4" />;
    colorClass = "text-orange-500";
    progressColor = "bg-orange-500";
  }

  return (
    <Layout title="Kết quả" showBack onBack={() => setLocation("/")}>
      <div className="max-w-2xl mx-auto space-y-8 py-8">
        
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, type: "spring" }}
        >
          <Card className="border-border overflow-hidden bg-card text-center py-10 relative">
            <div className={`absolute top-0 left-0 w-full h-2 ${progressColor}`} />
            <CardContent className="pt-6 pb-2 flex flex-col items-center">
              {icon}
              <h2 className={`text-3xl font-bold mb-2 ${colorClass}`}>{message}</h2>
              <p className="text-muted-foreground mb-8">Bài thi môn {subject.name}</p>
              
              <div className="flex items-end gap-2 mb-6">
                <span className="text-6xl font-black font-mono leading-none">{record.score}</span>
                <span className="text-2xl text-muted-foreground font-mono leading-relaxed">/ {record.total}</span>
              </div>
              
              <div className="w-full max-w-xs space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span>Độ chính xác</span>
                  <span>{percentage}%</span>
                </div>
                <Progress value={percentage} className="h-3" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Button 
            size="lg" 
            variant="outline" 
            className="w-full h-14 text-base"
            onClick={() => setLocation(`/chapters/${categoryId}`)}
          >
            <RotateCcw className="w-5 h-5 mr-2" /> Làm lại
          </Button>

          {hasWrongAnswers ? (
            <Button 
              size="lg" 
              className="w-full h-14 text-base bg-orange-500 hover:bg-orange-600 text-white"
              onClick={() => setLocation(`/practice/${categoryId}`)}
            >
              <Zap className="w-5 h-5 mr-2" /> Học nhanh
            </Button>
          ) : (
            <Button 
              size="lg" 
              className="w-full h-14 text-base"
              onClick={() => setLocation("/")}
            >
              Về trang chủ
            </Button>
          )}

          <Button 
            size="lg" 
            variant="secondary" 
            className="w-full h-14 text-base"
            onClick={() => setLocation(`/history`)}
          >
            <HistoryIcon className="w-5 h-5 mr-2" /> Lịch sử
          </Button>
        </div>

      </div>
    </Layout>
  );
}
