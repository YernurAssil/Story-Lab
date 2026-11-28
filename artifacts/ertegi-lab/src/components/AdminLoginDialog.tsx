import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Lock, Unlock } from "lucide-react";
import { loginAdmin } from "@/lib/admin";

interface Props {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function AdminLoginDialog({ open, onClose, onSuccess }: Props) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!password || busy) return;
    setBusy(true);
    const ok = await loginAdmin(password).catch(() => false);
    setBusy(false);
    if (ok) {
      setPassword("");
      setError(false);
      onClose();
      onSuccess?.();
    } else {
      setError(true);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-card text-card-foreground rounded-2xl shadow-2xl p-6 w-full max-w-sm border-2 border-border"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-extrabold text-base">Әкімші кіруі</h3>
                <p className="text-xs text-muted-foreground">Ертегілерді қосу және өзгерту үшін пароль енгізіңіз</p>
              </div>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
              <div className="relative mb-3">
                <input
                  type={show ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(false); }}
                  placeholder="Пароль..."
                  autoFocus
                  autoComplete="current-password"
                  className={`w-full px-4 py-3 pr-10 rounded-xl border-2 font-medium text-base outline-none transition-colors ${error ? "border-red-400 bg-red-50 text-red-900" : "border-border focus:border-primary bg-muted/30"}`}
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "Парольді жасыру" : "Парольді көрсету"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <p className="text-red-500 text-xs font-medium mb-3">❌ Пароль дұрыс емес</p>}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 rounded-xl border-2 border-border text-muted-foreground font-bold text-sm hover:bg-muted"
                >
                  Болдырмау
                </button>
                <button
                  type="submit"
                  disabled={busy || !password}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:opacity-90 disabled:opacity-60"
                >
                  <Unlock className="w-4 h-4 inline mr-1.5" />{busy ? "Тексерілуде..." : "Кіру"}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
