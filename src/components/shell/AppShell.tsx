import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BarChart3,
  Check,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Eye,
  Folder,
  Hash,
  Home,
  Layers,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Pin,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { foldersQuery, itemQuery, itemsQuery, statsQuery, useFolders } from "@/lib/vault";
import { useProfile } from "@/lib/profile";
import { purgeExpiredTrash } from "@/lib/trash";
import { isDevAuthBypass } from "@/lib/dev-auth";
import { AddItemProvider, useAddItem } from "@/components/items/AddItemProvider";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { supabase } from "@/integrations/supabase/client";

type NavItem = {
  to: string;
  label: string;
  icon: typeof Home;
  search?: Record<string, string>;
  count?: number;
  exact?: boolean;
};

/* -------------------------------------------------------------------------- */
/* Data                                                                       */
/* -------------------------------------------------------------------------- */

function useCounts() {
  // Lightweight stats keep sidebar counts accurate for large vaults.
  const { data } = useQuery(statsQuery);
  const items = data ?? [];
  return {
    all: items.length,
    fav: items.filter((i) => i.is_favorite).length,
    pinned: items.filter((i) => i.is_pinned).length,
  };
}

function useSections(): { title: string; items: NavItem[] }[] {
  const c = useCounts();
  return [
    {
      title: "Vault",
      items: [
        { to: "/dashboard", label: "Dashboard", icon: Home, exact: true },
        { to: "/items", label: "All Items", icon: Layers, count: c.all, exact: true },
        { to: "/favorites", label: "Favorites", icon: Star, count: c.fav },
        { to: "/pinned", label: "Pinned", icon: Pin, count: c.pinned },
        { to: "/recent", label: "Recently Viewed", icon: Eye },
      ],
    },
    {
      title: "Organize",
      items: [
        { to: "/folders", label: "Folders", icon: Folder },
        { to: "/tags", label: "Tags", icon: Hash },
        { to: "/insights", label: "Insights", icon: BarChart3 },
      ],
    },
    {
      title: "Other",
      items: [
        { to: "/profile", label: "Profile", icon: UserRound },
        { to: "/trash", label: "Trash", icon: Trash2 },
        { to: "/settings", label: "Settings", icon: Settings },
      ],
    },
  ];
}

function isActive(path: string, item: NavItem) {
  return item.exact ? path === item.to : path === item.to || path.startsWith(item.to + "/");
}

const ROUTE_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/items": "All Items",
  "/favorites": "Favorites",
  "/pinned": "Pinned",
  "/recent": "Recently Viewed",
  "/folders": "Folders",
  "/tags": "Tags",
  "/insights": "Insights",
  "/profile": "Profile",
  "/trash": "Trash",
  "/settings": "Settings",
  "/item": "Item",
};

