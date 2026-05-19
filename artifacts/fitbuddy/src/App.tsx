import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useAuth } from "@clerk/react";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider, useApp } from "@/contexts/app-context";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import { Layout } from "@/components/layout";

import Dashboard from "@/pages/dashboard";
import Diary from "@/pages/diary";
import AddFood from "@/pages/add-food";
import Exercise from "@/pages/exercise";
import Progress from "@/pages/progress";
import Goals from "@/pages/goals";
import Log from "@/pages/log";
import Friends from "@/pages/friends";
import SettingsPage from "@/pages/settings";
import MealPlan from "@/pages/meal-plan";
import AchievementsPage from "@/pages/achievements";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry auth failures (Clerk session may still be loading) — let
      // the per-page auth gate handle re-fetching once signed in.
      retry: (failureCount, error) => {
        const status = (error as { status?: number; response?: { status?: number } })?.status
          ?? (error as { response?: { status?: number } })?.response?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
      // Avoid the long 1s/2s/4s backoff that compounded page-load latency.
      retryDelay: (attempt) => Math.min(500 * 2 ** attempt, 3000),
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn
        routing="path"
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp
        routing="path"
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
      />
    </div>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">
        {children}
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkAuthTokenBridge() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setAuthTokenGetter(null);
      return;
    }
    setAuthTokenGetter(() => getToken());
    return () => setAuthTokenGetter(null);
  }, [isLoaded, isSignedIn, getToken]);
  return null;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/dashboard">
        <ProtectedRoute><Dashboard /></ProtectedRoute>
      </Route>
      <Route path="/diary">
        <ProtectedRoute><Diary /></ProtectedRoute>
      </Route>
      <Route path="/diary/add">
        <ProtectedRoute><AddFood /></ProtectedRoute>
      </Route>
      <Route path="/exercise">
        <ProtectedRoute><Exercise /></ProtectedRoute>
      </Route>
      <Route path="/progress">
        <ProtectedRoute><Progress /></ProtectedRoute>
      </Route>
      <Route path="/goals">
        <ProtectedRoute><Goals /></ProtectedRoute>
      </Route>
      <Route path="/log">
        <ProtectedRoute><Log /></ProtectedRoute>
      </Route>
      <Route path="/friends">
        <ProtectedRoute><Friends /></ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute><SettingsPage /></ProtectedRoute>
      </Route>
      <Route path="/meal-plan">
        <ProtectedRoute><MealPlan /></ProtectedRoute>
      </Route>
      <Route path="/achievements">
        <ProtectedRoute><AchievementsPage /></ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkSetup() {
  const { language } = useApp();
  const [, setLocation] = useLocation();

  const roLocalization = {
    locale: "ro-RO",
    signIn: {
      start: {
        title: "Bun venit înapoi",
        subtitle: "Autentifică-te pentru a accesa contul tău",
        actionText: "Nu ai cont?",
        actionLink: "Înregistrează-te",
      },
    },
    signUp: {
      start: {
        title: "Creează-ți contul FitBuddy",
        subtitle: "Începe-ți călătoria fitness astăzi",
        actionText: "Ai deja cont?",
        actionLink: "Autentifică-te",
      },
    },
    formFieldLabel__emailAddress: "Adresă de email",
    formFieldLabel__password: "Parolă",
    formFieldLabel__firstName: "Prenume",
    formFieldLabel__lastName: "Nume",
    formButtonPrimary: "Continuă",
    socialButtonsBlockButton: "Continuă cu {{provider|titleize}}",
    dividerText: "sau",
    formFieldAction__forgotPassword: "Ai uitat parola?",
  };

  const enLocalization = {
    signIn: {
      start: {
        title: "Welcome back",
        subtitle: "Sign in to track your fitness",
      },
    },
    signUp: {
      start: {
        title: "Create your FitBuddy account",
        subtitle: "Start your fitness journey today",
      },
    },
  };

  const clerkAppearance = {
    theme: shadcn,
    cssLayerName: "clerk",
    options: {
      logoPlacement: "inside" as const,
      logoLinkUrl: basePath || "/",
      logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
    },
    variables: {
      colorPrimary: "#10b981",
      colorForeground: "#09090b",
      colorMutedForeground: "#71717a",
      colorBackground: "#ffffff",
      colorInput: "#f4f4f5",
      colorInputForeground: "#09090b",
      colorNeutral: "#e4e4e7",
      colorDanger: "#ef4444",
      fontFamily: "inherit",
      borderRadius: "0.5rem",
    },
    elements: {
      rootBox: "w-full flex justify-center",
      cardBox: "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-xl border border-zinc-200",
      card: "!shadow-none !border-0 !bg-transparent !rounded-none",
      footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
      headerTitle: "text-zinc-900 font-bold text-2xl",
      headerSubtitle: "text-zinc-500",
      socialButtonsBlockButtonText: "text-zinc-700 font-medium",
      formFieldLabel: "text-zinc-700 font-medium text-sm",
      footerActionLink: "text-emerald-600 font-semibold",
      footerActionText: "text-zinc-500",
      dividerText: "text-zinc-400 text-sm",
      identityPreviewEditButton: "text-emerald-600",
      formFieldSuccessText: "text-emerald-600",
      alertText: "text-zinc-700",
      logoBox: "flex justify-center mb-1",
      logoImage: "h-10 w-auto",
      socialButtonsBlockButton: "border border-zinc-200 hover:bg-zinc-50 transition-colors",
      formButtonPrimary: "bg-emerald-500 hover:bg-emerald-600 text-white font-semibold transition-colors",
      formFieldInput: "border-zinc-200 bg-white text-zinc-900",
      footerAction: "bg-zinc-50",
      dividerLine: "bg-zinc-200",
      alert: "border-zinc-200",
      otpCodeFieldInput: "border-zinc-200 text-zinc-900",
      formFieldRow: "",
      main: "gap-4",
    },
  };

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={language === "ro" ? roLocalization : enLocalization}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkAuthTokenBridge />
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <AppRoutes />
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <AppProvider>
      <WouterRouter base={basePath}>
        <ClerkSetup />
      </WouterRouter>
    </AppProvider>
  );
}

export default App;
