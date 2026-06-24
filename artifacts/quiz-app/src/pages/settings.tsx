import { useState, useEffect } from "react";
import { Layout } from "@/components/layout";
import { Storage, Subject } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/contexts/ThemeContext";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Trash2, Edit2, Check, X, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubject, setNewSubject] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showClearAll, setShowClearAll] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setSubjects(Storage.getSubjects());
  }, []);

  const handleAddSubject = () => {
    if (!newSubject.trim()) return;
    const added = Storage.addSubject(newSubject.trim());
    setSubjects([...subjects, added]);
    setNewSubject("");
    toast({ title: "Đã thêm môn học", description: newSubject });
  };

  const startEdit = (subject: Subject) => {
    setEditingId(subject.id);
    setEditName(subject.name);
  };

  const saveEdit = () => {
    if (!editName.trim() || !editingId) return;
    Storage.renameSubject(editingId, editName.trim());
    setSubjects(subjects.map(s => s.id === editingId ? { ...s, name: editName.trim() } : s));
    setEditingId(null);
    toast({ title: "Đã đổi tên môn học" });
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    Storage.deleteSubject(deleteId);
    setSubjects(subjects.filter(s => s.id !== deleteId));
    setDeleteId(null);
    toast({ title: "Đã xóa môn học và toàn bộ dữ liệu liên quan" });
  };

  const confirmClearAll = () => {
    Storage.clearAll();
    window.location.href = "/";
  };

  return (
    <Layout title="Cài đặt" showBack>
      <div className="space-y-8 max-w-2xl mx-auto">
        
        <Card>
          <CardHeader>
            <CardTitle>Giao diện</CardTitle>
            <CardDescription>Tùy chỉnh màu sắc ứng dụng</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <Label htmlFor="dark-mode" className="text-base cursor-pointer">Chế độ tối (Dark Mode)</Label>
            <Switch 
              id="dark-mode" 
              checked={theme === "dark"} 
              onCheckedChange={(c) => setTheme(c ? "dark" : "light")} 
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quản lý môn học</CardTitle>
            <CardDescription>Thêm, sửa, xóa các môn học</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex gap-2">
              <Input 
                placeholder="Tên môn học mới..." 
                value={newSubject}
                onChange={e => setNewSubject(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleAddSubject()}
              />
              <Button onClick={handleAddSubject}>Thêm</Button>
            </div>

            <div className="space-y-2">
              {subjects.map(subject => (
                <div key={subject.id} className="flex items-center justify-between p-3 rounded-md bg-muted/50 border border-border/50">
                  {editingId === subject.id ? (
                    <div className="flex items-center gap-2 flex-1 mr-2">
                      <Input 
                        value={editName} 
                        onChange={e => setEditName(e.target.value)}
                        autoFocus
                        onKeyDown={e => e.key === "Enter" && saveEdit()}
                      />
                      <Button size="icon" variant="ghost" onClick={saveEdit} className="text-green-500 hover:text-green-600"><Check className="w-4 h-4"/></Button>
                      <Button size="icon" variant="ghost" onClick={() => setEditingId(null)} className="text-muted-foreground"><X className="w-4 h-4"/></Button>
                    </div>
                  ) : (
                    <>
                      <span className="font-medium">{subject.name}</span>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => startEdit(subject)}>
                          <Edit2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button size="icon" variant="ghost" onClick={() => setDeleteId(subject.id)}>
                          <Trash2 className="w-4 h-4 text-destructive/70 hover:text-destructive" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
              {subjects.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Chưa có môn học nào</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-500/20 bg-red-500/5">
          <CardHeader>
            <CardTitle className="text-red-500 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> Vùng nguy hiểm
            </CardTitle>
            <CardDescription>Hành động này không thể hoàn tác</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" onClick={() => setShowClearAll(true)} className="w-full">
              Xóa tất cả dữ liệu
            </Button>
          </CardContent>
        </Card>

        {/* Delete Subject Dialog */}
        <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa môn học này?</AlertDialogTitle>
              <AlertDialogDescription>
                Hành động này sẽ xóa toàn bộ câu hỏi, chương, lịch sử và đánh dấu liên quan. Không thể khôi phục.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Xóa ngay
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Clear All Dialog */}
        <AlertDialog open={showClearAll} onOpenChange={setShowClearAll}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa toàn bộ dữ liệu ứng dụng?</AlertDialogTitle>
              <AlertDialogDescription>
                Hành động này sẽ xóa SẠCH mọi thứ trong ứng dụng và khôi phục về trạng thái ban đầu. Bạn có chắc chắn không?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Hủy</AlertDialogCancel>
              <AlertDialogAction onClick={confirmClearAll} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Tôi chắc chắn
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </div>
    </Layout>
  );
}
