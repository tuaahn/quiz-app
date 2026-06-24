import { Link, useLocation } from "wouter";
import { History, Bookmark, Settings, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  actions?: React.ReactNode;
}

export function Layout({ children, title = "Ôn Tập Trắc Nghiệm", showBack, onBack, actions }: LayoutProps) {
  const [location, setLocation] = useLocation();

  const handleBack = () => {
    if (onBack) onBack();
    else setLocation("/");
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container max-w-4xl mx-auto h-14 flex items-center justify-between px-4">
          <div className="flex items-center gap-4">
            {showBack && (
              <Button variant="ghost" size="icon" onClick={handleBack} className="-ml-2 h-9 w-9">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            )}
            <Link href="/">
              <h1 className="text-lg font-bold cursor-pointer bg-clip-text text-transparent bg-gradient-to-r from-primary to-indigo-400">
                {title}
              </h1>
            </Link>
          </div>

          <div className="flex items-center gap-1">
            {actions ? (
              actions
            ) : (
              <>
                <Button variant="ghost" size="icon" onClick={() => setLocation("/history")} className="h-9 w-9">
                  <History className="h-5 w-5 text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setLocation("/bookmarks")} className="h-9 w-9">
                  <Bookmark className="h-5 w-5 text-muted-foreground" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setLocation("/settings")} className="h-9 w-9">
                  <Settings className="h-5 w-5 text-muted-foreground" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 container max-w-4xl mx-auto p-4 md:p-6">
        {children}
      </main>
    </div>
  );
}
