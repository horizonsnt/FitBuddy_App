import { useEffect, useState } from "react";
import { useUser, useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/app-context";
import { useCurrentUser } from "@/hooks/use-current-user";
import { API_BASE, authedFetch } from "@/lib/authed-fetch";

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,30}$/;

export function UsernamePrompt() {
  const { isLoaded: clerkLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const { data: currentUser, isLoading } = useCurrentUser();
  const queryClient = useQueryClient();
  const { t } = useApp();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(null);
  }, [value]);

  if (!clerkLoaded || !isSignedIn) return null;
  if (isLoading || !currentUser) return null;
  if (currentUser.username) return null;

  const handleSave = async () => {
    setError(null);
    const candidate = value.trim();
    if (!USERNAME_RE.test(candidate)) {
      setError(t.username.invalid);
      return;
    }
    setSaving(true);
    try {
      const res = await authedFetch(
        `${API_BASE}/api/auth/username`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: candidate }),
        },
        getToken,
      );
      if (res.ok) {
        await queryClient.invalidateQueries({ queryKey: ["current-user"] });
        return;
      }
      const data = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      if (data?.error === "taken") {
        setError(t.username.taken);
      } else if (data?.error === "invalid") {
        setError(t.username.invalid);
      } else {
        setError(data?.message || t.username.generic);
      }
    } catch (err) {
      console.error("Set username error:", err);
      setError(t.username.generic);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open>
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t.username.title}</DialogTitle>
          <DialogDescription>{t.username.subtitle}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t.username.placeholder}
            disabled={saving}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSave();
            }}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button className="w-full" onClick={handleSave} disabled={saving || !value.trim()}>
            {saving ? t.username.saving : t.username.save}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
