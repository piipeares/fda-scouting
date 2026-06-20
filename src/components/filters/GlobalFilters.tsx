"use client";

import { useFilterStore } from "@/stores/filter-store";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Crosshair, Filter } from "lucide-react";

export function GlobalFilters() {
  const {
    seasons,
    leagues,
    positionLevel,
    dataScale,
    setSeasons,
    setLeagues,
    setPositionLevel,
    setDataScale,
  } = useFilterStore();

  return (
    <Card className="border-border bg-card">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <Filter className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium">Filtros globales</span>
      </div>
      <div className="p-4 space-y-4">
        <p className="text-sm text-muted-foreground">
          Los filtros dinámicos se cargarán cuando los datos estén disponibles.
        </p>
      </div>
    </Card>
  );
}