function labelForPath(path: string) {
  if (ROUTE_LABELS[path]) return ROUTE_LABELS[path];
  const segment = path.split("/").filter(Boolean).pop() ?? "Vault";
  if (segment.startsWith("$")) return "Item";
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

/* -------------------------------------------------------------------------- */
/* Motion language                                                            */
/* -------------------------------------------------------------------------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const spring = { type: "spring" as const, stiffness: 380, damping: 30 };
const pillSpring = { type: "spring" as const, stiffness: 460, damping: 38 };

const rise = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};
const riseLeft = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0, transition: { duration: 0.45, ease: EASE } },
};
const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.06 } },
};

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

function NavLink({
  item,
  collapsed,
  path,
  onNavigate,
  groupId = "desktop",
}: {
  item: NavItem;
  collapsed?: boolean;
  path: string;
  onNavigate?: () => void;
  groupId?: string;
}) {
  const active = isActive(path, item);
  const reduce = useReducedMotion();

  const link = (
    <motion.div
      variants={riseLeft}
      whileHover={reduce ? undefined : { x: 3 }}
      whileTap={reduce ? undefined : { scale: 0.98 }}
      transition={spring}
    >
      <Link
        to={item.to}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-medium transition-colors",
          active
            ? "text-sidebar-foreground"
            : "text-sidebar-foreground/65 hover:text-sidebar-foreground",
          collapsed && "justify-center px-0",
        )}
      >
        {active && (
          <>
            <motion.span
              layoutId={`${groupId}-nav-active`}
              className="pointer-events-none absolute inset-0 rounded-xl border border-primary/25 bg-gradient-to-r from-primary/18 via-primary/8 to-transparent shadow-[inset_0_1px_0_oklch(1_0_0/8%)]"
              transition={reduce ? { duration: 0 } : pillSpring}
              aria-hidden
            />
            <motion.span
              layoutId={`${groupId}-nav-bar`}
              className="pointer-events-none absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-aurora-3 via-primary to-aurora-4 shadow-[0_0_12px_var(--primary)]"
              transition={reduce ? { duration: 0 } : pillSpring}
              aria-hidden
            />
          </>
        )}
        <item.icon
          className={cn(
            "relative z-10 size-[18px] shrink-0 transition-colors",
            active ? "text-primary" : "text-muted-foreground group-hover:text-sidebar-foreground",
          )}
          strokeWidth={1.75}
        />
        {!collapsed && <span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>}
        {!collapsed && !!item.count && (
          <span
            className={cn(
              "relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums",
              active ? "bg-primary/15 text-primary" : "bg-sidebar-accent text-muted-foreground",
            )}
          >
            {item.count}
          </span>
        )}
      </Link>
    </motion.div>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
        {item.count ? ` · ${item.count}` : ""}
      </TooltipContent>
    </Tooltip>
  );
}

function PinnedFolders({
  collapsed,
  path,
  onNavigate,
  groupId = "desktop",
}: {
  collapsed?: boolean;
  path: string;
  onNavigate?: () => void;
  groupId?: string;
}) {
  const { data, isPending } = useFolders();
  const pinned = (data ?? []).filter((f) => f.is_pinned).sort((a, b) => a.pin_order - b.pin_order);

  if (!data && isPending) {
    return collapsed ? (
      <div className="my-3 h-px bg-sidebar-border" />
    ) : (
      <div className="space-y-2 px-3 pt-5" aria-label="Loading pinned folders">
        <div className="h-2 w-20 rounded-full bg-sidebar-accent" />
        <div className="h-8 rounded-xl bg-sidebar-accent/60" />
        <div className="h-8 w-4/5 rounded-xl bg-sidebar-accent/40" />
      </div>
    );
  }
  if (!pinned.length) return null;

  return (
    <div className="space-y-0.5">
      {!collapsed ? (
        <p className="px-3 pb-1 pt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Pinned folders
        </p>
      ) : (
        <div className="my-3 h-px bg-sidebar-border" />
      )}
      {pinned.map((f) => (
        <NavLink
          key={f.id}
          path={path}
          collapsed={collapsed}
          onNavigate={onNavigate}
          groupId={groupId}
          item={{ to: `/folders/${f.id}`, label: f.name, icon: Folder }}
        />
      ))}
    </div>
  );
}

function SidebarBody({
  collapsed,
  onNavigate,
  groupId = "desktop",
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
  groupId?: string;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const sections = useSections();
  const reduce = useReducedMotion();

  return (
    <motion.nav
      aria-label="Main"
      variants={stagger}
      initial={reduce ? false : "hidden"}
      animate="show"
      className="thin-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-5"
    >
      {sections.map((s) => (
        <motion.div key={s.title} variants={stagger} className="space-y-0.5">
          {!collapsed ? (
            <p className="px-3 pb-1 pt-5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {s.title}
            </p>
          ) : (
            <div className="my-3 h-px bg-sidebar-border" />
          )}
          {s.items.map((i) => (
            <NavLink
              key={i.to}
              item={i}
              collapsed={collapsed}
              path={path}
              onNavigate={onNavigate}
              groupId={groupId}
            />
          ))}
          {s.title === "Organize" && (
            <PinnedFolders
              collapsed={collapsed}
              path={path}
              onNavigate={onNavigate}
              groupId={groupId}
            />
          )}
        </motion.div>
      ))}
    </motion.nav>
  );
}

/* -------------------------------------------------------------------------- */
/* Theme exports                                                              */
/* -------------------------------------------------------------------------- */

export function ThemeMenuItems() {
  const { mode, setMode } = useTheme();
  return (
    <>
      <DropdownMenuLabel className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        Appearance
      </DropdownMenuLabel>
      {(
        [
          ["light", Sun],
          ["dark", Moon],
          ["system", Monitor],
        ] as const
      ).map(([m, Icon]) => (
        <DropdownMenuItem
          key={m}
          onSelect={() => setMode(m)}
          className={cn("gap-2", mode === m && "font-medium text-primary")}
        >
          <Icon />
          <span className="flex-1">{m[0].toUpperCase() + m.slice(1)}</span>
          <Check className={cn("size-3.5", mode === m ? "opacity-100" : "opacity-0")} />
        </DropdownMenuItem>
      ))}
    </>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { setMode } = useTheme();
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="shrink-0"
      whileTap={reduce ? undefined : { scale: 0.88 }}
      transition={spring}
    >
      <Button
        variant="ghost"
        size="icon"
        className={cn(
          "relative size-9 rounded-full text-muted-foreground hover:text-primary",
          className,
        )}
        aria-label="Toggle light or dark theme"
        onClick={() =>
          setMode(document.documentElement.classList.contains("dark") ? "light" : "dark")
        }
      >
        <Sun className="hidden dark:block" />
        <Moon className="dark:hidden" />
      </Button>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Account                                                                    */
/* -------------------------------------------------------------------------- */

function AccountMenu({ collapsed }: { collapsed?: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: profile } = useProfile(user);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const initial = (profile?.name ?? user?.email ?? "?")[0].toUpperCase();

  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "group flex w-full items-center gap-2.5 rounded-2xl p-2 text-left transition-colors hover:bg-sidebar-accent",
            collapsed && "justify-center",
          )}
          aria-label="Account and theme"
        >
          <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-aurora-1/30 to-aurora-3/20 text-sm font-semibold text-primary ring-1 ring-inset ring-primary/25">
            {profile?.avatarSrc ? (
              <img
                src={profile.avatarSrc}
                alt=""
                className="size-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              initial
            )}
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-sidebar-foreground">
                {profile?.name ?? user?.email}
              </span>
              {profile && (
                <span className="block truncate font-mono text-[10px] text-muted-foreground">
                  {user?.email}
                </span>
              )}
            </span>
          )}
          {!collapsed && (
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5" />
          )}
        </button>
      </DropdownMenuTrigger>
      <AnimatePresence>
        {open && (
          <DropdownMenuContent
            key="account"
            forceMount
            asChild
            align="start"
            side="top"
            className="w-60 rounded-2xl p-1.5 shadow-lift"
          >
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={reduce ? { duration: 0 } : { duration: 0.2, ease: EASE }}
            >
              <ThemeMenuItems />
              <DropdownMenuSeparator className="my-1" />
              <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>
                <UserRound /> Profile
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
                <Settings /> Settings
              </DropdownMenuItem>
              {!isDevAuthBypass && (
                <DropdownMenuItem
                  onSelect={signOut}
                  className="text-destructive focus:text-destructive"
                >
                  <LogOut /> Sign out
                </DropdownMenuItem>
              )}
            </motion.div>
          </DropdownMenuContent>
        )}
      </AnimatePresence>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------- */
