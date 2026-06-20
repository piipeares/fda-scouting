"use client";

import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { MobileNav } from "./MobileNav";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 pb-16 lg:pb-0">
        <TopBar />
        <main className="flex-1 px-4 lg:px-6 py-6">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
