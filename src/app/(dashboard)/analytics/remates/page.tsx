import type { Metadata } from "next";
import { AnalyticsClient, type MetricGroup } from "@/components/analytics/AnalyticsClient";
import { Zap } from "lucide-react";

export const metadata: Metadata = { title: "Remates · FDA" };

const groups: MetricGroup[] = [
  {
    key: "volumen",
    label: "Volumen",
    metrics: ["Shot", "SOG", "ShtInBox", "ShtOBox"],
    color: "#f59e0b",
  },
  {
    key: "eficiencia",
    label: "Eficiencia",
    metrics: ["ShotConv", "NPxG", "xG/Shot", "Goal"],
    color: "#22c55e",
  },
  {
    key: "distancia",
    label: "Distancia",
    metrics: ["ShotDist", "CarryDist"],
    color: "#3b82f6",
  },
];

const icon = <Zap className="w-6 h-6 text-primary" />;

export default function Page() {
  return (
    <AnalyticsClient
      title="Remates"
      description="Análisis de volumen, eficiencia y distribución de remates por jugador"
      icon={icon}
      metricGroups={groups}
    />
  );
}
