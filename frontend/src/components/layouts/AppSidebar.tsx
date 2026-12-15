import {
  BookOpen,
  ChevronsUpDown,
  House,
  LogIn,
  LogOut,
  PenLine,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import Wordmark from "@/components/shared/Wordmark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth.store";

const NAV_ROW =
  "h-9 gap-2.5 px-2.5 text-[14px] text-secondary-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground data-active:bg-accent data-active:text-accent-foreground [&_svg]:size-4 [&_svg]:stroke-[1.75] [&_svg]:text-muted-foreground data-active:[&_svg]:text-accent-foreground";

const GROUP_LABEL =
  "h-auto px-2.5 pb-2 text-xs font-normal text-muted-foreground";

export default function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { setOpenMobile } = useSidebar();

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);

  const readItems = [{ title: "Home", url: "/", icon: House }];

  const accountItems = isAuthenticated
    ? [
        { title: "Write a story", url: "/posts/create", icon: PenLine },
        { title: "My stories", url: "/my-posts", icon: BookOpen },
        { title: "Profile", url: "/profile", icon: UserRound },
      ]
    : [
        { title: "Log in", url: "/login", icon: LogIn },
        { title: "Create account", url: "/register", icon: UserPlus },
      ];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const renderItems = (items: typeof readItems) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton
          render={<Link to={item.url} onClick={() => setOpenMobile(false)} />}
          isActive={location.pathname === item.url}
          className={NAV_ROW}
        >
          <item.icon aria-hidden="true" />
          <span>{item.title}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  const initials =
    `${user?.firstName?.charAt(0) ?? ""}${user?.lastName?.charAt(0) ?? ""}`.toUpperCase() ||
    "U";

  return (
    <Sidebar collapsible="none" className="border-r border-sidebar-border">
      <SidebarHeader className="px-5 pt-6 pb-4">
        <Link
          to="/"
          onClick={() => setOpenMobile(false)}
          className="w-fit rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Folio home"
        >
          <Wordmark />
        </Link>
      </SidebarHeader>

      <SidebarContent className="gap-0 px-2.5">
        <SidebarGroup className="p-0 pt-4">
          <SidebarGroupLabel className={GROUP_LABEL}>Read</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">{renderItems(readItems)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="p-0 pt-6">
          <SidebarGroupLabel className={GROUP_LABEL}>
            {isAuthenticated ? "Write" : "Account"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {renderItems(accountItems)}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border p-2.5">
        {isAuthenticated ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  aria-label="Open account menu"
                  className="h-auto w-full justify-start gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-muted"
                />
              }
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-medium text-accent-foreground">
                {initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-foreground">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {user?.email}
                </span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="end" className="min-w-48">
              <DropdownMenuItem
                onClick={() => void handleLogout()}
                className="text-destructive focus:bg-red-50 focus:text-destructive"
              >
                <LogOut />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div className="px-2.5 py-2">
            <p className="text-[13px] leading-5 text-secondary-foreground">
              Write and publish your own stories
            </p>
            <Button
              onClick={() => {
                setOpenMobile(false);
                navigate("/register");
              }}
              className="mt-3 h-9 w-full"
            >
              Join Folio
            </Button>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
