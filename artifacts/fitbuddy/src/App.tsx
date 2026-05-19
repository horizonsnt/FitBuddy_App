import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/contexts/app-context";
import { useAuth } from "@workspace/replit-auth-web";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import Diary from "@/pages/diary";
import AddFood from "@/pages/add-food";
import Exercise from "@/pages/exercise";
import Progress from "@/pages/progress";
import Goals from "@/pages/goals";
import Log from "@/pages/log";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/diary" component={Diary} />
      <Route path="/diary/add" component={AddFood} />
      <Route path="/exercise" component={Exercise} />
      <Route path="/progress" component={Progress} />
      <Route path="/goals" component={Goals} />
      <Route path="/log" component={Log} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
          <p className="text-muted-foreground text-sm">Loading FitBuddy…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-6 max-w-xs w-full px-6">
          <div className="flex items-center gap-2">
            <span className="text-emerald-500 text-3xl">💪</span>
            <span className="text-2xl font-bold text-foreground">FitBuddy</span>
          </div>
          <p className="text-center text-muted-foreground text-sm">
            Track your nutrition, workouts, and reach your fitness goals.
          </p>
          <button
            onClick={login}
            className="w-full py-3 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold transition-colors"
          >
            Log in to get started
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <TooltipProvider>
          <AuthGate>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
          </AuthGate>
          <Toaster />
        </TooltipProvider>
      </AppProvider>
    </QueryClientProvider>
  );
}

export default App;
