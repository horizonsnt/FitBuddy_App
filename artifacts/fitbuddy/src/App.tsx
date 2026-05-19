import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/contexts/app-context";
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

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AppProvider>
    </QueryClientProvider>
  );
}

export default App;