/* Top bar                                                                    */
/* -------------------------------------------------------------------------- */

function TopBar({
  path,
  onOpenDrawer,
  onAdd,
  onSearch,
}: {
  path: string;
  onOpenDrawer: () => void;
  onAdd: () => void;
  onSearch: () => void;
}) {
  const reduce = useReducedMotion();
  const segment = path.split("/").filter(Boolean);
  const itemId = segment[0] === "item" ? segment[1] : null;
  const folderId = segment[0] === "folders" ? segment[1] : null;
  const { data: item } = useQuery({ ...itemQuery(itemId ?? ""), enabled: Boolean(itemId) });
  const { data: folders } = useFolders();
  const folder = folderId ? folders?.find((f) => f.id === folderId) : undefined;
  const currentItem = item && item.id === itemId ? item : undefined;
  const label = currentItem
    ? currentItem.site_name || currentItem.domain || currentItem.title
    : folder
      ? folder.name
      : itemId
        ? "Item"
        : folderId
          ? "Folder"
          : labelForPath(path);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border/50 bg-background/70 px-3 backdrop-blur-2xl sm:px-5 lg:px-8">
      <motion.div
        className="md:hidden"
        whileTap={reduce ? undefined : { scale: 0.9 }}
        transition={spring}
      >
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full"
          onClick={onOpenDrawer}
          aria-label="Open menu"
        >
          <Menu />
        </Button>
      </motion.div>

      <Link to="/dashboard" className="flex items-center md:hidden" aria-label="LinkVault home">
        <Logo />
      </Link>

      <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Workspace
        </span>
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" strokeWidth={1.75} />
        <motion.span
          key={path}
          initial={reduce ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: EASE }}
          className="truncate text-sm font-medium text-foreground"
        >
          {label}
        </motion.span>
      </div>
      <div className="flex-1 md:hidden" />

      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-full"
        onClick={onSearch}
        aria-label="Search vault"
        aria-keyshortcuts="Control+K Meta+K"
        title="Search vault (Ctrl K)"
      >
        <Search />
      </Button>

      <ThemeToggle />

      <motion.div
        className="hidden sm:block"
        whileTap={reduce ? undefined : { scale: 0.96 }}
        transition={spring}
      >
        <Button onClick={onAdd} className="ember-glow h-9 gap-2 px-4">
          <Plus /> <span>Add item</span>
        </Button>
      </motion.div>
    </header>
  );
}

