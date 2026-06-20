import type { Metadata } from "next";
import { AnalyticsClient, type MetricGroup } from "@/components/analytics/AnalyticsClient";
import { Shield } from "lucide-react";

export const metadata: Metadata = { title: "Acciones Defensivas · FDA" };

const groups: MetricGroup[] = [
  {
    key: "duelos",
    label: "Duelos",
    metrics: ["Tckl", "Int", "Duel%", "FoulCom"],
    color: "#ef4444",
  },
  {
    key: "aereos",
    label: "Aéreos",
    metrics: ["Aerials", "Aerial%"],
    color: "#f59e0b",
  },
  {
    key: "bloqueos",
    label: "Bloqueos",
    metrics: ["Clrnce", "ShtBlk", "Adj Tackles and Interceptions"],
    color: "#3b82f6",
  },
  {
    key: "presion",
    label: "Presión",
    metrics: ["HighPrsrPerOppTouch", "HighTurnoversOP", "HighTOEndGoalOP"],
    color: "#8b5cf6",
  },
];

const icon = <Shield className="w-6 h-6 text-primary" />;

export default function Page() {
  return (
    <AnalyticsClient
      title="Acciones Defensivas"
      description="Análisis de rendimiento defensivo: entradas, intercepciones, duelos y presión"
      icon={icon}
      metricGroups={groups}
    />
  );
}
