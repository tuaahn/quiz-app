import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Storage, Subject, Question, Chapter } from "@/lib/storage";
import { Zap, Play, Settings as SettingsIcon, QrCode, Loader2, Download } from "lucide-react";
import { DialogFooter } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [stats, setStats] = useState<Record<string, { total: number, weak: number }>>({});
  const [importCode, setImportCode] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<{ subjectName: string; questions: Question[]; chapters: Chapter[] } | null>(null);

  // Practice count dialog
  const [practiceDialogSubject, setPracticeDialogSubject] = useState<Subject | null>(null);
  const [practiceCount, setPracticeCount] = useState(10);
  const [practiceMax, setPracticeMax] = useState(0);

  const loadData = () => {
    Storage.initializeData();
    const subs = Storage.getSubjects();
    setSubjects(subs);

    const questionsDict = Storage.getQuestionsDict();
    const history = Storage.getHistory();
    const newStats: Record<string, { total: number, weak: number }> = {};
    subs.forEach(s => {
      const qCount = questionsDict[s.id]?.length || 0;
      const subjectHistory = history.filter(h => h.categoryId === s.id);
      const wrongIds = new Set<string>();
      subjectHistory.forEach(h => { h.wrongQuestionIds.forEach(id => wrongIds.add(id)); });
      newStats[s.id] = { total: qCount, weak: wrongIds.size };
    });
    setStats(newStats);
  };

  useEffect(() => { loadData(); }, []);

  const handleFetchCode = async () => {
    const code = importCode.trim().toUpperCase();
    if (!code) return;
    setImportLoading(true);
    try {
      const res = await fetch(`/api/share/${code}`);
      if (res.status === 404) { toast({ title: "Không tìm thấy mã", description: "Kiểm tra lại mã chia sẻ", variant: "destructive" }); return; }
      if (res.status === 410) { toast({ title: "Đề thi đã hết hạn", variant: "destructive" }); return; }
      if (!res.ok) throw new Error();
      const data = await res.json();
      setImportPreview({
        subjectName: data.subjectName,
        questions: data.questions as Question[],
        chapters: (data.chapters || []) as Chapter[],
      });
    } catch {
      toast({ title: "Lỗi kết nối", description: "Vui lòng thử lại", variant: "destructive" });
    } finally {
      setImportLoading(false);
    }
  };

  const openPracticeDialog = (subject: Subject) => {
    const history = Storage.getHistory().filter(h => h.categoryId === subject.id);
    const wrongIds = new Set<string>();
    history.forEach(h => h.wrongQuestionIds.forEach(id => wrongIds.add(id)));
    const max = wrongIds.size;
    setPracticeMax(max);
    setPracticeCount(Math.min(10, max));
    setPracticeDialogSubject(subject);
  };

  const startPractice = () => {
    if (!practiceDialogSubject) return;
    import("@/lib/quiz-params").then(({ setQuizParams }) => {
      setQuizParams({ categoryId: practiceDialogSubject.id, count: practiceCount });
      setPracticeDialogSubject(null);
      setLocation(`/practice/${practiceDialogSubject.id}`);
    });
  };

  const handleImportShared = () => {
    if (!importPreview) return;
    const newSubject = Storage.addSubject(importPreview.subjectName);
    const questionsWithNewIds: Question[] = importPreview.questions.map(q => ({ ...q, id: crypto.randomUUID() }));
    Storage.saveQuestions(newSubject.id, questionsWithNewIds);
    if (importPreview.chapters.length > 0) {
      Storage.saveChapters(newSubject.id, importPreview.chapters);
    }
    toast({ title: `Đã nhập "${importPreview.subjectName}"`, description: `${questionsWithNewIds.length} câu hỏi` });
    setImportDialogOpen(false);
    setImportCode("");
    setImportPreview(null);
    loadData();
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold tracking-tight">Môn học của bạn</h2>
          <Dialog open={importDialogOpen} onOpenChange={(o) => { setImportDialogOpen(o); if (!o) { setImportPreview(null); setImportCode(""); } }}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-import-code">
                <QrCode className="w-4 h-4 mr-2" /> Nhập từ mã
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Nhập đề thi từ mã chia sẻ</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Nhập mã (VD: ABC123)"
                    value={importCode}
                    onChange={e => { setImportCode(e.target.value.toUpperCase()); setImportPreview(null); }}
                    onKeyDown={e => e.key === "Enter" && handleFetchCode()}
                    className="font-mono tracking-widest text-lg text-center uppercase"
                    maxLength={8}
                    data-testid="input-share-code"
                  />
                  <Button onClick={handleFetchCode} disabled={importLoading || importCode.trim().length < 4} data-testid="button-fetch-code">
                    {importLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Tìm"}
                  </Button>
                </div>

                {importPreview && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
                    <div>
                      <p className="font-semibold text-lg">{importPreview.subjectName}</p>
                      <div className="flex gap-2 mt-1">
                        <Badge variant="secondary">{importPreview.questions.length} câu hỏi</Badge>
                        {importPreview.chapters.length > 0 && (
                          <Badge variant="outline">{importPreview.chapters.length} chương</Badge>
                        )}
                      </div>
                    </div>
                    <Button className="w-full" onClick={handleImportShared} data-testid="button-confirm-import">
                      <Download className="w-4 h-4 mr-2" /> Nhập vào ứng dụng
                    </Button>
                  </motion.div>
                )}

                <p className="text-xs text-muted-foreground text-center">
                  Nhập mã 6 ký tự được chia sẻ từ người tạo đề
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {subjects.length === 0 ? (
          <div className="text-center py-12 space-y-4">
            <p className="text-muted-foreground">Chưa có môn học nào.</p>
            <Button onClick={() => setLocation("/settings")}>Thêm môn học mới</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((subject, index) => (
              <motion.div
                key={subject.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <Card className="flex flex-col h-full hover-elevate transition-all border-border/50 shadow-sm overflow-hidden">
                  <div className="h-2 w-full bg-gradient-to-r from-primary/80 to-primary opacity-80" />
                  <CardHeader className="flex-1 pb-4">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-xl">{subject.name}</CardTitle>
                      <Button variant="ghost" size="icon" className="h-8 w-8 -mt-2 -mr-2" onClick={() => setLocation(`/manage/${subject.id}`)} data-testid={`button-manage-${subject.id}`}>
                        <SettingsIcon className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                    <CardDescription className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="font-normal">
                        {stats[subject.id]?.total || 0} câu hỏi
                      </Badge>
                      {stats[subject.id]?.weak > 0 && (
                        <Badge variant="destructive" className="font-normal bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20">
                          {stats[subject.id]?.weak} câu yếu
                        </Badge>
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="pt-0 gap-2">
                    <Button
                      className="flex-1"
                      onClick={() => setLocation(`/chapters/${subject.id}`)}
                      disabled={(stats[subject.id]?.total || 0) === 0}
                      data-testid={`button-start-${subject.id}`}
                    >
                      <Play className="w-4 h-4 mr-2" /> Bắt đầu
                    </Button>
                    {stats[subject.id]?.weak > 0 && (
                      <Button
                        variant="secondary"
                        className="flex-1 text-orange-500 bg-orange-500/10 hover:bg-orange-500/20"
                        onClick={() => openPracticeDialog(subject)}
                        data-testid={`button-practice-${subject.id}`}
                      >
                        <Zap className="w-4 h-4 mr-2" /> Luyện nhanh
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Practice count dialog */}
      <Dialog open={!!practiceDialogSubject} onOpenChange={(o) => { if (!o) setPracticeDialogSubject(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Luyện nhanh — {practiceDialogSubject?.name}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-5">
            <p className="text-sm text-muted-foreground text-center">Bạn có <span className="font-semibold text-orange-500">{practiceMax}</span> câu cần luyện. Chọn số câu muốn làm:</p>
            <div className="flex items-center justify-center gap-4">
              <Button variant="outline" size="icon" onClick={() => setPracticeCount(c => Math.max(1, c - 1))} disabled={practiceCount <= 1}>-</Button>
              <Input
                type="number"
                value={practiceCount}
                onChange={e => { const v = parseInt(e.target.value); if (!isNaN(v)) setPracticeCount(Math.max(1, Math.min(practiceMax, v))); }}
                className="w-24 text-center text-xl font-bold"
              />
              <Button variant="outline" size="icon" onClick={() => setPracticeCount(c => Math.min(practiceMax, c + 1))} disabled={practiceCount >= practiceMax}>+</Button>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {[5, 10, 20, 30, 50].map(n => (
                <Button key={n} variant={practiceCount === n ? "default" : "outline"} size="sm" disabled={n > practiceMax} onClick={() => setPracticeCount(n)}>{n}</Button>
              ))}
              <Button variant={practiceCount === practiceMax ? "default" : "outline"} size="sm" onClick={() => setPracticeCount(practiceMax)}>Tất cả ({practiceMax})</Button>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={startPractice} className="w-full text-lg h-12 bg-orange-500 hover:bg-orange-600">
              <Zap className="w-5 h-5 mr-2" /> Bắt đầu luyện ({practiceCount} câu)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
