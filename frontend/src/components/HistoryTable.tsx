import { Card } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { History, ChevronRight } from "lucide-react";

export function HistoryTable({ portfolioId, portfolioName }: { portfolioId: string; portfolioName: string }) {
  return (
    <Card className="flex flex-col justify-between p-4 transition rounded-xl gap-5">
      {/* Bi-Weekly History */}
      <Card className="flex items-center justify-between border-none bg-transparent">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-purple-500" />
          <span>
            History for <span className="font-semibold">Portfolio {portfolioName}</span>
          </span>
        </div>
        <Link
          to={`/history/biweekly/${portfolioId}/${encodeURIComponent(portfolioName)}`}
          className="text-purple-500 hover:underline font-medium flex items-center"
        >
          Bi-Weekly History <ChevronRight size={20} />
        </Link>
      </Card>

      {/* Monthly History */}
      <Card className="flex items-center justify-between border-none bg-transparent">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-orange-500" />
          <span>
            History for <span className="font-semibold">Portfolio {portfolioName}</span>
          </span>
        </div>
        <Link
          to={`/history/monthly/${portfolioId}/${encodeURIComponent(portfolioName)}`}
          className="text-orange-500 hover:underline font-medium flex items-center"
        >
          Monthly History <ChevronRight size={20} />
        </Link>
      </Card>
    </Card>
  );
}