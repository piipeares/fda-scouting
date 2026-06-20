import {
  Crosshair,
  BarChart3,
  Users,
  Target,
  Goal,
  Shield,
  Map,
  Zap,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: number;
}

export const mainNavItems: NavItem[] = [
  {
    title: "Scouting",
    href: "/scouting",
    icon: Crosshair,
  },
  {
    title: "Mercado de Pases",
    href: "/mercado-pases",
    icon: TrendingUp,
  },
  {
    title: "Análisis de Equipo",
    href: "/analisis-equipo",
    icon: Users,
  },
];

export const analyticsNavItems: NavItem[] = [
  {
    title: "Puntos Esperados",
    href: "/analytics/puntos-esperados",
    icon: Target,
  },
  {
    title: "Saques de Arco",
    href: "/analytics/saques-arco",
    icon: Goal,
  },
  {
    title: "Zonas de Control",
    href: "/analytics/zonas-control",
    icon: Map,
  },
  {
    title: "Remates",
    href: "/analytics/remates",
    icon: Zap,
  },
  {
    title: "Acciones Defensivas",
    href: "/analytics/acciones-defensivas",
    icon: Shield,
  },
  {
    title: "xPV",
    href: "/xpv",
    icon: BarChart3,
  },
];

export const allNavItems = [...mainNavItems, ...analyticsNavItems];
