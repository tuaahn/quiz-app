import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Storage, Bookmark, Question, Subject } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Bookmark as BookmarkIcon, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [questions, setQuestions] = useState<Record<string, Question>>({});
  const [subjects, setSubjects] = useState<Record<string, string>>({});
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const bms = Storage.getBookmarks();
    setBookmarks(bms);

    const subs = Storage.getSubjects();
    const subsMap = subs.reduce((acc, s) => ({ ...acc, [s.id]: s.name }), {});
    setSubjects(subsMap);

    const qDict = Storage.getQuestionsDict();
    const qMap: Record<string, Question> = {};
    bms.forEach(b => {
      const qList = qDict[b.categoryId] || [];
      const q = qList.find(q => q.id === b.questionId);
      if (q) qMap[b.questionId] = q;
    });
    setQuestions(qMap);
  };

  const removeBookmark = (categoryId: string, questionId: string) => {
    Storage.toggleBookmark(categoryId, questionId);
    loadData();
    toast({ title: "Đã xóa đánh dấu" });
  };

  const clearAll = () => {
    if (confirm("Bạn có chắc muốn xóa tất cả câu hỏi đã đánh dấu?")) {
      Storage.clearBookmarks();
      loadData();
    }
  };

  // Group by category
  const grouped = bookmarks.reduce((acc, b) => {
    if (!acc[b.categoryId]) acc[b.categoryId] = [];
    acc[b.categoryId].push(b);
    return acc;
  }, {} as Record<string, Bookmark[]>);

  return (
    <Layout title="Câu hỏi đã lưu" showBack>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground">Tổng số: {bookmarks.length} câu</p>
          {bookmarks.length > 0 && (
            <Button variant="outline" size="sm" onClick={clearAll} className="text-destructive">
              <Trash2 className="w-4 h-4 mr-2" /> Xóa tất cả
            </Button>
          )}
        </div>

        {bookmarks.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center">
            <BookmarkIcon className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-medium">Chưa có câu hỏi nào</h3>
            <p className="text-muted-foreground text-sm mt-1">Đánh dấu câu hỏi khó trong quá trình làm bài để xem lại tại đây.</p>
          </div>
        ) : (
          Object.entries(grouped).map(([categoryId, bms]) => (
            <div key={categoryId} className="space-y-4">
              <h3 className="font-bold text-lg sticky top-14 bg-background/95 py-2 z-10 text-primary border-b border-border/50">
                {subjects[categoryId] || "Không xác định"}
              </h3>
              <div className="space-y-4">
                {bms.map(b => {
                  const q = questions[b.questionId];
                  if (!q) return null;
                  return (
                    <div key={b.questionId} className="bg-card border border-border rounded-xl p-4 md:p-5 relative group">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="absolute top-2 right-2 text-primary hover:text-destructive hover:bg-destructive/10"
                        onClick={() => removeBookmark(b.categoryId, b.questionId)}
                      >
                        <BookmarkIcon className="w-4 h-4 fill-current" />
                      </Button>
                      
                      <p className="font-medium pr-8 mb-4 text-foreground/90 whitespace-pre-wrap">{q.question}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
                        {(["A", "B", "C", "D"] as const).map(opt => (
                          <div 
                            key={opt} 
                            className={`p-3 rounded-lg text-sm border ${
                              q.correctAnswer === opt 
                                ? 'bg-green-500/10 border-green-500/30 text-green-700 dark:text-green-400 font-medium' 
                                : 'bg-muted/30 border-transparent text-muted-foreground'
                            }`}
                          >
                            <span className="font-bold mr-2">{opt}.</span> {q[opt]}
                          </div>
                        ))}
                      </div>

                      {q.explanation && (
                        <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/10 text-sm">
                          <span className="font-semibold text-primary block mb-1">Giải thích:</span>
                          <span className="text-foreground/80">{q.explanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}
