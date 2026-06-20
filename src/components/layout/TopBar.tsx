"use client";

import { usePathname } from "next/navigation";
import { allNavItems } from "@/data/constants/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Sidebar } from "./Sidebar";

export function TopBar() {
  const pathname = usePathname();
  const currentPage = allNavItems.find((item) => item.href === pathname);

  return (
    <header className="sticky top-0 z-50 flex items-center h-16 gap-4 px-4 lg:px-6 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Mobile menu */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden text-muted-foreground"
          >
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="p-0 w-64">
          <Sidebar />
        </SheetContent>
      </Sheet>

      {/* Page title */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <h2 className="text-sm font-semibold text-foreground truncate">
          {currentPage?.title ?? "FDA Scouting"}
        </h2>
      </div>

      {/* Search */}
      <div className="hidden sm:flex items-center gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar jugador..."
            className="w-56 h-9 pl-9 text-sm bg-secondary border-border text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>
    </header>
  );
}
