"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { mainNavItems, analyticsNavItems } from "@/data/constants/navigation";
import { Crosshair, ChevronRight } from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-border bg-sidebar">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-6 h-16 shrink-0 border-b border-border">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
          <Crosshair className="w-4 h-4 text-white" />
        </div>
        <div>
          <h1 className="text-sm font-semibold text-foreground leading-tight">
            FDA Scouting
          </h1>
          <p className="text-[11px] text-sidebar-foreground leading-tight">
            Football Intelligence
          </p>
        </div>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-sidebar-foreground uppercase tracking-wider mb-2">
            Principal
          </p>
          {mainNavItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full justify-start gap-3 px-3 h-10 text-sm font-normal",
                    isActive
                      ? "bg-sidebar-accent text-foreground"
                      : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent"
                  )}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.title}</span>
                  {isActive && (
                    <ChevronRight className="w-3.5 h-3.5 ml-auto text-primary" />
                  )}
                </Button>
              </Link>
            );
          })}
        </nav>

        <Separator className="my-4" />

        <nav className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-sidebar-foreground uppercase tracking-wider mb-2">
            Analíticas
          </p>
          {analyticsNavItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    "w-full justify-start gap-3 px-3 h-9 text-sm font-normal",
                    isActive
                      ? "bg-sidebar-accent text-foreground"
                      : "text-sidebar-foreground hover:text-foreground hover:bg-sidebar-accent"
                  )}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.title}</span>
                </Button>
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-border">
        <p className="text-[11px] text-sidebar-foreground">
          FDA Scouting &copy; 2026
        </p>
      </div>
    </aside>
  );
}
