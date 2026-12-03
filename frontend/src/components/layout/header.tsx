import {
  Activity,
  CalendarDays,
  CloudUpload,
  History,
  Home,
  Landmark,
  Leaf,
  Menu,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  ScanLine,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  Star,
  Stethoscope,
  Store,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, useLocation } from "react-router-dom";

import { AuthNav } from "@/components/layout/auth-nav";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth";

const NAV_ITEMS: Array<{
  to: string;
  labelKey: string;
  icon: LucideIcon;
  end?: boolean;
}> = [
  { to: "/home", labelKey: "nav.home", icon: Home, end: true },
  { to: "/detect", labelKey: "nav.detect", icon: ScanLine },
  { to: "/scans", labelKey: "nav.history", icon: History },
  { to: "/offline", labelKey: "nav.offlineQueue", icon: CloudUpload },
  { to: "/doctor", labelKey: "nav.doctor", icon: Stethoscope },
  { to: "/calendar", labelKey: "nav.calendar", icon: CalendarDays },
  { to: "/assistant", labelKey: "nav.assistant", icon: MessageCircle },
  { to: "/marketplace", labelKey: "nav.marketplace", icon: Store },
  { to: "/schemes", labelKey: "nav.schemes", icon: Landmark },
  { to: "/consultations", labelKey: "nav.consultations", icon: Stethoscope },
  { to: "/community", labelKey: "nav.community", icon: Users },
];

function SidebarLink({
  item,
  collapsed = false,
  onNavigate,
}: {
  item: (typeof NAV_ITEMS)[number];
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();

const ADMIN_NAV_ITEMS: Array<{
  to: string;
  labelKey: string;
  icon: LucideIcon;
  end?: boolean;
}> = [
  { to: "/admin", labelKey: "Admin Dashboard", icon: ShieldCheck },
  { to: "/admin/platform", labelKey: "Platform Management", icon: Users },
];

function navClass({ isActive }: { isActive: boolean }) {
  return cn(
    "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-accent text-accent-foreground"
      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
  );
}

export function Header({
  collapsed,
  onToggleSidebar,
}: {
  collapsed: boolean;
  onToggleSidebar: () => void;
}) {
  const { t } = useTranslation();
  const user = useAuth((state) => state.user);
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const isAdmin = useAuth((state) => state.user?.role === "admin");

  const moreNavItems = isAdmin
    ? [...MORE_NAV_ITEMS, ...ADMIN_NAV_ITEMS]
    : MORE_NAV_ITEMS;

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden border-r border-border bg-card transition-[width] duration-300 lg:flex lg:flex-col",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <Link
          to="/home"
          className={cn(
            "flex h-16 shrink-0 items-center gap-3 border-b border-border px-5",
            collapsed && "justify-center px-2",
          )}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Leaf className="size-6" />
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-base font-bold tracking-tight">
                {t("app.name")}
              </span>
              <span className="block text-xs text-muted-foreground">
                Smart crop intelligence
              </span>
            </span>
          )}
        </Link>

        <div className="flex items-center justify-between px-4 pb-2 pt-5">
          {!collapsed && (
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={onToggleSidebar}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </Button>
        </div>

        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 pb-4"
          aria-label="Main navigation"
        >
          {visibleNavItems.map((item) => (
            <SidebarLink key={item.to} item={item} collapsed={collapsed} />
          ))}

          <Link
            to="/plants/register"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
            onClick={() => setMoreOpen(false)}
          >
            <Sprout size={18} />
            Plant Registration
          </Link>

          <Link
            to="/plants/monitoring"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
            onClick={() => setMoreOpen(false)}
          >
            <Activity size={18} />
            Plant Monitoring
          </Link>

          {/* More menu */}
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "gap-2 text-sm font-medium",
                moreOpen
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
              )}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              onClick={() => setMoreOpen((open) => !open)}
            >
              {moreOpen ? (
                <X className="size-4" />
              ) : (
                <Menu className="size-4" />
              )}
              More
            </Button>

            {moreOpen && (
              <>
                {/* Backdrop */}
                <button
                  type="button"
                  aria-label="Close menu"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setMoreOpen(false)}
                />

                {/* Dropdown */}
                <div
                  className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-border bg-background p-2 shadow-xl"
                  role="menu"
                >
                  <div className="px-3 py-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      More Features
                    </p>
                  </div>

                  <div className="grid gap-1">
                    {moreNavItems.map((item) => (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        role="menuitem"
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          "text-muted-foreground hover:bg-accent hover:text-foreground",
                        )}
                        onClick={() => setMoreOpen(false)}
                      >
                        <item.icon className="size-4 shrink-0" />
                        {t(item.labelKey)}
                      </NavLink>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </nav>

        {!collapsed && (
          <div className="m-3 rounded-xl border border-border bg-accent/40 p-3">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Leaf className="size-4 text-primary" />
              Growing smarter
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Better crop insights for healthier harvests.
            </p>
          </div>
        )}
      </aside>

      {/* Top navigation bar */}
      <header
        className={cn(
          "fixed right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl transition-[left] duration-300 sm:px-6 print:hidden",
          collapsed ? "lg:left-[76px]" : "lg:left-64",
          "left-0",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={t("nav.menu")}
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>

          <div className="min-w-0">
            <p className="truncate text-sm font-semibold sm:text-base">
              {currentPage ? t(currentPage.labelKey) : t("app.name")}
            </p>
            <p className="hidden text-xs text-muted-foreground sm:block">
              NeuroPlant AI · Smart crop intelligence
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
          <AuthNav className="hidden sm:flex" />
        </div>
      </header>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden print:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />

          <aside className="absolute inset-y-0 left-0 flex w-[min(290px,85vw)] flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <Link
                to="/"
                className="flex items-center gap-2"
                onClick={() => setMobileOpen(false)}
              >
                <item.icon className="size-4" />
                {t(item.labelKey)}
              </NavLink>
            ))}

            <Link
              to="/plants/register"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
              onClick={() => setMobileOpen(false)}
            >
              <Sprout size={18} />
              Plant Registration
            </Link>

            <Link
              to="/plants/monitoring"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
              onClick={() => setMobileOpen(false)}
            >
              <Activity size={18} />
              Plant Monitoring
            </Link>
          </div>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
              >
                <X className="size-5" />
              </Button>
            </div>

            <div className="grid gap-1">
              {moreNavItems.map((item) => (
                <NavLink
                  key={item.to}
                  item={item}
                  onNavigate={() => setMobileOpen(false)}
                />
              ))}
            </nav>

            <div className="border-t border-border p-4">
              <AuthNav
                onNavigate={() => setMobileOpen(false)}
                className="flex-col"
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
