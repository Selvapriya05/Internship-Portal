import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  GraduationCap,
  Building2,
  Briefcase,
  FileText,
  Files,
  Menu,
  X,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: GraduationCap },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/internships", label: "Internships", icon: Briefcase },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/documents", label: "Documents", icon: Files },
];

function SidebarNav({ onClose }: { onClose?: () => void }) {
  const [location] = useLocation();

  return (
    <nav className="flex flex-col h-full">
      <div className="px-6 py-5 border-b border-sidebar-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sidebar-foreground font-semibold text-sm leading-tight">InternTrack</p>
            <p className="text-sidebar-foreground/50 text-xs">University Portal</p>
          </div>
        </div>
      </div>

      <div className="flex-1 py-4 px-3 overflow-y-auto">
        <p className="px-3 text-xs font-medium text-sidebar-foreground/40 uppercase tracking-wider mb-2">Navigation</p>
        <ul className="space-y-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onClose}
                  data-testid={`nav-link-${label.toLowerCase()}`}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group",
                    active
                      ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  )}
                >
                  <Icon className={cn("w-4 h-4 flex-shrink-0", active ? "text-blue-400" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground")} />
                  <span>{label}</span>
                  {active && <ChevronRight className="w-3 h-3 ml-auto text-blue-400" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="px-6 py-4 border-t border-sidebar-border">
        <p className="text-sidebar-foreground/30 text-xs">© 2025 InternTrack</p>
      </div>
    </nav>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-sidebar flex-shrink-0">
        <SidebarNav />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-64 bg-sidebar shadow-2xl">
            <div className="absolute top-4 right-4">
              <button onClick={() => setMobileOpen(false)} className="text-sidebar-foreground/50 hover:text-sidebar-foreground" data-testid="button-close-mobile-nav">
                <X className="w-5 h-5" />
              </button>
            </div>
            <SidebarNav onClose={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile topbar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-border bg-card">
          <button onClick={() => setMobileOpen(true)} className="text-muted-foreground" data-testid="button-open-mobile-nav">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-500" />
            <span className="font-semibold text-sm text-foreground">InternTrack</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
