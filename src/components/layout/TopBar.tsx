import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, Building2, ChevronRight, LogOut, Search, Settings, User } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/common/States";
import { UserAvatar } from "@/components/common/Misc";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useLeads } from "@/hooks/useLeads";
import { useProperties } from "@/hooks/useProperties";
import { useSubscription } from "@/hooks/useSubscription";
import { useMarkAllRead, useNotifications } from "@/hooks/useWorkspace";
import { cn } from "@/lib/utils";
import { relativeTime } from "@/utils/formatters";
import { ALL_NAV_ITEMS, navItemForPath } from "./navigation";

function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { can } = useSubscription();
  const leads = useLeads();
  const properties = useProperties();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <>
      <Button variant="outline" className="h-9 w-9 justify-start gap-2 bg-card px-0 text-muted-foreground sm:w-56 sm:px-3 lg:w-72" onClick={() => setOpen(true)} aria-label="Search leads, properties and pages">
        <Search className="mx-auto sm:mx-0" />
        <span className="hidden flex-1 text-left font-normal sm:inline">Search…</span>
        <kbd className="hidden rounded border bg-muted px-1.5 text-[10px] font-medium lg:inline">Ctrl K</kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search leads, properties and pages…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {ALL_NAV_ITEMS.filter((i) => !i.feature || can(i.feature)).map((item) => (
              <CommandItem key={item.to} value={`page ${item.title}`} onSelect={() => go(() => void navigate({ to: item.to }))}>
                <item.icon /> {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
          {leads.data && leads.data.length > 0 && (
            <CommandGroup heading="Leads">
              {leads.data.map((lead) => (
                <CommandItem key={lead.id} value={`${lead.name} ${lead.id} ${lead.phone}`} onSelect={() => go(() => void navigate({ to: "/leads/$leadId", params: { leadId: lead.id } }))}>
                  <User /> {lead.name}
                  <span className="ml-auto text-xs text-muted-foreground">{lead.id}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {properties.data && properties.data.length > 0 && (
            <CommandGroup heading="Properties">
              {properties.data.map((p) => (
                <CommandItem key={p.id} value={`${p.name} ${p.id} ${p.location}`} onSelect={() => go(() => void navigate({ to: "/properties/$propertyId", params: { propertyId: p.id } }))}>
                  <Building2 /> {p.name}
                  <span className="ml-auto text-xs text-muted-foreground">{p.location}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}

const LINKS = {
  leads: "/leads",
  "follow-ups": "/follow-ups",
  "ai-insights": "/ai-insights",
  "site-visits": "/site-visits",
  "call-history": "/call-history",
} as const;

function Notifications() {
  const { data, isError } = useNotifications();
  const markAll = useMarkAllRead();
  const [open, setOpen] = useState(false);
  const unread = data?.filter((n) => !n.read).length ?? 0;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}>
          <Bell />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-destructive ring-2 ring-card" aria-hidden />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2.5">
          <p className="text-sm font-semibold">Notifications</p>
          <Button variant="ghost" size="xs" disabled={unread === 0 || markAll.isPending} onClick={() => markAll.mutate(undefined)}>
            Mark all as read
          </Button>
        </div>
        {isError ? (
          <EmptyState title="Notifications unavailable" description="The notifications endpoint is not connected." className="py-8" />
        ) : !data || data.length === 0 ? (
          <EmptyState title="You're all caught up" className="py-8" />
        ) : (
          <ul className="max-h-80 overflow-y-auto">
            {data.map((n) => (
              <li key={n.id} className="border-b last:border-0">
                <Link to={LINKS[n.link]} onClick={() => setOpen(false)} className="flex gap-2.5 px-3 py-2.5 hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{n.title}</span>
                    <span className="block text-xs text-muted-foreground">{n.description}</span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{relativeTime(n.createdAt)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function TopBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const item = navItemForPath(pathname);
  const isDetail = item ? pathname !== item.to : false;

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur-sm sm:px-5">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <div className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden />
      <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
        <ol className="flex items-center gap-1 text-sm">
          <li className="hidden text-muted-foreground md:block">
            <Link to="/dashboard" className="hover:text-foreground">Home</Link>
          </li>
          {item && (
            <>
              <ChevronRight className="hidden size-3.5 text-muted-foreground md:block" aria-hidden />
              <li className={cn("truncate", isDetail ? "text-muted-foreground" : "font-semibold text-foreground")}>
                {isDetail ? <Link to={item.to} className="hover:text-foreground">{item.title}</Link> : <span aria-current="page">{item.title}</span>}
              </li>
            </>
          )}
          {isDetail && (
            <>
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              <li className="truncate font-semibold text-foreground" aria-current="page">{decodeURIComponent(pathname.split("/").pop() ?? "")}</li>
            </>
          )}
        </ol>
      </nav>
      <GlobalSearch />
      <Notifications />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="Open user menu">
            <UserAvatar name={user?.fullName ?? "User"} size="sm" className="size-8" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <p className="truncate text-sm font-medium">{user?.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/settings"><Settings /> Settings</Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => void logout().then(() => navigate({ to: "/login" }))}>
            <LogOut /> Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
