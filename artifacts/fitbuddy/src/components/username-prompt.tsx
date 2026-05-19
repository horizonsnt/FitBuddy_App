import { useState } from "react";
import { useUser } from "@clerk/react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/app-context";

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,30}$/;

export function UsernamePrompt() {
  const { user, isLoaded } = useUser();
  const { t } = useApp();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!isLoaded || !user) return null;
  if (user.username) return null;

  const open = true;

  const handleSave = async () => {
    setError(null);
    const candidate = value.trim();
    if (!USERNAME_RE.test(candidate)) {
      setError(t.username.invalid);
      return;
    }
    setSaving(true);
    try {
      await user.update({ username: candidate });
    } catch (err) {
      console.error("Clerk username update error:", err);
      const e = err as {
        errors?: Array<{ code?: string; message?: string; longMessage?: string }>;
        message?: string;
      };
      const first = e?.errors?.[0];
      const code = first?.code;
      if (code === "form_identifier_exists" || code === "form_username_taken") {
        setError(t.username.taken);
      } else if (code === "form_username_invalid_character" || code === "form_username_invalid_length") {
        setError(t.username.invalid);
      } else {
        setError(first?.longMessage || first?.message || e?.message || t.username.generic);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open}>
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