/* -------------------------------------------------------------------------- */
/* Mobile drawer                                                              */
/* -------------------------------------------------------------------------- */

function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="mobile-drawer"
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation"
          initial={false}
        >
          <motion.div
            className="absolute inset-0 bg-forest/50 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.aside
            className="absolute inset-y-3 left-3 flex w-[72vw] min-w-[220px] max-w-[300px] flex-col overflow-hidden rounded-[26px] border border-border/70 bg-sidebar/95 shadow-lift backdrop-blur-2xl"
            initial={reduce ? false : { x: "-110%" }}
            animate={{ x: 0 }}
            exit={{ x: "-110%" }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 36 }}
          >
            <div className="noise relative flex h-full flex-col">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"
              />
              <div className="flex h-16 shrink-0 items-center justify-between px-5">
                <Link to="/dashboard" aria-label="LinkVault home" onClick={onClose}>
                  <Logo />
                </Link>
                <motion.div whileTap={reduce ? undefined : { scale: 0.88 }} transition={spring}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 rounded-full"
                    onClick={onClose}
                    aria-label="Close menu"
                  >
                    <X />
                  </Button>
                </motion.div>
              </div>
              <SidebarBody groupId="drawer" onNavigate={onClose} />
              <div className="shrink-0 border-t border-sidebar-border p-3 pb-safe">
                <AccountMenu />
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* Shell                                                                      */
/* -------------------------------------------------------------------------- */

