import { TrendingUp, Briefcase, Zap, PieChart, Target } from "lucide-react";

export type Portfolio = {
  id: string; 
  path: string;
  value: string; 
  name: string;
  icon: React.ComponentType<any>;
};

export const portfolios: Portfolio[] = [
  {
    id: "68a45b0f1ec49f52c1f0c81f",
    path: "/portfolio/68a45b0f1ec49f52c1f0c81f",
    value: "$50K",
    name: "1",
    icon: TrendingUp,
  },
  {
    id: "68a45b0f1ec49f52c1f0c820",
    path: "/portfolio/68a45b0f1ec49f52c1f0c820",
    value: "$55K",
    name: "2",
    icon: Briefcase,
  },
  {
    id: "68a45b0f1ec49f52c1f0c821",
    path: "/portfolio/68a45b0f1ec49f52c1f0c821",
    value: "$35K",
    name: "3",
    icon: Zap,
  },
  {
    id: "68a45b0f1ec49f52c1f0c822",
    path: "/portfolio/68a45b0f1ec49f52c1f0c822",
    value: "$15K",
    name: "4",
    icon: PieChart,
  },
  {
    id: "68bdd500587bf9cab729b671",
    path: "/portfolio/68bdd500587bf9cab729b671",
    value: "$15K",
    name: "5",
    icon: Zap,
  },
  {
    id: "68bdd500587bf9cab729b672",
    path: "/portfolio/68bdd500587bf9cab729b672",
    value: "$25K",
    name: "6",
    icon: Target,
  },
  {
    id: "68bdd500587bf9cab729b673",
    path: "/portfolio/68bdd500587bf9cab729b673",
    value: "$40K",
    name: "7",
    icon: Briefcase,
  },
  {
    id: "68bdd500587bf9cab729b674",
    path: "/portfolio/68bdd500587bf9cab729b674",
    value: "$60K",
    name: "8",
    icon: TrendingUp,
  },
];

export const getPortfolioById = (id?: string) =>
  portfolios.find((p) => p.id === id);

export const DEFAULT_PORTFOLIO_ID = portfolios[0].id;
