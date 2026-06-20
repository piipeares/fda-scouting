import type { Metadata } from "next";
import { AnalyticsClient, type MetricGroup } from "@/components/analytics/AnalyticsClient";
import { Map } from "lucide-react";

export const metadata: Metadata = { title: "Zonas de Control · FDA" };

const groups: MetricGroup[] = [
  {
    key: "recuperaciones",
    label: "Recuperaciones",
    metrics: ["Recovery", "RcvryA3", "RcvryM3", "RcvryD3"],
    color: "#22c55e",
  },
  {
    key: "progresion",
    label: "Progresión",
    metrics: ["ProgCarry", "ProgPass", "Carry10+", "CarriesPer90", "CarryDist"],
    color: "#3b82f6",
  },
  {
    key: "pases",
    label: "Pases",
    metrics: ["PsCmpToA3", "PsCmp", "Pass%", "LgBallCp"],
    color: "#f59e0b",
  },
];

const icon = <Map className="w-6 h-6 text-primary" />;

export default function Page() {
  return (
    <AnalyticsClient
      title="Zonas de Control"
      description="Análisis de recuperaciones, progresión de balón y pases por zonas del campo"
      icon={icon}
      metricGroups={groups}
    />
  );
}
