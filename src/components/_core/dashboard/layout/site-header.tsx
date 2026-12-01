"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import { Menu as MenuIcon, LogOut, UserRound } from "lucide-react";
import { Menu } from "@base-ui/react/menu";

import {
  AngleSVG,
  AppointmentSVG,
  CarePlanSVG,
  DashboardSVG,
  HealthRecordSVG,
  MyProvidersSVG,
  NotificationsSVG,
  PaymentsSVG,
  SettingsSVG,
} from "@/components/_core/dashboard/svg";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useLogout } from "@/features/auth/use-logout";
import { useAuthStore } from "@/stores/auth";

const navItems: {
  label: string;
  href: string;
  icon: ComponentType;
  exact?: boolean;
}[] = [
    { label: "Dashboard", href: "/dashboard", icon: DashboardSVG, exact: true },
    { label: "Care Plan", href: "/dashboard/care-plan", icon: CarePlanSVG },
    { label: "Appointments", href: "/dashboard/appointments", icon: AppointmentSVG },
    { label: "My Providers", href: "/dashboard/providers", icon: MyProvidersSVG },
    { label: "Health Record", href: "/dashboard/health-record", icon: HealthRecordSVG },
    { label: "Payments", href: "/dashboard/payments", icon: PaymentsSVG },
    { label: "Settings", href: "/dashboard/profile", icon: SettingsSVG },
  ];

function itemIsActive(pathname: string, item: (typeof navItems)[number]) {
  return item.exact ? pathname === item.href : pathname.startsWith(item.href);
}

const menuItemClassName =
  "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium outline-none";

function menuItemClass(active: boolean) {
  return cn(
    menuItemClassName,
    active
      ? "bg-healiu-blue text-white data-highlighted:bg-healiu-blue"
      : "text-healiu-dark data-highlighted:bg-[#F4F7FB]",
  );
}

function AccountMenu() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useLogout();

  function handleLogout() {
    logout.mutate(undefined, {
      onSettled: () => {
        router.push("/auth/sign-in");
      },
    });
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Account menu"
        className="group flex h-10 items-center gap-4 rounded-md border border-[#E4E8EE] bg-white py-1 pr-1.5 pl-1 hover:bg-[#F7F9FC] data-popup-open:bg-[#F7F9FC]"
      >
        <span className="relative size-8 overflow-hidden rounded-lg bg-[#F4B4B4]">
          <Image
            src="/images/pngs/patient-avatar.jpg"
            alt=""
            fill
            sizes="32px"
            className="origin-center scale-[1.35] object-cover"
          />
        </span>
        <span className="inline-flex transition-transform group-data-popup-open:rotate-180">
          <AngleSVG />
        </span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="z-50" side="bottom" align="end" sideOffset={8}>
          <Menu.Popup className="w-64 origin-top-right rounded-xl border border-[#E4E8EE] bg-white p-1.5 shadow-[0_16px_40px_rgba(16,40,68,0.14)] outline-none transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            {user ? (
              <div className="px-3 py-2">
                <p className="truncate text-sm font-semibold text-healiu-dark-dark">
                  {user.name || "Account"}
                </p>
                <p className="truncate text-xs text-healiu-dark">{user.email}</p>
              </div>
            ) : null}

            <Menu.Item
              className={menuItemClass(pathname.startsWith("/dashboard/profile"))}
              render={<Link href="/dashboard/profile" />}
            >
              <UserRound className="size-4 shrink-0" />
              Profile
            </Menu.Item>

            <Menu.Separator className="my-1 h-px bg-[#E7EEF6]" />

            <Menu.Item
              className={cn(
                menuItemClassName,
                "text-[#C24141] data-highlighted:bg-[#FDECEC]",
              )}
              disabled={logout.isPending}
              onClick={handleLogout}
            >
              <LogOut className="size-4 shrink-0" />
              {logout.isPending ? "Signing out..." : "Logout"}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E7EEF6] bg-white">
      <div className="grid h-16 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link href="/dashboard" className="shrink-0">
          <Image
            src="/images/svgs/khoren-logo.svg"
            alt="Khoren"
            width={135}
            height={48}
            className="h-8 w-auto"
            priority
          />
        </Link>

        <nav
          className="col-start-2 hidden min-w-0 overflow-x-auto lg:flex scrollbar-none [&::-webkit-scrollbar]:hidden"
          style={{ justifyContent: "safe center" }}
          aria-label="Patient"
        >
          <ul className="flex w-max items-center gap-0.5 rounded-full bg-[#F4F7FB] p-1">
            {navItems.map((item) => {
              const active = itemIsActive(pathname, item);
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors",
                      active
                        ? "bg-healiu-blue text-white"
                        : "text-healiu-dark hover:bg-white hover:text-healiu-dark-dark",
                    )}
                  >
                    <span className="inline-flex size-5 shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full">
                      <Icon />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="col-start-3 flex shrink-0 items-center gap-1.5">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              className="flex size-9 items-center justify-center rounded-full text-healiu-dark hover:bg-[#F4F7FB] lg:hidden"
              aria-label="Open menu"
            >
              <MenuIcon className="size-4" />
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[min(100%,20rem)] gap-0 bg-white p-0"
            >
              <SheetHeader className="border-b border-[#E7EEF6] px-5 py-5 text-left">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <Image
                  src="/images/svgs/khoren-logo.svg"
                  alt="Khoren"
                  width={135}
                  height={48}
                  className="h-8 w-auto"
                />
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-3 py-4" aria-label="Patient">
                {navItems.map((item) => {
                  const active = itemIsActive(pathname, item);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-healiu-blue text-white"
                          : "text-healiu-dark hover:bg-[#F4F7FB]",
                      )}
                    >
                      <span className="inline-flex size-5 shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full">
                        <Icon />
                      </span>
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>
          <button
            type="button"
            aria-label="Notifications"
            className="flex size-10 items-center justify-center rounded-xl bg-[#F3F5F8] text-[#1C242F] hover:bg-[#E8EDF3]"
          >
            <span className="inline-flex size-4.5 shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full">
              <NotificationsSVG />
            </span>
          </button>
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
