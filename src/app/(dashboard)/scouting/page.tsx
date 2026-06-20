import type { Metadata } from "next";
import { ScoutingClient } from "./ScoutingClient";

export const metadata: Metadata = {
  title: "Scouting · FDA",
};

export default function ScoutingPage() {
  return <ScoutingClient />;
}
