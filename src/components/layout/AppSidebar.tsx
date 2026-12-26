import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronsUpDown, CreditCard, LogOut, Settings } from "lucide-react";
import { SubscriptionBadge } from "@/components/common/FeatureGate";
import { UserAvatar } from "@/components/common/Misc";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { appConfig } from "@/config/appConfig";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useNavCounts } from "@/hooks/useWorkspace";
import { TEAM_ROLE } from "@/utils/labels";
import { LogoMark } from "./Logo";
import { NAV_GROUPS } from "./navigation";

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, business, logout } = useAuth();
  const { can, subscription } = useSubscription();
  const { data: counts } = useNavCounts();
  const { isMobile, setOpenMobile } = useSidebar();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    await navigate({ to: "/login" });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="gap-3 p-3">
        <Link to="/dashboard" className="flex items-center gap-2.5 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-sidebar-ring" aria-label={`${appConfig.productName} home`}>
          <LogoMark />
          <span className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
            <span className="block truncate text-sm font-semibold text-sidebar-accent-foreground">{appConfig.productName}</span>
            <span className="block truncate text-[11px] text-sidebar-muted">Real Estate CRM</span>
          </span>
        </Link>
        <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/50 px-2.5 py-2 group-data-[collapsible=icon]:hidden">
          <p className="text-[10px] font-medium uppercase tracking-wider text-sidebar-muted">Business</p>
          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium text-sidebar-accent-foreground">{business?.name ?? "—"}</p>
            {subscription && <SubscriptionBadge planId={subscription.planId} className="border-transparent" />}
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => {
            if (item.to === "/team" && user?.role !== "business_owner") return false;
            return !item.feature || can(item.feature);
          });
          if (items.length === 0) return null;
          return (
            <SidebarGroup key={group.label} className="py-1">
              <SidebarGroupLabel className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
                    const count = item.count ? (counts?.[item.count] ?? 0) : 0;
                    return (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton
                          asChild
                          isActive={active}
                          tooltip={item.title}
                          className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:hover:bg-sidebar-primary"
                        >
                          <Link to={item.to} onClick={() => isMobile && setOpenMobile(false)} aria-current={active ? "page" : undefined}>
                            <item.icon aria-hidden />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                        {count > 0 && (
                          <SidebarMenuBadge className={item.ai ? "bg-ai text-ai-foreground" : "bg-destructive text-destructive-foreground"}>
                            <span className="sr-only">{item.count === "overdueFollowUps" ? "overdue: " : "awaiting approval: "}</span>
                            {count}
                          </SidebarMenuBadge>
                        )}
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" tooltip="Account" className="data-[state=open]:bg-sidebar-accent">
                  <UserAvatar name={user?.fullName ?? "User"} size="sm" />
                  <span className="grid min-w-0 flex-1 text-left leading-tight">
                    <span className="truncate text-sm font-medium text-sidebar-accent-foreground">{user?.fullName ?? "User"}</span>
                    <span className="truncate text-xs text-sidebar-muted">{user ? TEAM_ROLE[user.role].label : ""}</span>
                  </span>
                  <ChevronsUpDown className="ml-auto size-4 text-sidebar-muted" aria-hidden />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "top" : "right"} align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="truncate text-sm font-medium">{user?.fullName}</p>
                  <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link to="/settings"><Settings /> Settings</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/billing"><CreditCard /> Billing</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
