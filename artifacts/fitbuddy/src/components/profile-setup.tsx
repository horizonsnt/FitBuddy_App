import { useState } from "react";
import { useUser, useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/contexts/app-context";
import { useCurrentUser } from "@/hooks/use-current-user";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function ProfileSetup() {
  const { isLoaded: clerkLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const { data: currentUser, isLoading } = useCurrentUser();
  const queryClient = useQueryClient();
  const { t } = useApp();

  const [birthDate, setBirthDate] = useState("");
  const [sex, setSex] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [goalType, setGoalType] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!clerkLoaded || !isSignedIn) return null;
  if (isLoading || !currentUser) return null;
  // Show only after username is set and profile not yet completed
  if (!currentUser.username) return null;
  if (currentUser.profileCompleted) return null;

  const handleSave = async () => {
    setError(null);
    const height = Number(heightCm);
    if (!birthDate || !sex || !activityLevel || !goalType || !Number.isFinite(height)) {
      setError(t.profile.fillAll);
      return;
    }
    if (height < 50 || height > 260) {
      setError(t.profile.heightRange);
      return;
    }
    setSaving(true);
    try {
      const token = await getToken().catch(() => null);
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/auth/profile`, {
        method: "POST",
        credentials: "include",
        headers,
        body: JSON.stringify({ birthDate, sex, heightCm: height, activityLevel, goalType }),
      });
      if (res.ok) {
        await queryClient.invalidateQueries({ queryKey: ["current-user"] });
        return;
      }
      const data = (await res.json().catch(() => null)) as { message?: string; field?: string } | null;
      setError(data?.message ?? t.profile.generic);
    } catch (err) {
      console.error("Save profile error:", err);
      setError(t.profile.generic);
    } finally {
      setSaving(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Dialog open>
      <DialogContent
        className="sm:max-w-md max-h-[90vh] overflow-y-auto"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t.profile.title}</DialogTitle>
          <DialogDescription>{t.profile.subtitle}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="birthDate">{t.profile.birthDate}</Label>
            <Input
              id="birthDate"
              type="date"
              max={today}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label>{t.profile.sex}</Label>
            <Select value={sex} onValueChange={setSex} disabled={saving}>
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
            <Label htmlFor="heightCm">{t.profile.height} (cm)</Label>
            <Input
              id="heightCm"
              type="number"
              inputMode="numeric"
              min={50}
              max={260}
              step={1}
              placeholder="170"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              disabled={saving}
            />
          </div>

          <div className="space-y-2">
            <Label>{t.profile.activityLevel}</Label>
            <Select value={activityLevel} onValueChange={setActivityLevel} disabled={saving}>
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

          <div className="space-y-2">
            <Label>{t.profile.goalType}</Label>
            <Select value={goalType} onValueChange={setGoalType} disabled={saving}>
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

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button className="w-full" onClick={handleSave} disabled={saving}>
            {saving ? t.profile.saving : t.profile.save}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
