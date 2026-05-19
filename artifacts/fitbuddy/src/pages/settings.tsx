import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { authedFetch } from "@/lib/authed-fetch";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useToast } from "@/hooks/use-toast";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function SettingsPage() {
  const { t } = useApp();
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { getToken } = useAuth();

  // Profile state (editable)
  const [birthDate, setBirthDate] = useState("");
  const [sex, setSex] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [goalType, setGoalType] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Reminder state
  const [remindersEnabled, setRemindersEnabled] = useState(false);
  const [reminderBreakfast, setReminderBreakfast] = useState("08:00");
  const [reminderLunch, setReminderLunch] = useState("13:00");
  const [reminderDinner, setReminderDinner] = useState("19:00");
  const [reminderDailyLog, setReminderDailyLog] = useState(false);
  const [reminderWeeklyWeighIn, setReminderWeeklyWeighIn] = useState(false);
  const [weighInDay, setWeighInDay] = useState(1);
  const [weighInTime, setWeighInTime] = useState("09:00");
  const [savingReminders, setSavingReminders] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== "undefined" ? Notification.permission : "default",
  );

  // Sync from server
  useEffect(() => {
    if (!user) return;
    setBirthDate(user.birthDate ?? "");
    setSex(user.sex ?? "");
    setHeightCm(user.heightCm ?? "");
    setActivityLevel(user.activityLevel ?? "");
    setGoalType(user.goalType ?? "");
    setRemindersEnabled(user.remindersEnabled);
    setReminderBreakfast(user.reminderBreakfast ?? "08:00");
    setReminderLunch(user.reminderLunch ?? "13:00");
    setReminderDinner(user.reminderDinner ?? "19:00");
    setReminderDailyLog(user.reminderDailyLog);
    setReminderWeeklyWeighIn(user.reminderWeeklyWeighIn);
    setWeighInDay(user.weighInDay ?? 1);
    setWeighInTime(user.weighInTime ?? "09:00");
  }, [user]);

  const saveProfile = async () => {
    setSavingProfile(true);
    try {
      const res = await authedFetch(
        `${API_BASE}/api/auth/profile`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            birthDate,
            sex,
            heightCm: Number(heightCm),
            activityLevel,
            goalType,
          }),
        },
        getToken,
      );
      if (res.ok) {
        await queryClient.invalidateQueries({ queryKey: ["current-user"] });
        toast({ title: t.settings.profileSaved });
      } else {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        toast({ title: data?.message ?? t.profile.generic, variant: "destructive" });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const requestPermission = async () => {
    if (typeof Notification === "undefined") return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") {
      toast({ title: t.reminders.permissionDenied, variant: "destructive" });
    }
  };

  const saveReminders = async () => {
    let effectiveEnabled = remindersEnabled;
    if (remindersEnabled && typeof Notification !== "undefined" && Notification.permission !== "granted") {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        // Don't save a non-working "enabled" state — force it off and warn the user.
        effectiveEnabled = false;
        setRemindersEnabled(false);
        toast({ title: t.reminders.permissionDenied, variant: "destructive" });
      }
    }
    setSavingReminders(true);
    try {
      const res = await authedFetch(
        `${API_BASE}/api/auth/reminders`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            remindersEnabled: effectiveEnabled,
            reminderBreakfast,
            reminderLunch,
            reminderDinner,
            reminderDailyLog,
            reminderWeeklyWeighIn,
            weighInDay,
            weighInTime,
          }),
        },
        getToken,
      );
      if (res.ok) {
        await queryClient.invalidateQueries({ queryKey: ["current-user"] });
        toast({ title: t.reminders.saved });
      } else {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        toast({ title: data?.message ?? t.reminders.generic, variant: "destructive" });
      }
    } finally {
      setSavingReminders(false);
    }
  };

  const sendTestNotification = async () => {
    if (typeof Notification === "undefined") return;
    let perm: NotificationPermission = Notification.permission;
    if (perm !== "granted") {
      perm = await Notification.requestPermission();
      setPermission(perm);
    }
    if (perm !== "granted") {
      toast({ title: t.reminders.permissionDenied, variant: "destructive" });
      return;
    }
    new Notification(t.reminders.notifyTitle, {
      body: t.reminders.testBody,
      icon: `${import.meta.env.BASE_URL}logo.svg`,
    });
  };

  const today = new Date().toISOString().slice(0, 10);
  const dayNames = [
    t.reminders.days.sun,
    t.reminders.days.mon,
    t.reminders.days.tue,
    t.reminders.days.wed,
    t.reminders.days.thu,
    t.reminders.days.fri,
    t.reminders.days.sat,
  ];

  return (
    <Layout>
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold">{t.settings.title}</h1>
          <p className="text-muted-foreground">{t.settings.subtitle}</p>
        </header>

        {/* Profile */}
        <Card>
          <CardHeader>
            <CardTitle>{t.settings.profileSection}</CardTitle>
            <CardDescription>{t.settings.profileSectionDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="s-birthDate">{t.profile.birthDate}</Label>
                <Input
                  id="s-birthDate"
                  type="date"
                  max={today}
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>{t.profile.sex}</Label>
                <Select value={sex} onValueChange={setSex}>
                  <SelectTrigger>
                    <SelectValue placeholder={t.profile.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">{t.profile.sexMale}</SelectItem>
                    <SelectItem value="female">{t.profile.sexFemale}</SelectItem>
                    <SelectItem value="other">{t.profile.sexOther}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-height">{t.profile.height} (cm)</Label>
                <Input
                  id="s-height"
                  type="number"
                  min={50}
                  max={260}
                  step={1}
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>{t.profile.activityLevel}</Label>
                <Select value={activityLevel} onValueChange={setActivityLevel}>
                  <SelectTrigger>
                    <SelectValue placeholder={t.profile.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sedentary">{t.profile.activitySedentary}</SelectItem>
                    <SelectItem value="light">{t.profile.activityLight}</SelectItem>
                    <SelectItem value="moderate">{t.profile.activityModerate}</SelectItem>
                    <SelectItem value="very_active">{t.profile.activityVery}</SelectItem>
                    <SelectItem value="extra_active">{t.profile.activityExtra}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label>{t.profile.goalType}</Label>
                <Select value={goalType} onValueChange={setGoalType}>
                  <SelectTrigger>
                    <SelectValue placeholder={t.profile.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lose">{t.profile.goalLose}</SelectItem>
                    <SelectItem value="maintain">{t.profile.goalMaintain}</SelectItem>
                    <SelectItem value="gain">{t.profile.goalGain}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={saveProfile} disabled={savingProfile}>
              {savingProfile ? t.profile.saving : t.settings.saveProfile}
            </Button>
          </CardContent>
        </Card>

        {/* Reminders */}
        <Card>
          <CardHeader>
            <CardTitle>{t.settings.remindersSection}</CardTitle>
            <CardDescription>{t.settings.remindersSectionDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Permission status */}
            {permission !== "granted" && (
              <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm dark:bg-amber-900/20 dark:border-amber-800">
                <p className="mb-2">{t.reminders.permissionNeeded}</p>
                <Button size="sm" variant="outline" onClick={requestPermission}>
                  {t.reminders.permissionRequest}
                </Button>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{t.reminders.enableLabel}</p>
                <p className="text-xs text-muted-foreground">{t.reminders.enableDesc}</p>
              </div>
              <Switch checked={remindersEnabled} onCheckedChange={setRemindersEnabled} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>{t.reminders.breakfast}</Label>
                <Input type="time" value={reminderBreakfast} onChange={(e) => setReminderBreakfast(e.target.value)} disabled={!remindersEnabled} />
              </div>
              <div className="space-y-2">
                <Label>{t.reminders.lunch}</Label>
                <Input type="time" value={reminderLunch} onChange={(e) => setReminderLunch(e.target.value)} disabled={!remindersEnabled} />
              </div>
              <div className="space-y-2">
                <Label>{t.reminders.dinner}</Label>
                <Input type="time" value={reminderDinner} onChange={(e) => setReminderDinner(e.target.value)} disabled={!remindersEnabled} />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">{t.reminders.dailyLog}</p>
                <p className="text-xs text-muted-foreground">{t.reminders.dailyLogDesc}</p>
              </div>
              <Switch checked={reminderDailyLog} onCheckedChange={setReminderDailyLog} disabled={!remindersEnabled} />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{t.reminders.weeklyWeighIn}</p>
                  <p className="text-xs text-muted-foreground">{t.reminders.weeklyWeighInDesc}</p>
                </div>
                <Switch checked={reminderWeeklyWeighIn} onCheckedChange={setReminderWeeklyWeighIn} disabled={!remindersEnabled} />
              </div>
              {reminderWeeklyWeighIn && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-1">
                  <div className="space-y-2">
                    <Label>{t.reminders.weighInDay}</Label>
                    <Select
                      value={String(weighInDay)}
                      onValueChange={(v) => setWeighInDay(Number(v))}
                      disabled={!remindersEnabled}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {dayNames.map((name, i) => (
                          <SelectItem key={i} value={String(i)}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>{t.reminders.weighInTime}</Label>
                    <Input type="time" value={weighInTime} onChange={(e) => setWeighInTime(e.target.value)} disabled={!remindersEnabled} />
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button onClick={saveReminders} disabled={savingReminders}>
                {savingReminders ? t.reminders.saving : t.reminders.save}
              </Button>
              <Button variant="outline" onClick={sendTestNotification}>
                {t.reminders.testButton}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
