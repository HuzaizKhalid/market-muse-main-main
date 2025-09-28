import { ReportsTable } from "@/components/ReportsTable";
import { portfolios, getPortfolioById } from "@/data/PortfolioList";
import { useParams } from "react-router-dom";
import {
  usePortfolioHoldings,
  usePortfolioSummary,
} from "@/hooks/usePortfolio";

export default function ReportsPage() {
  const { portfolioId } = useParams();
  const selectedPortfolio = portfolioId ? getPortfolioById(portfolioId) : null;
  const listToRender = selectedPortfolio ? [selectedPortfolio] : portfolios;

  const { isLoading } = usePortfolioHoldings(portfolioId);
  const summary = usePortfolioSummary(portfolioId);

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">
          Portfolio`s Reports , Monthly & Weekly
        </h1>
        <p className="text-muted-foreground">Loading portfolios...</p>
      </div>
    );
  }

  if (summary.isError) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">
          Portfolio`s Reports , Monthly & Weekly
        </h1>
        <p className="text-red-500">Failed to load portfolios.</p>
      </div>
    );
  }

  if (!listToRender.length) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-4">
          Portfolio`s Reports , Monthly & Weekly
        </h1>
        <p className="text-muted-foreground">No portfolio found.</p>
      </div>
    );
  }

  return (
    <div className="p-6 flex flex-col gap-5">
      <h1 className="text-2xl font-bold mb-2">
        Portfolio`s Reports , Monthly & Weekly
      </h1>

      {listToRender.map((p) => (
        <div key={p.id} className="flex flex-col gap-5">
          {/* <h2 className="text-xl font-semibold">Portfolio ({p.id})</h2> */}
          <ReportsTable portfolioId={p.id} portfolioName={p.name} />
        </div>
      ))}
    </div>
  );
}
