import { Link, useLocation } from "wouter";
import { Activity, Apple, BarChart3, Target, Home, ClipboardList, Sun, Moon, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";
import { useApp } from "@/contexts/app-context";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { theme, toggleTheme, language, setLanguage, t } = useApp();

  const NAV_ITEMS = [
    { href: "/", label: t.nav.dashboard, icon: Home },
    { href: "/diary", label: t.nav.foodDiary, icon: Apple },
    { href: "/exercise", label: t.nav.exercise, icon: Activity },
    { href: "/progress", label: t.nav.progress, icon: BarChart3 },
    { href: "/goals", label: t.nav.goals, icon: Target },
    { href: "/log", label: t.nav.activityLog, icon: ClipboardList },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-card">
        <div className="p-6 border-b border-border">
          <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
            <Activity className="w-6 h-6" />
            FitBuddy
          </h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} className="block">
                <div
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
                  )}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Settings bar at bottom of sidebar */}
        <div className="p-4 border-t border-border space-y-2">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t.common.language}</span>
            <div className="flex items-center gap-1">
              <Button
                variant={language === "en" ? "default" : "ghost"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setLanguage("en")}
              >
                EN
              </Button>
              <Button
                variant={language === "ro" ? "default" : "ghost"}
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setLanguage("ro")}
              >
                RO
              </Button>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground px-3"
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <>
                <Sun className="w-4 h-4" />
                <span className="text-sm">{t.common.lightMode}</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4" />
                <span className="text-sm">{t.common.darkMode}</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card border-b border-border flex items-center justify-between px-4 h-12">
        <h1 className="text-lg font-bold text-primary flex items-center gap-1.5">
          <Activity className="w-4 h-4" />
          FitBuddy
        </h1>
        <div className="flex items-center gap-1">
          <Button
            variant={language === "en" ? "default" : "ghost"}
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setLanguage("en")}
          >
            EN
          </Button>
          <Button
            variant={language === "ro" ? "default" : "ghost"}
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => setLanguage("ro")}
          >
            RO
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={toggleTheme}>
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card z-50 flex items-center justify-around p-1 pb-safe">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className="block">
              <div
                className={cn(
                  "flex flex-col items-center gap-0.5 p-2",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[9px] font-medium leading-tight text-center">{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen pb-16 md:pb-0 pt-12 md:pt-0">
        <div className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
