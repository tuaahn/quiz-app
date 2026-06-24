import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useParams } from "wouter";
import { Layout } from "@/components/layout";
import { Storage, Subject, Question, Chapter, Passage } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Trash2, Plus, Download, Upload, Edit2, Check, X, Share2, Copy, Loader2, ImageIcon, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { pdfToImages } from "@/lib/pdf-to-images";

export default function ManagePage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [subject, setSubject] = useState<Subject | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [passages, setPassages] = useState<Passage[]>([]);
  
  const [activeTab, setActiveTab] = useState("list");
  const [filterChapter, setFilterChapter] = useState<string>("all");

  // Question Form
  const [qText, setQText] = useState("");
  const [qA, setQA] = useState("");
  const [qB, setQB] = useState("");
  const [qC, setQC] = useState("");
  const [qD, setQD] = useState("");
  const [qCorrect, setQCorrect] = useState<"A"|"B"|"C"|"D">("A");
  const [qExplanation, setQExplanation] = useState("");
  const [qChapter, setQChapter] = useState<string>("none");

  // Chapter management
  const [newChapter, setNewChapter] = useState("");
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [editChapterName, setEditChapterName] = useState("");

  // Passage management state
  const [newPassageTitle, setNewPassageTitle] = useState("");
  const [newPassageText, setNewPassageText] = useState("");
  const [editingPassage, setEditingPassage] = useState<Passage | null>(null);
  const [editPassageTitle, setEditPassageTitle] = useState("");
  const [editPassageText, setEditPassageText] = useState("");

  // Question passage assignment (add form)
  const [qPassage, setQPassage] = useState<string>("none");

  // Question edit dialog
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [eqText, setEqText] = useState("");
  const [eqA, setEqA] = useState("");
  const [eqB, setEqB] = useState("");
  const [eqC, setEqC] = useState("");
  const [eqD, setEqD] = useState("");
  const [eqCorrect, setEqCorrect] = useState<"A"|"B"|"C"|"D">("A");
  const [eqExplanation, setEqExplanation] = useState("");
  const [eqChapter, setEqChapter] = useState<string>("none");
  const [eqPassage, setEqPassage] = useState<string>("none");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importChapterId, setImportChapterId] = useState<string>("none");

  // Share state
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareCode, setShareCode] = useState("");
  const [isSharing, setIsSharing] = useState(false);

  // OCR state
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [ocrDialogOpen, setOcrDialogOpen] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState("");
  const [ocrQuestions, setOcrQuestions] = useState<Question[]>([]);
  const [ocrChapterId, setOcrChapterId] = useState<string>("none");
  const [ocrPreviewUrl, setOcrPreviewUrl] = useState<string>("");
  const [ocrProgress, setOcrProgress] = useState<{ current: number; total: number; stage: string } | null>(null);

  const sendImageToOcr = useCallback(async (base64: string, mimeType: string): Promise<Question[]> => {
    const res = await fetch("/api/ocr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: base64, mimeType }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Lỗi không xác định");
    return (data.questions as Omit<Question, "id">[]).map(q => ({
      ...q,
      id: crypto.randomUUID(),
    }));
  }, []);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];
    if (imageInputRef.current) imageInputRef.current.value = "";

    setOcrQuestions([]);
    setOcrError("");
    setOcrProgress(null);
    setOcrLoading(true);
    setOcrDialogOpen(true);

    try {
      if (file.type === "application/pdf") {
        setOcrPreviewUrl("");
        // PDF: render pages then OCR each
        setOcrProgress({ current: 0, total: 0, stage: "Đang đọc file PDF..." });
        let pages: Awaited<ReturnType<typeof pdfToImages>> = [];
        try {
          pages = await pdfToImages(file, (cur, tot) => {
            setOcrProgress({ current: cur, total: tot, stage: `Đang render trang ${cur}/${tot}...` });
          });
        } catch {
          setOcrError("Không thể đọc file PDF. Vui lòng kiểm tra lại file.");
          return;
        }

        if (pages.length === 0) {
          setOcrError("PDF không có trang nào.");
          return;
        }

        // Set preview to first page
        const firstPageBlob = await (await fetch(`data:image/png;base64,${pages[0].base64}`)).blob();
        setOcrPreviewUrl(URL.createObjectURL(firstPageBlob));

        const allQuestions: Question[] = [];
        for (const page of pages) {
          setOcrProgress({ current: page.pageNumber, total: pages.length, stage: `AI đang đọc trang ${page.pageNumber}/${pages.length}...` });
          try {
            const qs = await sendImageToOcr(page.base64, "image/png");
            allQuestions.push(...qs);
          } catch {
            // Skip failed pages silently, don't abort whole operation
          }
        }

        setOcrQuestions(allQuestions);
        if (allQuestions.length === 0) {
          setOcrError("AI không tìm thấy câu hỏi trắc nghiệm nào trong file PDF.");
        }
      } else {
        // Single image
        const previewUrl = URL.createObjectURL(file);
        setOcrPreviewUrl(previewUrl);
        setOcrProgress({ current: 1, total: 1, stage: "AI đang đọc ảnh..." });

        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(",")[1]);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        const qs = await sendImageToOcr(base64, file.type);
        setOcrQuestions(qs);
        if (qs.length === 0) {
          setOcrError("AI không tìm thấy câu hỏi trắc nghiệm nào trong ảnh.");
        }
      }
    } catch (err) {
      setOcrError(err instanceof Error ? err.message : "Không thể kết nối đến server. Vui lòng thử lại.");
    } finally {
      setOcrLoading(false);
      setOcrProgress(null);
    }
  };

  const handleOcrImport = () => {
    if (!categoryId || ocrQuestions.length === 0) return;
    const assignChapter = ocrChapterId === "none" ? undefined : ocrChapterId;
    const withChapter = ocrQuestions.map(q => ({ ...q, chapterId: assignChapter }));
    const updated = [...withChapter, ...questions];
    Storage.saveQuestions(categoryId, updated);
    setQuestions(updated);
    const chapterLabel = assignChapter ? ` vào chương "${chapters.find(c => c.id === assignChapter)?.name}"` : "";
    toast({ title: `Đã nhập ${withChapter.length} câu hỏi${chapterLabel}` });
    setOcrDialogOpen(false);
    setOcrQuestions([]);
    URL.revokeObjectURL(ocrPreviewUrl);
    setOcrPreviewUrl("");
  };

  const handleShare = async () => {
    if (!subject || questions.length === 0) return;
    setIsSharing(true);
    setShareCode("");
    setShareDialogOpen(true);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectName: subject.name,
          questions,
          chapters,
        }),
      });
      if (!res.ok) throw new Error("Lỗi server");
      const data = await res.json();
      setShareCode(data.accessCode);
    } catch {
      toast({ title: "Không thể chia sẻ", description: "Vui lòng thử lại", variant: "destructive" });
      setShareDialogOpen(false);
    } finally {
      setIsSharing(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(shareCode);
    toast({ title: "Đã sao chép mã!" });
  };

  useEffect(() => {
    if (!categoryId) return;
    const subs = Storage.getSubjects();
    const sub = subs.find(s => s.id === categoryId);
    if (!sub) {
      setLocation("/");
      return;
    }
    setSubject(sub);
    setQuestions(Storage.getQuestions(categoryId));
    setChapters(Storage.getChapters(categoryId));
    setPassages(Storage.getPassages(categoryId));
  }, [categoryId, setLocation]);

  const handleSaveQuestion = () => {
    if (!categoryId || !qText.trim() || !qA.trim() || !qB.trim() || !qC.trim() || !qD.trim()) {
      toast({ title: "Vui lòng nhập đầy đủ thông tin", variant: "destructive" });
      return;
    }

    const newQ: Question = {
      id: crypto.randomUUID(),
      question: qText.trim(),
      A: qA.trim(),
      B: qB.trim(),
      C: qC.trim(),
      D: qD.trim(),
      correctAnswer: qCorrect,
      explanation: qExplanation.trim(),
      chapterId: qChapter === "none" ? undefined : qChapter,
      passageId: qPassage === "none" ? undefined : qPassage,
    };

    const updated = [newQ, ...questions];
    Storage.saveQuestions(categoryId, updated);
    setQuestions(updated);
    
    // Reset form
    setQText(""); setQA(""); setQB(""); setQC(""); setQD(""); setQExplanation("");
    toast({ title: "Đã thêm câu hỏi mới" });
    setActiveTab("list");
  };

  const handleDeleteQuestion = (id: string) => {
    if (!categoryId || !confirm("Xóa câu hỏi này?")) return;
    const updated = questions.filter(q => q.id !== id);
    Storage.saveQuestions(categoryId, updated);
    setQuestions(updated);
    toast({ title: "Đã xóa câu hỏi" });
  };

  const openEditQuestion = (q: Question) => {
    setEditingQuestion(q);
    setEqText(q.question);
    setEqA(q.A);
    setEqB(q.B);
    setEqC(q.C);
    setEqD(q.D);
    setEqCorrect(q.correctAnswer);
    setEqExplanation(q.explanation || "");
    setEqChapter(q.chapterId || "none");
    setEqPassage(q.passageId || "none");
  };

  const handleSaveEditQuestion = () => {
    if (!categoryId || !editingQuestion) return;
    if (!eqText.trim() || !eqA.trim() || !eqB.trim() || !eqC.trim() || !eqD.trim()) {
      toast({ title: "Vui lòng nhập đầy đủ thông tin", variant: "destructive" });
      return;
    }
    const updated: Question = {
      ...editingQuestion,
      question: eqText.trim(),
      A: eqA.trim(),
      B: eqB.trim(),
      C: eqC.trim(),
      D: eqD.trim(),
      correctAnswer: eqCorrect,
      explanation: eqExplanation.trim(),
      chapterId: eqChapter === "none" ? undefined : eqChapter,
      passageId: eqPassage === "none" ? undefined : eqPassage,
    };
    const newList = questions.map(q => q.id === updated.id ? updated : q);
    Storage.saveQuestions(categoryId, newList);
    setQuestions(newList);
    setEditingQuestion(null);
    toast({ title: "Đã lưu thay đổi" });
  };

  const handleAddChapter = () => {
    if (!categoryId || !newChapter.trim()) return;
    const added: Chapter = { id: crypto.randomUUID(), name: newChapter.trim() };
    const updated = [...chapters, added];
    Storage.saveChapters(categoryId, updated);
    setChapters(updated);
    setNewChapter("");
    toast({ title: "Đã thêm chương mới" });
  };

  const handleRenameChapter = () => {
    if (!categoryId || !editingChapterId || !editChapterName.trim()) return;
    const updated = chapters.map(c => c.id === editingChapterId ? { ...c, name: editChapterName.trim() } : c);
    Storage.saveChapters(categoryId, updated);
    setChapters(updated);
    setEditingChapterId(null);
    toast({ title: "Đã đổi tên chương" });
  };

  const handleAddPassage = () => {
    if (!categoryId || !newPassageTitle.trim() || !newPassageText.trim()) {
      toast({ title: "Vui lòng nhập tiêu đề và nội dung đoạn văn", variant: "destructive" });
      return;
    }
    const added: Passage = { id: crypto.randomUUID(), title: newPassageTitle.trim(), text: newPassageText.trim() };
    const updated = [...passages, added];
    Storage.savePassages(categoryId, updated);
    setPassages(updated);
    setNewPassageTitle("");
    setNewPassageText("");
    toast({ title: "Đã thêm đoạn văn" });
  };

  const handleSaveEditPassage = () => {
    if (!categoryId || !editingPassage) return;
    if (!editPassageTitle.trim() || !editPassageText.trim()) {
      toast({ title: "Vui lòng nhập đầy đủ thông tin", variant: "destructive" });
      return;
    }
    const updated = passages.map(p => p.id === editingPassage.id
      ? { ...p, title: editPassageTitle.trim(), text: editPassageText.trim() }
      : p
    );
    Storage.savePassages(categoryId, updated);
    setPassages(updated);
    setEditingPassage(null);
    toast({ title: "Đã lưu đoạn văn" });
  };

  const handleDeletePassage = (id: string) => {
    if (!categoryId || !confirm("Xóa đoạn văn này? Các câu hỏi liên kết sẽ mất đoạn văn.")) return;
    const updated = passages.filter(p => p.id !== id);
    Storage.savePassages(categoryId, updated);
    setPassages(updated);
    // Unlink questions that referenced this passage
    const unlinked = questions.map(q => q.passageId === id ? { ...q, passageId: undefined } : q);
    Storage.saveQuestions(categoryId, unlinked);
    setQuestions(unlinked);
    toast({ title: "Đã xóa đoạn văn" });
  };

  const handleDeleteChapter = (id: string) => {
    if (!categoryId || !confirm("Xóa chương này? Các câu hỏi thuộc chương sẽ mất liên kết chương.")) return;
    const updated = chapters.filter(c => c.id !== id);
    Storage.saveChapters(categoryId, updated);
    setChapters(updated);
    
    // Unlink questions
    const updatedQs = questions.map(q => q.chapterId === id ? { ...q, chapterId: undefined } : q);
    Storage.saveQuestions(categoryId, updatedQs);
    setQuestions(updatedQs);
    
    toast({ title: "Đã xóa chương" });
  };

  const handleExport = () => {
    if (!subject) return;
    const exportData = passages.length > 0
      ? { questions, passages }
      : questions;
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cau-hoi-${subject.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!categoryId || !e.target.files?.[0]) return;
    const file = e.target.files[0];
    const assignChapter = importChapterId === "none" ? undefined : importChapterId;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const raw = JSON.parse(event.target?.result as string);

        // Support both { questions, passages } object and flat array
        const isObjectFormat = !Array.isArray(raw) && raw !== null && typeof raw === "object" && Array.isArray(raw.questions);
        const itemList: unknown[] = isObjectFormat ? raw.questions : (Array.isArray(raw) ? raw : []);
        const importedPassages: Passage[] = isObjectFormat && Array.isArray(raw.passages) ? raw.passages : [];

        if (itemList.length === 0) throw new Error("File JSON không có câu hỏi hợp lệ.");

        // Merge passages — avoid duplicates by id
        let updatedPassages = [...passages];
        const existingPassageIds = new Set(updatedPassages.map(p => p.id));
        // Also build a map for inline passageTitle → passage
        const passageTitleMap: Record<string, string> = {}; // title → id

        // First handle explicit passages array
        for (const p of importedPassages) {
          if (p.id && p.title && p.text) {
            if (!existingPassageIds.has(p.id)) {
              updatedPassages.push(p);
              existingPassageIds.add(p.id);
            }
            passageTitleMap[p.title] = p.id;
          }
        }

        let imported = 0;
        const newQs: Question[] = [];

        for (const item of itemList as Record<string, unknown>[]) {
          if (item.question && item.A && item.B && item.C && item.D && ["A","B","C","D"].includes(item.correctAnswer as string)) {
            // Handle inline passageTitle / passageText
            let resolvedPassageId: string | undefined = undefined;
            if (item.passageTitle && item.passageText) {
              const title = item.passageTitle as string;
              if (passageTitleMap[title]) {
                resolvedPassageId = passageTitleMap[title];
              } else {
                const newP: Passage = { id: crypto.randomUUID(), title, text: item.passageText as string };
                updatedPassages.push(newP);
                existingPassageIds.add(newP.id);
                passageTitleMap[title] = newP.id;
                resolvedPassageId = newP.id;
              }
            } else if (item.passageId) {
              // passageId reference — only use if that passage exists
              const pid = item.passageId as string;
              if (existingPassageIds.has(pid)) resolvedPassageId = pid;
            }

            newQs.push({
              id: crypto.randomUUID(),
              question: item.question as string,
              A: item.A as string,
              B: item.B as string,
              C: item.C as string,
              D: item.D as string,
              correctAnswer: item.correctAnswer as "A"|"B"|"C"|"D",
              explanation: (item.explanation as string) || "",
              chapterId: assignChapter ?? ((item.chapterId as string) || undefined),
              passageId: resolvedPassageId,
            });
            imported++;
          }
        }

        if (imported > 0) {
          const updatedQs = [...newQs, ...questions];
          Storage.saveQuestions(categoryId, updatedQs);
          setQuestions(updatedQs);
          if (updatedPassages.length !== passages.length) {
            Storage.savePassages(categoryId, updatedPassages);
            setPassages(updatedPassages);
          }
          const chapterLabel = assignChapter
            ? `vào chương "${chapters.find(c => c.id === assignChapter)?.name}"`
            : "";
          const passageCount = updatedPassages.length - passages.length;
          toast({ title: `Đã nhập ${imported} câu hỏi ${chapterLabel}${passageCount > 0 ? `, ${passageCount} đoạn văn` : ""}` });
        } else {
          toast({ title: "Không tìm thấy câu hỏi hợp lệ trong file", variant: "destructive" });
        }
      } catch (err) {
        toast({ title: "Lỗi đọc file JSON", description: String(err), variant: "destructive" });
      }
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file);
  };

  const downloadSample = () => {
    const sample = {
      questions: [
        {
          question: "Câu hỏi không có đoạn văn?",
          A: "Đáp án A",
          B: "Đáp án B",
          C: "Đáp án C",
          D: "Đáp án D",
          correctAnswer: "A",
          explanation: "Giải thích đáp án"
        },
        {
          question: "Câu hỏi 1 thuộc đoạn văn (dùng passageTitle + passageText)?",
          A: "Đáp án A",
          B: "Đáp án B",
          C: "Đáp án C",
          D: "Đáp án D",
          correctAnswer: "B",
          explanation: "Giải thích",
          passageTitle: "Đoạn văn về mùa xuân",
          passageText: "Mùa xuân là mùa đầu tiên trong năm, thời tiết ấm áp và cây cối đâm chồi nảy lộc..."
        },
        {
          question: "Câu hỏi 2 cùng đoạn văn (dùng chung passageTitle)?",
          A: "Đáp án A",
          B: "Đáp án B",
          C: "Đáp án C",
          D: "Đáp án D",
          correctAnswer: "C",
          explanation: "Giải thích",
          passageTitle: "Đoạn văn về mùa xuân"
        }
      ],
      passages: []
    };
    const blob = new Blob([JSON.stringify(sample, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mau-cau-hoi.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredQuestions = filterChapter === "all" 
    ? questions 
    : filterChapter === "none"
      ? questions.filter(q => !q.chapterId)
      : questions.filter(q => q.chapterId === filterChapter);

  if (!subject) return null;

  return (
    <Layout title={`Quản lý: ${subject.name}`} showBack>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="list">Danh sách ({questions.length})</TabsTrigger>
          <TabsTrigger value="add">Thêm câu hỏi</TabsTrigger>
          <TabsTrigger value="chapters">Chương ({chapters.length})</TabsTrigger>
          <TabsTrigger value="passages">Đoạn văn ({passages.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
            <Select value={filterChapter} onValueChange={setFilterChapter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Lọc theo chương" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả chương</SelectItem>
                <SelectItem value="none">Không thuộc chương nào</SelectItem>
                {chapters.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex gap-2 w-full sm:w-auto flex-wrap">
              <div className="flex gap-1 flex-1 sm:flex-none">
                <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="flex-1 sm:flex-none" data-testid="button-import-json">
                  <Upload className="w-4 h-4 mr-2" /> Nhập JSON
                </Button>
                <Select value={importChapterId} onValueChange={setImportChapterId}>
                  <SelectTrigger className="w-[130px]" data-testid="select-import-chapter">
                    <SelectValue placeholder="Chọn chương" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Không có chương</SelectItem>
                    {chapters.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <input type="file" accept=".json" className="hidden" ref={fileInputRef} onChange={handleImport} />
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" ref={imageInputRef} onChange={handleImageSelect} />
              <Button variant="outline" onClick={() => imageInputRef.current?.click()} className="flex-1 sm:flex-none" data-testid="button-import-image">
                <ImageIcon className="w-4 h-4 mr-2" /> Nhập từ ảnh/PDF
              </Button>
              <Button variant="outline" onClick={handleExport} disabled={questions.length === 0} className="flex-1 sm:flex-none" data-testid="button-export-json">
                <Download className="w-4 h-4 mr-2" /> Xuất JSON
              </Button>
              <Button
                variant="default"
                onClick={handleShare}
                disabled={questions.length === 0}
                className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white"
                data-testid="button-share-quiz"
              >
                <Share2 className="w-4 h-4 mr-2" /> Chia sẻ
              </Button>
            </div>
          </div>

          {/* Share Dialog */}
          <Dialog open={shareDialogOpen} onOpenChange={setShareDialogOpen}>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Chia sẻ đề thi</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                {isSharing ? (
                  <div className="flex flex-col items-center py-6 gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Đang tạo mã chia sẻ...</p>
                  </div>
                ) : shareCode ? (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground text-center">Chia sẻ mã này với người khác để họ nhập đề vào app của họ</p>
                    <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/10 border border-primary/20">
                      <span className="font-mono text-3xl font-bold tracking-[0.3em] text-primary flex-1 text-center" data-testid="text-share-code">{shareCode}</span>
                      <Button size="icon" variant="ghost" onClick={copyCode} data-testid="button-copy-code">
                        <Copy className="w-5 h-5" />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground text-center">Mã có hiệu lực trong 30 ngày</p>
                    <Button className="w-full" variant="outline" onClick={copyCode} data-testid="button-copy-code-full">
                      <Copy className="w-4 h-4 mr-2" /> Sao chép mã
                    </Button>
                  </div>
                ) : null}
              </div>
            </DialogContent>
          </Dialog>

          {/* OCR Dialog */}
          <Dialog open={ocrDialogOpen} onOpenChange={(open) => {
            if (!open) {
              setOcrDialogOpen(false);
              if (ocrPreviewUrl) { URL.revokeObjectURL(ocrPreviewUrl); setOcrPreviewUrl(""); }
              setOcrQuestions([]);
              setOcrError("");
            }
          }}>
            <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nhập câu hỏi từ ảnh</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                {ocrPreviewUrl && (
                  <div className="rounded-lg overflow-hidden border border-border">
                    <img src={ocrPreviewUrl} alt="Ảnh đề thi" className="w-full max-h-48 object-contain bg-muted" />
                  </div>
                )}

                {ocrLoading && (
                  <div className="flex flex-col items-center py-8 gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    <p className="text-muted-foreground text-center">
                      {ocrProgress?.stage ?? "Đang xử lý..."}
                    </p>
                    {ocrProgress && ocrProgress.total > 1 && (
                      <div className="w-full max-w-xs space-y-1">
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-primary h-2 rounded-full transition-all duration-300"
                            style={{ width: `${(ocrProgress.current / ocrProgress.total) * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground text-center">
                          {ocrProgress.current}/{ocrProgress.total} trang
                        </p>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {ocrProgress && ocrProgress.total > 1
                        ? `Mỗi trang mất ~15 giây`
                        : "Có thể mất 10–30 giây"}
                    </p>
                  </div>
                )}

                {ocrError && !ocrLoading && (
                  <div className="flex items-start gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
                    <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
                    <p className="text-sm">{ocrError}</p>
                  </div>
                )}

                {!ocrLoading && ocrQuestions.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-green-600 dark:text-green-400">
                        Tìm thấy {ocrQuestions.length} câu hỏi
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">Gán vào chương:</span>
                        <Select value={ocrChapterId} onValueChange={setOcrChapterId}>
                          <SelectTrigger className="w-[160px] h-8 text-xs">
                            <SelectValue placeholder="Chọn chương" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Không có chương</SelectItem>
                            {chapters.map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {ocrQuestions.map((q, i) => (
                        <div key={q.id} className="p-3 rounded-lg bg-muted/50 border border-border text-sm">
                          <p className="font-medium mb-2">Câu {i + 1}: {q.question}</p>
                          <div className="grid grid-cols-2 gap-1">
                            {(["A","B","C","D"] as const).map(opt => (
                              <p key={opt} className={q.correctAnswer === opt ? "text-green-600 dark:text-green-400 font-bold" : "text-muted-foreground"}>
                                {opt}. {q[opt]}
                              </p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <Button onClick={handleOcrImport} className="w-full">
                      <Upload className="w-4 h-4 mr-2" /> Nhập {ocrQuestions.length} câu hỏi vào danh sách
                    </Button>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <div className="space-y-3">
            {filteredQuestions.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground bg-card rounded-lg border border-dashed">
                Không có câu hỏi nào.
              </div>
            ) : (
              filteredQuestions.map((q, i) => (
                <div key={q.id} className="bg-card border border-border p-4 rounded-xl relative group pr-12">
                  <div className="flex gap-2 mb-2 flex-wrap">
                    <Badge variant="outline">Câu {questions.length - questions.indexOf(q)}</Badge>
                    {q.chapterId && (
                      <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                        {chapters.find(c => c.id === q.chapterId)?.name || "Unknown"}
                      </Badge>
                    )}
                    {q.passageId && (
                      <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20">
                        📄 {passages.find(p => p.id === q.passageId)?.title || "Đoạn văn"}
                      </Badge>
                    )}
                  </div>
                  <p className="font-medium whitespace-pre-wrap mb-3">{q.question}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    {(["A","B","C","D"] as const).map(opt => (
                      <div key={opt} className={`p-2 rounded ${q.correctAnswer === opt ? 'bg-green-500/10 text-green-700 dark:text-green-400 font-bold' : 'text-muted-foreground'}`}>
                        {opt}. {q[opt]}
                      </div>
                    ))}
                  </div>
                  <div className="absolute top-2 right-2 flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-primary"
                      onClick={() => openEditQuestion(q)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() => handleDeleteQuestion(q.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="add">
          <Card>
            <CardHeader>
              <CardTitle>Thêm câu hỏi mới</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Chương (Tùy chọn)</Label>
                <Select value={qChapter} onValueChange={setQChapter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn chương" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Không thuộc chương nào</SelectItem>
                    {chapters.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Đoạn văn (Tùy chọn)</Label>
                <Select value={qPassage} onValueChange={setQPassage}>
                  <SelectTrigger>
                    <SelectValue placeholder="Chọn đoạn văn" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Không thuộc đoạn văn nào</SelectItem>
                    {passages.map(p => (
                      <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Nội dung câu hỏi</Label>
                <Textarea value={qText} onChange={e => setQText(e.target.value)} rows={3} placeholder="Nhập câu hỏi..." />
              </div>

              <div className="space-y-3">
                <Label>Các đáp án (Đánh dấu đáp án đúng)</Label>
                <RadioGroup value={qCorrect} onValueChange={(v) => setQCorrect(v as any)} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="A" id="rA" />
                    <Label htmlFor="rA" className="w-8 text-center font-bold">A</Label>
                    <Input value={qA} onChange={e => setQA(e.target.value)} className="flex-1" />
                  </div>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="B" id="rB" />
                    <Label htmlFor="rB" className="w-8 text-center font-bold">B</Label>
                    <Input value={qB} onChange={e => setQB(e.target.value)} className="flex-1" />
                  </div>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="C" id="rC" />
                    <Label htmlFor="rC" className="w-8 text-center font-bold">C</Label>
                    <Input value={qC} onChange={e => setQC(e.target.value)} className="flex-1" />
                  </div>
                  <div className="flex items-center gap-3">
                    <RadioGroupItem value="D" id="rD" />
                    <Label htmlFor="rD" className="w-8 text-center font-bold">D</Label>
                    <Input value={qD} onChange={e => setQD(e.target.value)} className="flex-1" />
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2 pt-2">
                <Label>Giải thích (Tùy chọn)</Label>
                <Textarea value={qExplanation} onChange={e => setQExplanation(e.target.value)} rows={2} placeholder="Giải thích vì sao đáp án đó đúng..." />
              </div>

              <Button onClick={handleSaveQuestion} className="w-full mt-4">Lưu câu hỏi</Button>
            </CardContent>
          </Card>

          <div className="mt-6 text-center">
            <Button variant="link" onClick={downloadSample} className="text-muted-foreground text-sm">
              <Download className="w-4 h-4 mr-2" /> Tải file mẫu JSON
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="chapters">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý chương</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex gap-2">
                <Input 
                  placeholder="Tên chương mới..." 
                  value={newChapter}
                  onChange={e => setNewChapter(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAddChapter()}
                />
                <Button onClick={handleAddChapter}><Plus className="w-4 h-4 mr-2"/> Thêm</Button>
              </div>

              <div className="space-y-2">
                {chapters.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Chưa có chương nào</p>
                ) : (
                  chapters.map(chapter => {
                    const count = questions.filter(q => q.chapterId === chapter.id).length;
                    return (
                      <div key={chapter.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50 border border-border/50">
                        {editingChapterId === chapter.id ? (
                          <div className="flex items-center gap-2 flex-1 mr-2">
                            <Input 
                              value={editChapterName} 
                              onChange={e => setEditChapterName(e.target.value)}
                              autoFocus
                              onKeyDown={e => e.key === "Enter" && handleRenameChapter()}
                            />
                            <Button size="icon" variant="ghost" onClick={handleRenameChapter} className="text-green-500 hover:text-green-600"><Check className="w-4 h-4"/></Button>
                            <Button size="icon" variant="ghost" onClick={() => setEditingChapterId(null)} className="text-muted-foreground"><X className="w-4 h-4"/></Button>
                          </div>
                        ) : (
                          <>
                            <div>
                              <span className="font-medium mr-2">{chapter.name}</span>
                              <Badge variant="outline" className="text-xs">{count} câu</Badge>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button size="icon" variant="ghost" onClick={() => { setEditingChapterId(chapter.id); setEditChapterName(chapter.name); }}>
                                <Edit2 className="w-4 h-4 text-muted-foreground" />
                              </Button>
                              <Button size="icon" variant="ghost" onClick={() => handleDeleteChapter(chapter.id)}>
                                <Trash2 className="w-4 h-4 text-destructive/70 hover:text-destructive" />
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="passages">
          <Card>
            <CardHeader>
              <CardTitle>Quản lý đoạn văn</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3 p-4 rounded-xl border border-dashed border-border">
                <div className="space-y-2">
                  <Label>Tiêu đề đoạn văn</Label>
                  <Input
                    placeholder="VD: Đoạn văn 1 - Bài đọc hiểu..."
                    value={newPassageTitle}
                    onChange={e => setNewPassageTitle(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nội dung đoạn văn</Label>
                  <Textarea
                    placeholder="Nhập nội dung đoạn văn/bài đọc..."
                    value={newPassageText}
                    onChange={e => setNewPassageText(e.target.value)}
                    rows={5}
                    className="resize-none"
                  />
                </div>
                <Button onClick={handleAddPassage} className="w-full">
                  <Plus className="w-4 h-4 mr-2" /> Thêm đoạn văn
                </Button>
              </div>

              <div className="space-y-3">
                {passages.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Chưa có đoạn văn nào</p>
                ) : (
                  passages.map(p => {
                    const count = questions.filter(q => q.passageId === p.id).length;
                    return (
                      <div key={p.id} className="p-4 rounded-xl border border-border bg-card space-y-2">
                        {editingPassage?.id === p.id ? (
                          <div className="space-y-3">
                            <Input value={editPassageTitle} onChange={e => setEditPassageTitle(e.target.value)} />
                            <Textarea value={editPassageText} onChange={e => setEditPassageText(e.target.value)} rows={4} className="resize-none" />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={handleSaveEditPassage} className="flex-1">
                                <Check className="w-4 h-4 mr-1" /> Lưu
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditingPassage(null)} className="flex-1">
                                <X className="w-4 h-4 mr-1" /> Huỷ
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-semibold">{p.title}</p>
                                <Badge variant="outline" className="text-xs mt-1">{count} câu hỏi</Badge>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <Button size="icon" variant="ghost" onClick={() => { setEditingPassage(p); setEditPassageTitle(p.title); setEditPassageText(p.text); }}>
                                  <Edit2 className="w-4 h-4 text-muted-foreground" />
                                </Button>
                                <Button size="icon" variant="ghost" onClick={() => handleDeletePassage(p.id)}>
                                  <Trash2 className="w-4 h-4 text-destructive/70 hover:text-destructive" />
                                </Button>
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-3">{p.text}</p>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Question Dialog */}
      <Dialog open={!!editingQuestion} onOpenChange={open => { if (!open) setEditingQuestion(null); }}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit2 className="w-4 h-4" /> Sửa câu hỏi
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Đoạn văn (Tùy chọn)</Label>
              <Select value={eqPassage} onValueChange={setEqPassage}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn đoạn văn" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không thuộc đoạn văn nào</SelectItem>
                  {passages.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Chương</Label>
              <Select value={eqChapter} onValueChange={setEqChapter}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn chương" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Không thuộc chương nào</SelectItem>
                  {chapters.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Nội dung câu hỏi</Label>
              <Textarea
                value={eqText}
                onChange={e => setEqText(e.target.value)}
                rows={3}
                className="resize-none"
              />
            </div>

            <div className="space-y-3">
              <Label>Các đáp án (chọn đáp án đúng)</Label>
              <RadioGroup value={eqCorrect} onValueChange={v => setEqCorrect(v as "A"|"B"|"C"|"D")} className="space-y-2">
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="A" id="eq-rA" />
                  <Label htmlFor="eq-rA" className="w-8 text-center font-bold">A</Label>
                  <Input value={eqA} onChange={e => setEqA(e.target.value)} className="flex-1" />
                </div>
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="B" id="eq-rB" />
                  <Label htmlFor="eq-rB" className="w-8 text-center font-bold">B</Label>
                  <Input value={eqB} onChange={e => setEqB(e.target.value)} className="flex-1" />
                </div>
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="C" id="eq-rC" />
                  <Label htmlFor="eq-rC" className="w-8 text-center font-bold">C</Label>
                  <Input value={eqC} onChange={e => setEqC(e.target.value)} className="flex-1" />
                </div>
                <div className="flex items-center gap-3">
                  <RadioGroupItem value="D" id="eq-rD" />
                  <Label htmlFor="eq-rD" className="w-8 text-center font-bold">D</Label>
                  <Input value={eqD} onChange={e => setEqD(e.target.value)} className="flex-1" />
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label>Giải thích (tuỳ chọn)</Label>
              <Textarea
                value={eqExplanation}
                onChange={e => setEqExplanation(e.target.value)}
                rows={2}
                className="resize-none"
                placeholder="Giải thích vì sao đáp án đó đúng..."
              />
            </div>
          </div>

          <DialogFooter className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setEditingQuestion(null)}>
              Huỷ
            </Button>
            <Button className="flex-1" onClick={handleSaveEditQuestion}>
              Lưu thay đổi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
