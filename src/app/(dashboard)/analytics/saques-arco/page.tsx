import type { Metadata } from "next";
import { AnalyticsClient, type MetricGroup } from "@/components/analytics/AnalyticsClient";
import { Goal } from "lucide-react";

export const metadata: Metadata = { title: "Saques de Arco · FDA" };

const groups: MetricGroup[] = [
  {
    key: "atajadas",
    label: "Atajadas",
    metrics: ["Saves", "Save%", "SavesAlt", "Save1On1"],
    color: "#22c55e",
  },
  {
    key: "goles",
    label: "Goles recibidos",
    metrics: ["GoalCncd", "NPxGAg", "ExpGAg", "xGOTConc"],
    color: "#ef4444",
  },
  {
    key: "saques",
    label: "Saques",
    metrics: ["GoalKick", "GlKckScs", "LgBall", "LgBallCp"],
    color: "#3b82f6",
  },
  {
    key: "barrida",
    label: "Barrida",
    metrics: ["Sweepers", "SvOutBox", "SvInBox"],
    color: "#f59e0b",
  },
];

const icon = <Goal className="w-6 h-6 text-primary" />;

export default function Page() {
  return (
    <AnalyticsClient
      title="Saques de Arco"
      description="Análisis de rendimiento de arqueros: atajadas, goles recibidos, distribución y juego aéreo"
      icon={icon}
      metricGroups={groups}
      useGkData={true}
    />
  );
}
