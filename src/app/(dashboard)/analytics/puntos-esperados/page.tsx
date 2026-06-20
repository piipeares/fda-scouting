import type { Metadata } from "next";
import { AnalyticsClient, type MetricGroup } from "@/components/analytics/AnalyticsClient";
import { Target } from "lucide-react";

export const metadata: Metadata = { title: "Puntos Esperados · FDA" };

const groups: MetricGroup[] = [
  {
    key: "finalizacion",
    label: "Finalización",
    metrics: ["NPxG", "Goal", "GoalExPnPer90", "xGSeq", "xG/Shot"],
    color: "#22c55e",
  },
  {
    key: "remates",
    label: "Remates",
    metrics: ["Shot", "SOG", "ShotConv"],
    color: "#f59e0b",
  },
];

const icon = <Target className="w-6 h-6 text-primary" />;

export default function Page() {
  return (
    <AnalyticsClient
      title="Puntos Esperados"
      description="Análisis de goles esperados (NPxG), goles reales, y eficiencia de finalización"
      icon={icon}
      metricGroups={groups}
    />
  );
}
