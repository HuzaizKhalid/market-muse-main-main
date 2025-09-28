import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { BarChart3 ,ChevronRight  } from "lucide-react";

export function ReportsTable({ portfolioId, portfolioName }: { portfolioId: string; portfolioName: string }) {
  return (
    <Card className="flex flex-col justify-between p-4 transition rounded-xl gap-5">
      {/* Weekly Report */}
      <Card className="flex items-center justify-between border-none bg-transparent">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-blue-500" />
          <span>
            Reports for <span className="font-semibold">Portfolio {portfolioName}</span>
          </span>
        </div>
        <Link
          to={`/reports/weekly/${portfolioId}/${encodeURIComponent(portfolioName)}`}
          className="text-blue-500 hover:underline font-medium flex items-center"
        >
          Weekly Report <ChevronRight size={20} />
        </Link>
      </Card>

      {/* Monthly Report */}
      <Card className="flex items-center justify-between border-none bg-transparent">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-green-500" />
          <span>
            Reports for <span className="font-semibold">Portfolio {portfolioName}</span>
          </span>
        </div>
        <Link
          to={`/reports/monthly/${portfolioId}/${encodeURIComponent(portfolioName)}`}
          className="text-green-500 hover:underline font-medium flex items-center"
        >
          Monthly Report <ChevronRight size={20} />
        </Link>
      </Card>
    </Card>
  );
}
