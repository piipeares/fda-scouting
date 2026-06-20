import type { Metadata } from "next";
import { EquipoClient } from "./EquipoClient";

export const metadata: Metadata = {
  title: "Análisis de Equipo · FDA",
};

export default function AnalisisEquipoPage() {
  return <EquipoClient />;
}
