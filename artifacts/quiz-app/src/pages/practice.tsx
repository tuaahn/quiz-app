import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { Layout } from "@/components/layout";
import { Storage, Question, Subject, Passage } from "@/lib/storage";
import { getQuizParams, clearQuizParams } from "@/lib/quiz-params";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Bookmark, BookmarkCheck, ArrowLeft, ArrowRight, CheckCircle2, XCircle, Zap, Pencil } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

// Fisher-Yates shuffle
function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type QuizQuestion = Question & {
  shuffledOptions: Array<{ id: "A"|"B"|"C"|"D", text: string, originalId: "A"|"B"|"C"|"D" }>;
};

type AnswerState = {
  selectedOptionId: "A"|"B"|"C"|"D" | null;
  isCorrect: boolean;
};

export default function PracticePage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [subject, setSubject] = useState<Subject | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [passages, setPassages] = useState<Passage[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [bookmarked, setBookmarked] = useState<Record<string, boolean>>({});
  const [passageExpanded, setPassageExpanded] = useState(true);;

  // Edit dialog state
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editQuestion, setEditQuestion] = useState("");
  const [editA, setEditA] = useState("");
  const [editB, setEditB] = useState("");
  const [editC, setEditC] = useState("");
  const [editD, setEditD] = useState("");
  const [editCorrect, setEditCorrect] = useState<"A"|"B"|"C"|"D">("A");
  const [editExplanation, setEditExplanation] = useState("");

  useEffect(() => {
    if (!categoryId) return;
    
    const sub = Storage.getSubjects().find(s => s.id === categoryId);
    if (!sub) {
      setLocation("/");
      return;
    }
    setSubject(sub);

    // Get wrong questions from history
    const history = Storage.getHistory().filter(h => h.categoryId === categoryId);
    const wrongIds = new Set<string>();
    history.forEach(h => h.wrongQuestionIds.forEach(id => wrongIds.add(id)));

    if (wrongIds.size === 0) {
      return; // Handled in render
    }

    const allQ = Storage.getQuestions(categoryId);
    let practiceQs = allQ.filter(q => wrongIds.has(q.id));

    // Respect count from quiz-params (set by home page practice dialog)
    const qp = getQuizParams();
    if (qp && qp.categoryId === categoryId && qp.count > 0) {
      practiceQs = shuffle(practiceQs).slice(0, qp.count);
      clearQuizParams();
    }

    // Shuffle and format
    const preparedQs: QuizQuestion[] = shuffle(practiceQs).map(q => {
      const opts = [
        { id: "A" as const, text: q.A, originalId: "A" as const },
        { id: "B" as const, text: q.B, originalId: "B" as const },
        { id: "C" as const, text: q.C, originalId: "C" as const },
        { id: "D" as const, text: q.D, originalId: "D" as const },
      ];
      const shuffledOpts = shuffle(opts);
      const finalOpts = shuffledOpts.map((o, i) => ({
        ...o,
        id: ["A","B","C","D"][i] as "A"|"B"|"C"|"D"
      }));
      return { ...q, shuffledOptions: finalOpts };
    });

    setQuestions(preparedQs);
    setPassages(Storage.getPassages(categoryId));

    // Bookmarks
    const bms = Storage.getBookmarks();
    const bmMap: Record<string, boolean> = {};
    bms.forEach(b => {
      if (b.categoryId === categoryId) bmMap[b.questionId] = true;
    });
    setBookmarked(bmMap);

  }, [categoryId, setLocation]);

  if (!subject) return null;

  if (questions.length === 0) {
    return (
      <Layout title="Học nhanh" showBack>
        <div className="text-center py-20 flex flex-col items-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Không có câu yếu!</h2>
          <p className="text-muted-foreground mb-8">Bạn đã trả lời đúng tất cả các câu hỏi trong lịch sử. Hãy thử sức với các bài thi mới nhé.</p>
          <Button onClick={() => setLocation(`/chapters/${categoryId}`)} size="lg" className="w-full">
            Làm bài mới
          </Button>
        </div>
      </Layout>
    );
  }

  const currentQ = questions[currentIndex];
  const currentAnswer = answers[currentQ.id];
  const hasAnswered = !!currentAnswer;
  const isBookmarked = bookmarked[currentQ.id];

  const handleSelect = (optionId: "A"|"B"|"C"|"D") => {
    if (hasAnswered) return;
    
    const selectedOpt = currentQ.shuffledOptions.find(o => o.id === optionId);
    if (!selectedOpt) return;
    
    const isCorrect = selectedOpt.originalId === currentQ.correctAnswer;
    setAnswers(prev => ({
      ...prev,
      [currentQ.id]: { selectedOptionId: optionId, isCorrect }
    }));
  };

  const toggleBookmark = () => {
    const isAdded = Storage.toggleBookmark(categoryId!, currentQ.id);
    setBookmarked(prev => ({ ...prev, [currentQ.id]: isAdded }));
  };

  const openEditDialog = () => {
    setEditQuestion(currentQ.question);
    setEditA(currentQ.A);
    setEditB(currentQ.B);
    setEditC(currentQ.C);
    setEditD(currentQ.D);
    setEditCorrect(currentQ.correctAnswer);
    setEditExplanation(currentQ.explanation || "");
    setShowEditDialog(true);
  };

  const handleSaveEdit = () => {
    const updated: Question = {
      ...currentQ,
      question: editQuestion.trim(),
      A: editA.trim(),
      B: editB.trim(),
      C: editC.trim(),
      D: editD.trim(),
      correctAnswer: editCorrect,
      explanation: editExplanation.trim(),
    };

    // Save to localStorage
    const allQuestions = Storage.getQuestions(categoryId!);
    const newList = allQuestions.map(q => q.id === updated.id ? updated : q);
    Storage.saveQuestions(categoryId!, newList);

    // Update in-memory questions state so the change is visible immediately
    setQuestions(prev => prev.map(q => {
      if (q.id !== updated.id) return q;
      const optMap: Record<string, string> = { A: updated.A, B: updated.B, C: updated.C, D: updated.D };
      const newShuffled = q.shuffledOptions.map(o => ({
        ...o,
        text: optMap[o.originalId],
      }));
      return { ...updated, shuffledOptions: newShuffled };
    }));

    setShowEditDialog(false);
    toast({ title: "Đã lưu thay đổi", description: "Câu hỏi đã được cập nhật." });
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      finishQuiz();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const finishQuiz = () => {
    let score = 0;
    const wrongIds: string[] = [];
    
    questions.forEach(q => {
      const ans = answers[q.id];
      if (ans && ans.isCorrect) {
        score++;
      } else {
        wrongIds.push(q.id);
      }
    });

    Storage.addHistory({
      categoryId: categoryId!,
      categoryName: subject.name,
      score,
      total: questions.length,
      wrongQuestionIds: wrongIds,
      isPractice: true
    });

    setLocation(`/result/${categoryId}`);
  };

  const headerActions = (
    <div className="flex items-center gap-2">
      <Badge className="hidden md:inline-flex bg-orange-500 hover:bg-orange-500">
        <Zap className="w-3 h-3 mr-1" /> Luyện nhanh
      </Badge>
      <div className="text-sm font-medium w-16 text-right text-orange-500">
        {currentIndex + 1} / {questions.length}
      </div>
    </div>
  );

  return (
    <Layout title={subject.name} showBack actions={headerActions}>
      <div className="flex flex-col h-full max-w-3xl mx-auto">
        <Progress value={((currentIndex) / questions.length) * 100} className="h-1 mb-8 [&>div]:bg-orange-500 bg-orange-500/20" />
        
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentQ.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col"
          >
            {currentQ.passageId && (() => {
              const passage = passages.find(p => p.id === currentQ.passageId);
              if (!passage) return null;
              return (
                <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/5 overflow-hidden">
                  <button
                    onClick={() => setPassageExpanded(v => !v)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-left"
                  >
                    <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">📄 {passage.title}</span>
                    <span className="text-xs text-muted-foreground">{passageExpanded ? "Thu gọn ▲" : "Xem ▼"}</span>
                  </button>
                  {passageExpanded && (
                    <div className="px-4 pb-4">
                      <p className="text-sm text-foreground/80 whitespace-pre-wrap leading-relaxed">{passage.text}</p>
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="mb-6 relative">
              <div className="absolute -top-2 right-0 flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={openEditDialog}
                  className="h-9 w-9 text-muted-foreground hover:text-orange-500"
                  title="Sửa câu hỏi"
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={toggleBookmark}
                  className={`h-9 w-9 ${isBookmarked ? 'text-orange-500' : 'text-muted-foreground'}`}
                >
                  {isBookmarked ? <BookmarkCheck className="w-6 h-6 fill-current" /> : <Bookmark className="w-6 h-6" />}
                </Button>
              </div>
              <h2 className="text-xl md:text-2xl font-bold pr-20 whitespace-pre-wrap leading-relaxed">
                {currentQ.question}
              </h2>
            </div>

            <div className="space-y-3 mb-8">
              {currentQ.shuffledOptions.map(opt => {
                const isSelected = currentAnswer?.selectedOptionId === opt.id;
                const isCorrectOption = opt.originalId === currentQ.correctAnswer;
                
                let btnStyle = "bg-card border-border hover:bg-muted/50 hover:border-orange-500/50 text-foreground";
                
                if (hasAnswered) {
                  if (isCorrectOption) {
                    btnStyle = "bg-green-500/10 border-green-500/50 text-green-700 dark:text-green-400 font-medium";
                  } else if (isSelected) {
                    btnStyle = "bg-destructive/10 border-destructive/50 text-destructive font-medium";
                  } else {
                    btnStyle = "bg-card border-border opacity-50";
                  }
                }

                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelect(opt.id)}
                    disabled={hasAnswered}
                    className={`w-full text-left p-4 md:p-5 rounded-xl border-2 transition-all flex items-start gap-3 ${btnStyle}`}
                  >
                    <span className="font-bold shrink-0 mt-0.5">{opt.id}.</span>
                    <span className="flex-1">{opt.text}</span>
                    
                    {hasAnswered && isCorrectOption && <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />}
                    {hasAnswered && isSelected && !isCorrectOption && <XCircle className="w-5 h-5 text-destructive shrink-0" />}
                  </button>
                );
              })}
            </div>

            {hasAnswered && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-xl border ${currentAnswer.isCorrect ? 'bg-green-500/10 border-green-500/20' : 'bg-destructive/10 border-destructive/20'} mb-8`}
              >
                <h3 className={`font-bold flex items-center gap-2 mb-2 ${currentAnswer.isCorrect ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}>
                  {currentAnswer.isCorrect ? "Chính xác!" : "Chưa chính xác"}
                </h3>
                {currentQ.explanation ? (
                  <p className="text-sm text-foreground/80">{currentQ.explanation}</p>
                ) : (
                  <p className="text-sm text-foreground/60 italic">Không có giải thích cho câu hỏi này.</p>
                )}
              </motion.div>
            )}

            <div className="mt-auto pt-4 flex gap-4">
              <Button 
                variant="outline" 
                size="lg" 
                onClick={handlePrev} 
                disabled={currentIndex === 0}
                className="flex-1"
              >
                <ArrowLeft className="w-5 h-5 mr-2" /> Câu trước
              </Button>
              
              <Button 
                size="lg" 
                onClick={handleNext} 
                disabled={!hasAnswered}
                className="flex-[2] text-lg bg-orange-500 hover:bg-orange-600 text-white border-none"
              >
                {currentIndex === questions.length - 1 ? "Xem kết quả" : "Câu tiếp theo"} <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Quick Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-4 h-4" /> Sửa câu hỏi
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Câu hỏi</Label>
              <Textarea
                value={editQuestion}
                onChange={e => setEditQuestion(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>

            {(["A", "B", "C", "D"] as const).map(letter => (
              <div key={letter} className="space-y-1.5">
                <Label>Đáp án {letter}</Label>
                <Input
                  value={letter === "A" ? editA : letter === "B" ? editB : letter === "C" ? editC : editD}
                  onChange={e => {
                    if (letter === "A") setEditA(e.target.value);
                    else if (letter === "B") setEditB(e.target.value);
                    else if (letter === "C") setEditC(e.target.value);
                    else setEditD(e.target.value);
                  }}
                />
              </div>
            ))}

            <div className="space-y-2">
              <Label>Đáp án đúng</Label>
              <RadioGroup
                value={editCorrect}
                onValueChange={v => setEditCorrect(v as "A"|"B"|"C"|"D")}
                className="flex gap-4"
              >
                {(["A", "B", "C", "D"] as const).map(letter => (
                  <div key={letter} className="flex items-center gap-1.5">
                    <RadioGroupItem value={letter} id={`edit-correct-${letter}`} />
                    <Label htmlFor={`edit-correct-${letter}`} className="cursor-pointer font-bold">{letter}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <div className="space-y-1.5">
              <Label>Giải thích (tuỳ chọn)</Label>
              <Textarea
                value={editExplanation}
                onChange={e => setEditExplanation(e.target.value)}
                rows={2}
                className="resize-none"
                placeholder="Nhập giải thích cho đáp án đúng..."
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowEditDialog(false)}>
              Huỷ
            </Button>
            <Button className="flex-1" onClick={handleSaveEdit}>
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
