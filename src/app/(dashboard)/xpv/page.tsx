import type { Metadata } from "next";
import { AnalyticsClient, type MetricGroup } from "@/components/analytics/AnalyticsClient";
import { BarChart3 } from "lucide-react";

export const metadata: Metadata = { title: "xPV · FDA" };

const groups: MetricGroup[] = [
  {
    key: "total",
    label: "Total",
    metrics: ["xPVAdded", "xPVPasses", "xPVTakeOns"],
    color: "#22c55e",
  },
  {
    key: "defensa",
    label: "Defensa",
    metrics: ["xPVTackle", "xPVInt", "xPVBallRecov"],
    color: "#3b82f6",
  },
  {
    key: "perdidas",
    label: "Pérdidas",
    metrics: ["xPVBallsLost"],
    color: "#ef4444",
  },
  {
    key: "centros",
    label: "Centros",
    metrics: ["xPVCrosses"],
    color: "#f59e0b",
  },
];

const icon = <BarChart3 className="w-6 h-6 text-primary" />;

export default function Page() {
  return (
    <AnalyticsClient
      title="xPV — Valor de Posesión Esperado"
      description="Análisis de contribución ofensiva y defensiva medida en Expected Possession Value (xPV)"
      icon={icon}
      metricGroups={groups}
    />
  );
}