function ShellInner({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const { openAdd } = useAddItem();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const reduce = useReducedMotion();
  const qc = useQueryClient();
  const router = useRouter();

  useEffect(() => setCollapsed(localStorage.getItem("lv-sidebar") === "1"), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPalette((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const toggle = () => {
    localStorage.setItem("lv-sidebar", collapsed ? "0" : "1");
    setCollapsed(!collapsed);
  };

  // Remove expired Trash entries after the first data paint so the cleanup
  // request never competes with the Items query. The database cron does the
  // same cleanup in the background.
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      purgeExpiredTrash()
        .then((removed) => {
          if (!cancelled && removed > 0) void qc.invalidateQueries({ queryKey: ["items"] });
        })
        .catch(() => {
          /* best-effort; the scheduled database cleanup still runs */
        });
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [qc]);

  // Warm the two most-used lists and their route chunks after the first paint,
  // so Dashboard ↔ Items is instant instead of waiting on network + code loads.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void qc.prefetchQuery(itemsQuery({}));
      void qc.prefetchQuery(foldersQuery);
      void router.preloadRoute({ to: "/items" });
      void router.preloadRoute({ to: "/favorites" });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [qc, router]);

  const bottom: NavItem[] = [
    { to: "/dashboard", label: "Home", icon: Home, exact: true },
    { to: "/items", label: "All", icon: Layers, exact: true },
    { to: "/favorites", label: "Favorites", icon: Star },
    { to: "/folders", label: "Folders", icon: Folder },
    { to: "/profile", label: "Profile", icon: UserRound },
  ];

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Floating desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 z-20 hidden h-dvh shrink-0 p-3 md:block",
          collapsed ? "w-[88px]" : "w-[276px]",
        )}
      >
        <motion.div
          layout
          className="glass-strong relative flex h-full flex-col overflow-hidden rounded-[28px] border border-sidebar-border/80 shadow-card"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -left-16 top-10 size-40 rounded-full bg-primary/10 blur-3xl"
          />
          <div
            className={cn(
              "relative flex h-16 shrink-0 items-center px-4",
              collapsed ? "justify-center" : "justify-between",
            )}
          >
            <Link to="/dashboard" aria-label="LinkVault home">
              <Logo collapsed={collapsed} />
            </Link>
            {!collapsed && (
              <motion.div whileTap={reduce ? undefined : { scale: 0.9 }} transition={spring}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 rounded-full"
                  onClick={toggle}
                  aria-label="Collapse sidebar"
                >
                  <ChevronsLeft />
                </Button>
              </motion.div>
            )}
          </div>

          <div className="shrink-0 px-3 pb-1">
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.div whileTap={reduce ? undefined : { scale: 0.94 }} transition={spring}>
                    <Button
                      size="icon"
                      className="size-10 w-full rounded-xl"
                      onClick={() => openAdd()}
                      aria-label="Add item"
                    >
                      <Plus />
                    </Button>
                  </motion.div>
                </TooltipTrigger>
                <TooltipContent side="right">Add item</TooltipContent>
              </Tooltip>
            ) : (
              <Button
                className="ember-glow h-10 w-full justify-start rounded-xl px-3"
                onClick={() => openAdd()}
              >
                <Plus /> Add item
              </Button>
            )}
          </div>

          <SidebarBody collapsed={collapsed} groupId="desktop" />

          <div className="shrink-0 border-t border-sidebar-border p-3">
            {collapsed && (
              <motion.div
                className="mb-1"
                whileTap={reduce ? undefined : { scale: 0.9 }}
                transition={spring}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-full rounded-xl"
                  onClick={toggle}
                  aria-label="Expand sidebar"
                >
                  <ChevronsRight />
                </Button>
              </motion.div>
            )}
            <AccountMenu collapsed={collapsed} />
          </div>
        </motion.div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 aurora opacity-40" />
          <div className="absolute inset-0 grid-lines opacity-[0.14] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_68%)]" />
          <div className="absolute -left-24 top-1/4 size-[380px] rounded-full bg-aurora-1/10 blur-[120px]" />
          <div className="absolute -right-24 bottom-0 size-[340px] rounded-full bg-aurora-3/8 blur-[120px]" />
        </div>
        <TopBar
          path={path}
          onOpenDrawer={() => setDrawer(true)}
          onAdd={() => openAdd()}
          onSearch={() => setPalette(true)}
        />
        <main className="relative mx-auto w-full max-w-[1400px] flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-14 md:pt-9 lg:px-10">
          <motion.div
            key={path}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* Mobile add FAB */}
      <motion.button
        whileTap={reduce ? undefined : { scale: 0.9 }}
        transition={spring}
        onClick={() => openAdd()}
        className="ember-glow fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-5 z-40 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-aurora-4 text-primary-foreground shadow-lift md:hidden"
        aria-label="Add item"
      >
        <Plus className="size-6" strokeWidth={1.75} />
      </motion.button>

      {/* Mobile bottom navigation */}
      <nav
        className="glass-strong fixed inset-x-3 bottom-3 z-30 grid grid-cols-5 rounded-2xl border border-border/70 pb-safe shadow-lift md:hidden"
        aria-label="Bottom"
      >
        {bottom.map((b) => {
          const active = isActive(path, b);
          return (
            <Link
              key={b.to}
              to={b.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              {active && (
                <motion.span
                  layoutId="bottom-active"
                  className="absolute inset-x-4 top-0 h-[3px] rounded-full bg-gradient-to-r from-aurora-3 via-primary to-aurora-4 shadow-[0_0_10px_var(--primary)]"
                  transition={reduce ? { duration: 0 } : pillSpring}
                  aria-hidden
                />
              )}
              <b.icon className="size-5" strokeWidth={1.75} />
              {b.label}
            </Link>
          );
        })}
      </nav>

      <CommandPalette open={palette} onOpenChange={setPalette} />
      <MobileDrawer open={drawer} onClose={() => setDrawer(false)} />
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AddItemProvider>
      <ShellInner>{children}</ShellInner>
    </AddItemProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* Page header                                                                */
/* -------------------------------------------------------------------------- */

export function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
  actionsClassName,
}: {
  title: string;
  description?: string;
  icon?: typeof Clock;
  actions?: ReactNode;
  actionsClassName?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.header
      variants={stagger}
      initial={reduce ? false : "hidden"}
      animate="show"
      className="relative mb-8 pb-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 flex-1">
          <motion.div
            variants={rise}
            className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-primary"
          >
            <span
              className="size-1.5 rounded-full bg-primary shadow-[0_0_12px_var(--primary)]"
              aria-hidden
            />
            LinkVault
            <span className="text-muted-foreground/40">/</span>
            <span className="text-muted-foreground">Workspace</span>
          </motion.div>

          <div className="mt-3 flex items-start gap-3.5 sm:gap-4">
            {Icon && (
              <motion.span
                variants={rise}
                className="relative mt-0.5 grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/20 via-primary/8 to-aurora-3/10 text-primary shadow-[inset_0_1px_0_oklch(1_0_0/10%)] sm:size-14"
              >
                <span aria-hidden className="absolute inset-0 bg-primary/10 blur-xl" />
                <Icon className="relative size-5 sm:size-6" strokeWidth={1.7} />
              </motion.span>
            )}
            <div className="min-w-0">
              <motion.h1
                variants={rise}
                className="font-display text-balance text-[clamp(1.9rem,4vw,3.15rem)] font-semibold leading-[1.02] tracking-[-0.045em]"
              >
                {title}
                <span className="text-primary">.</span>
              </motion.h1>
              {description && (
                <motion.p
                  variants={rise}
                  className="mt-2 max-w-2xl break-words text-balance text-[13px] leading-6 text-muted-foreground sm:text-sm"
                >
                  {description}
                </motion.p>
              )}
            </div>
          </div>
        </div>
        {actions && (
          <motion.div
            variants={rise}
            className={cn("flex flex-wrap items-center gap-2", actionsClassName)}
          >
            {actions}
          </motion.div>
        )}
      </div>
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-border via-primary/25 to-transparent"
      />
    </motion.header>
  );
}

export { LogoMark };
