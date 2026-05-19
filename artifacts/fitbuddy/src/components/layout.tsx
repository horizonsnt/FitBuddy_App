import { Link, useLocation } from "wouter";
import { Activity, Apple, BarChart3, Target, Home, ClipboardList, Sun, Moon, Users, LogOut, Settings, CalendarDays, Trophy, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReactNode, useState } from "react";
import { useApp } from "@/contexts/app-context";
import { useClerk } from "@clerk/react";
import { Button } from "@/components/ui/button";
import { UsernamePrompt } from "@/components/username-prompt";
import { ProfileSetup } from "@/components/profile-setup";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useReminderScheduler } from "@/hooks/use-reminder-scheduler";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { theme, toggleTheme, language, setLanguage, t } = useApp();
  const { data: user } = useCurrentUser();
  const { signOut } = useClerk();
  useReminderScheduler();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const NAV_ITEMS = [
    { href: "/dashboard", label: t.nav.dashboard, icon: Home },
    { href: "/diary", label: t.nav.foodDiary, icon: Apple },
    { href: "/meal-plan", label: t.nav.mealPlan, icon: CalendarDays },
    { href: "/exercise", label: t.nav.exercise, icon: Activity },
    { href: "/progress", label: t.nav.progress, icon: BarChart3 },
    { href: "/goals", label: t.nav.goals, icon: Target },
    { href: "/achievements", label: t.nav.achievements, icon: Trophy },
    { href: "/log", label: t.nav.activityLog, icon: ClipboardList },
    { href: "/friends", label: t.nav.friends, icon: Users },
    { href: "/settings", label: t.nav.settings, icon: Settings },
  ];

  // Mobile: show 4 primary items + "More" sheet for the rest
  const MOBILE_PRIMARY = [NAV_ITEMS[0], NAV_ITEMS[1], NAV_ITEMS[2], NAV_ITEMS[3]];
  const MOBILE_OVERFLOW = NAV_ITEMS.slice(4);
  const moreLabel = language === "ro" ? "Mai mult" : "More";

  const displayName = user?.username ?? "";

  const handleSignOut = () => {
    signOut({ redirectUrl: basePath || "/" });
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <UsernamePrompt />
      <ProfileSetup />
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border bg-card">
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
            <Activity className="w-6 h-6" />
            FitBuddy
          </h1>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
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
                  <Icon className="w-5 h-5 shrink-0" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Bottom settings */}
        <div className="p-4 border-t border-border space-y-3">
          {/* User info */}
          {displayName && (
            <div className="px-2 py-1">
              <p className="text-xs text-muted-foreground truncate font-medium">{displayName}</p>
            </div>
          )}

          {/* Language toggle */}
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

          {/* Dark mode */}
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground px-3"
            onClick={toggleTheme}
          >
            {theme === "dark" ? (
              <><Sun className="w-4 h-4" /><span className="text-sm">{t.common.lightMode}</span></>
            ) : (
              <><Moon className="w-4 h-4" /><span className="text-sm">{t.common.darkMode}</span></>
            )}
          </Button>

          {/* Logout */}
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground px-3"
            onClick={handleSignOut}
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">{t.common.logout}</span>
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
          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={handleSignOut}>
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Mobile Bottom Nav (5 slots: 4 primary + More) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card z-50 grid grid-cols-5 pb-safe">
        {MOBILE_PRIMARY.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className="flex">
              <div
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 w-full py-2",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium leading-tight">{item.label}</span>
              </div>
            </Link>
          );
        })}
        {(() => {
          const overflowActive = MOBILE_OVERFLOW.some(
            (i) => location === i.href || (i.href !== "/dashboard" && location.startsWith(i.href)),
          );
          return (
            <button
              type="button"
              onClick={() => setMobileMoreOpen(true)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 w-full py-2",
                overflowActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <MoreHorizontal className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-tight">{moreLabel}</span>
            </button>
          );
        })()}
      </nav>

      {/* Mobile More Sheet */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-[60] flex items-end bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-card border-t border-border rounded-t-2xl p-4 pb-safe space-y-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-muted rounded-full mx-auto mb-3" />
            {MOBILE_OVERFLOW.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href || (item.href !== "/dashboard" && location.startsWith(item.href));
              return (
                <Link key={item.href} href={item.href} className="block" onClick={() => setMobileMoreOpen(false)}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-secondary",
                    )}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen pb-16 md:pb-0 pt-12 md:pt-0">
        <div className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
