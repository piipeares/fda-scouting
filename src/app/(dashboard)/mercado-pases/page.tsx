import type { Metadata } from "next";
import { MercadoPasesClient } from "./MercadoPasesClient";

export const metadata: Metadata = {
  title: "Mercado de Pases · FDA",
};

export default function MercadoPasesPage() {
  return <MercadoPasesClient />;
}
