import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Lock } from "lucide-react";
import { useAdmin } from "@/lib/admin";
import { AdminLoginDialog } from "./AdminLoginDialog";

// Shows its children only to the admin; everyone else sees a login prompt.
export function AdminGate({ children }: { children: ReactNode }) {
  const { isAdmin, loading } = useAdmin();
  const [open, setOpen] = useState(false);

  if (loading) return null;
  if (isAdmin) return <>{children}</>;

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-100 flex items-center justify-center">
        <Lock className="w-8 h-8 text-amber-600" />
      </div>
      <h1 className="font-display text-2xl font-extrabold mb-2">Бұл бөлім әкімшіге арналған</h1>
      <p className="text-muted-foreground mb-6">Ертегі қосу және өзгерту үшін әкімші ретінде кіріңіз.</p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <button
          onClick={() => setOpen(true)}
          className="px-6 py-3 rounded-xl bg-primary text-white font-bold shadow-md hover:-translate-y-0.5 transition-all"
        >
          Кіру
        </button>
        <Link href="/library" className="px-6 py-3 rounded-xl border-2 border-border font-bold hover:bg-muted">
          Кітапханаға оралу
        </Link>
      </div>
      <AdminLoginDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
