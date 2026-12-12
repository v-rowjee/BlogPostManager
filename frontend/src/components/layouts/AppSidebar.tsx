import {
  BookOpen,
  Compass,
  House,
  LogIn,
  LogOut,
  PenLine,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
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
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth.store";

const collapsedMenuButtonClassName =
  "transition-[width,height,padding,border-radius] duration-300 ease-in-out [&_svg]:transition-[width,height] [&_svg]:duration-300 [&_svg]:ease-in-out group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-10! group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-xl group-data-[collapsible=icon]:p-0! group-data-[collapsible=icon]:[&_svg]:size-5 group-data-[collapsible=icon]:[&>span:last-child]:hidden";

export default function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);

  const discoverItems = [
    { title: "Home", url: "/", icon: House },
    { title: "Explore", url: "/explore", icon: Compass },
  ];

  const accountItems = isAuthenticated
    ? [
        { title: "Write a story", url: "/posts/create", icon: PenLine },
        { title: "My stories", url: "/my-posts", icon: BookOpen },
        { title: "My profile", url: "/profile", icon: UserRound },
      ]
    : [
        { title: "Log in", url: "/login", icon: LogIn },
        { title: "Create account", url: "/register", icon: UserPlus },
      ];

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <Sidebar collapsible="none" className="border-r border-sky-100">
      <SidebarHeader className="px-4 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-sky-800 text-lg font-bold text-white">
            f
          </div>
          <span className="text-2xl font-bold tracking-tight text-slate-900">
            folio<span className="text-sky-600">.</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Discover
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {discoverItems.map((item) => {
                const active = location.pathname === item.url;

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      render={<Link to={item.url} />}
                      isActive={active}
                      aria-label={item.title}
                      tooltip={item.title}
                      className={`h-10 text-slate-600 hover:bg-sky-50 hover:text-sky-900 data-[active=true]:bg-sky-100 data-[active=true]:text-sky-900 ${collapsedMenuButtonClassName}`}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            {isAuthenticated ? "Your space" : "Get started"}
          </SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {accountItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    render={<Link to={item.url} />}
                    isActive={location.pathname === item.url}
                    aria-label={item.title}
                    tooltip={item.title}
                    className={`h-10 text-slate-600 hover:bg-sky-50 hover:text-sky-900 data-[active=true]:bg-sky-100 data-[active=true]:text-sky-900 ${collapsedMenuButtonClassName}`}
                  >
                    <item.icon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sky-100 p-3">
        {isAuthenticated ? (
          <>
            <div className="flex items-center gap-3 rounded-lg p-2 group-data-[collapsible=icon]:justify-center">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sky-100 font-semibold text-sky-800">
                {user?.firstName?.charAt(0)?.toUpperCase() ?? "U"}
              </div>
              <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
            </div>

            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={handleLogout}
                  aria-label="Log out"
                  tooltip="Log out"
                  className={`text-slate-500 hover:bg-red-50 hover:text-red-600 ${collapsedMenuButtonClassName}`}
                >
                  <LogOut />
                  <span>Log out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </>
        ) : (
          <div className="group-data-[collapsible=icon]:hidden">
            <p className="mb-2 px-2 text-xs leading-5 text-slate-500">
              Have something worth sharing?
            </p>
            <Button
              onClick={() => navigate("/register")}
              className="w-full bg-sky-800 text-white hover:bg-sky-900"
              size="sm"
            >
              Join Folio
            </Button>
          </div>
        )}
      </SidebarFooter>

    </Sidebar>
  );
}
