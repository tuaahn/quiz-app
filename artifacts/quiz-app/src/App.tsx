import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";

import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import Settings from "@/pages/settings";
import ManagePage from "@/pages/manage";
import ChaptersPage from "@/pages/chapters";
import QuizPage from "@/pages/quiz";
import ResultPage from "@/pages/result";
import HistoryPage from "@/pages/history";
import BookmarksPage from "@/pages/bookmarks";
import PracticePage from "@/pages/practice";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/settings" component={Settings} />
      <Route path="/manage/:categoryId" component={ManagePage} />
      <Route path="/chapters/:categoryId" component={ChaptersPage} />
      <Route path="/quiz/:categoryId" component={QuizPage} />
      <Route path="/result/:categoryId" component={ResultPage} />
      <Route path="/history" component={HistoryPage} />
      <Route path="/bookmarks" component={BookmarksPage} />
      <Route path="/practice/:categoryId" component={PracticePage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="quiz_theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
