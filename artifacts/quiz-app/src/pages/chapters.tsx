import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { Layout } from "@/components/layout";
import { Storage, Subject, Chapter, Question } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { setQuizParams } from "@/lib/quiz-params";
import { Layers, ListChecks, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function ChaptersPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [location, setLocation] = useLocation();
  
  const [subject, setSubject] = useState<Subject | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  
  // Dialog state
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [count, setCount] = useState<number>(10);

  useEffect(() => {
    if (!categoryId) return;
    const sub = Storage.getSubjects().find(s => s.id === categoryId);
    if (!sub) {
      setLocation("/");
      return;
    }
    setSubject(sub);
    setChapters(Storage.getChapters(categoryId));
    setQuestions(Storage.getQuestions(categoryId));
  }, [categoryId, setLocation]);

  const openDialog = (chapId: string | null) => {
    setSelectedChapterId(chapId);
    
    // Find available questions for this selection
    const available = chapId === null 
      ? questions.length 
      : questions.filter(q => q.chapterId === chapId).length;
      
    if (available === 0) return;
    
    setCount(Math.min(10, available));
    setShowDialog(true);
  };

  const startQuiz = () => {
    if (!categoryId) return;
    setQuizParams({
      categoryId,
      chapterId: selectedChapterId || undefined,
      count
    });
    setShowDialog(false);
    setLocation(`/quiz/${categoryId}`);
  };

  if (!subject) return null;

  const totalQuestions = questions.length;
  const availableCount = selectedChapterId === null 
    ? totalQuestions 
    : questions.filter(q => q.chapterId === selectedChapterId).length;

  const quickPicks = [5, 10, 20, 30, 50];

  return (
    <Layout title={subject.name} showBack>
      <div className="space-y-6">
        <div className="flex flex-col gap-2 mb-8">
          <h2 className="text-2xl font-bold">Chọn phạm vi ôn tập</h2>
          <p className="text-muted-foreground">Bạn muốn làm bài phần nào?</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card 
            className={`cursor-pointer hover-elevate transition-all border-primary/20 bg-primary/5`}
            onClick={() => openDialog(null)}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-primary" /> Tất cả chương
              </CardTitle>
              <CardDescription>
                <Badge variant="secondary" className="mt-2">{totalQuestions} câu hỏi</Badge>
              </CardDescription>
            </CardHeader>
          </Card>

          {chapters.map(chapter => {
            const qCount = questions.filter(q => q.chapterId === chapter.id).length;
            return (
              <Card 
                key={chapter.id}
                className={`cursor-pointer hover-elevate transition-all ${qCount === 0 ? 'opacity-50 pointer-events-none grayscale' : ''}`}
                onClick={() => qCount > 0 && openDialog(chapter.id)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <ListChecks className="w-5 h-5 text-muted-foreground" /> {chapter.name}
                  </CardTitle>
                  <CardDescription>
                    <Badge variant="outline" className="mt-2">{qCount} câu hỏi</Badge>
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Số lượng câu hỏi</DialogTitle>
            </DialogHeader>
            <div className="py-6 space-y-6">
              <div className="flex items-center justify-center gap-4">
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setCount(Math.max(1, count - 1))}
                  disabled={count <= 1}
                >-</Button>
                <Input 
                  type="number" 
                  value={count} 
                  onChange={e => {
                    const v = parseInt(e.target.value);
                    if (!isNaN(v)) {
                      setCount(Math.max(1, Math.min(availableCount, v)));
                    }
                  }}
                  className="w-24 text-center text-xl font-bold"
                />
                <Button 
                  variant="outline" 
                  size="icon" 
                  onClick={() => setCount(Math.min(availableCount, count + 1))}
                  disabled={count >= availableCount}
                >+</Button>
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {quickPicks.map(n => (
                  <Button 
                    key={n} 
                    variant={count === n ? "default" : "outline"} 
                    size="sm"
                    disabled={n > availableCount}
                    onClick={() => setCount(n)}
                  >
                    {n}
                  </Button>
                ))}
                <Button 
                  variant={count === availableCount ? "default" : "outline"} 
                  size="sm"
                  onClick={() => setCount(availableCount)}
                >
                  Tất cả ({availableCount})
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={startQuiz} className="w-full text-lg h-12">
                <Play className="w-5 h-5 mr-2" /> Bắt đầu ({count} câu)
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </Layout>
  );
}
