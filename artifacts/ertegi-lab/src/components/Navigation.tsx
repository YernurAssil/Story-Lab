import { Link, useLocation } from "wouter";
import { Sparkles, BookOpen, PlusCircle, Home, BarChart3, Moon, Sun, Lock, LogOut } from "lucide-react";
import { useAdmin } from "@/lib/admin";
import { AdminLoginDialog } from "@/components/AdminLoginDialog";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('ertegi_dark') === '1'; } catch { return false; }
  });

  useEffect(() => {
    if (dark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    try { localStorage.setItem('ertegi_dark', dark ? '1' : '0'); } catch {}
  }, [dark]);

  return [dark, () => setDark(d => !d)] as const;
}

export function Navigation() {
  const [location] = useLocation();
  const [dark, toggleDark] = useDarkMode();
  const { isAdmin, required, loggedIn, logout } = useAdmin();
  const [loginOpen, setLoginOpen] = useState(false);

  const navItems = [
    { path: "/", label: "Үй", icon: Home, color: "text-primary" },
    { path: "/library", label: "Кітапхана", icon: BookOpen, color: "text-secondary" },
    ...(isAdmin ? [{ path: "/add", label: "Қосу", icon: PlusCircle, color: "text-accent-foreground" }] : []),
    { path: "/stats", label: "Статистика", icon: BarChart3, color: "text-green-600" },
  ];

  return (
    <>
      {/* ── Top Bar ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 w-full bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b-4 border-primary/10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group cursor-pointer">
              <div className="bg-primary p-2 rounded-xl group-hover:rotate-12 transition-transform shadow-lg shadow-primary/20">
                <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <span className="font-display font-bold text-xl sm:text-2xl text-foreground tracking-tight">
                Ertegi<span className="text-primary">-lab</span>
              </span>
            </Link>

            {/* Desktop nav + dark toggle */}
            <div className="flex items-center gap-1 sm:gap-4">
              {/* Desktop nav items */}
              <div className="hidden sm:flex items-center gap-1">
                {navItems.map((item) => {
                  const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
                  const Icon = item.icon;
                  return (
                    <Link key={item.path} href={item.path} className="relative group p-1">
                      <div className={`flex items-center gap-2 px-3 py-2 rounded-2xl transition-colors ${
                        isActive ? "bg-primary/10" : "hover:bg-muted"
                      }`}>
                        <Icon className={`w-5 h-5 ${isActive ? item.color : "text-muted-foreground"}`} />
                        <span className={`font-bold text-sm ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                          {item.label}
                        </span>
                      </div>
                      {isActive && (
                        <motion.div
                          layoutId="nav-pill"
                          className="absolute -bottom-1 left-3 right-3 h-1.5 bg-primary rounded-t-full"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>

              {/* Admin login / logout (only when the server has a password) */}
              {required && (
                <button
                  onClick={() => (loggedIn ? logout() : setLoginOpen(true))}
                  className="p-2.5 rounded-2xl border-2 border-border hover:border-primary/40 hover:bg-primary/5 transition-all"
                  aria-label={loggedIn ? "Әкімшіден шығу" : "Әкімші кіруі"}
                  title={loggedIn ? "Әкімшіден шығу" : "Әкімші кіруі"}
                >
                  {loggedIn
                    ? <LogOut className="w-5 h-5 text-primary" />
                    : <Lock className="w-5 h-5 text-muted-foreground" />}
                </button>
              )}

              {/* Dark mode toggle */}
              <button
                onClick={toggleDark}
                className="p-2.5 rounded-2xl border-2 border-border hover:border-primary/40 hover:bg-primary/5 transition-all group"
                aria-label="Күндізгі / Түнгі режим"
              >
                {dark
                  ? <Sun className="w-5 h-5 text-amber-400 group-hover:rotate-45 transition-transform" />
                  : <Moon className="w-5 h-5 text-muted-foreground group-hover:-rotate-12 transition-transform" />
                }
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ── Mobile Bottom Tab Bar ───────────────────────────────────────────── */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t-4 border-primary/10 shadow-[0_-4px_20px_hsl(var(--primary)/0.08)]"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="flex items-stretch justify-around">
          {navItems.map((item) => {
            const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                href={item.path}
                className="flex-1 flex flex-col items-center justify-center gap-0.5 py-3 relative"
              >
                {isActive && (
                  <motion.div
                    layoutId="bottom-nav-pill"
                    className="absolute top-0 left-3 right-3 h-1 bg-primary rounded-b-full"
                  />
                )}
                <Icon className={`w-6 h-6 transition-colors ${isActive ? item.color : "text-muted-foreground"}`} />
                <span className={`text-xs font-bold transition-colors ${isActive ? "text-foreground" : "text-muted-foreground"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <AdminLoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} />

      {/* Bottom nav spacer on mobile */}
      <div className="sm:hidden h-[64px]" aria-hidden="true" />
    </>
  );
}
