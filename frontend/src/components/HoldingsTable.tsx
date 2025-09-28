import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SquarePen, Trash2 } from "lucide-react";

interface Holding {
  id: string;
  symbol: string;
  name: string;
  type?: string;
  shares: number;
  currentPrice: number;
  avgCost: number;
  marketValue: number;
  gainLoss: number;
  gainLossPercent: number;
  dayChange: number;
  dayChangePercent: number;
}

interface HoldingsTableProps {
  holdings: Holding[];
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export const HoldingsTable = ({ holdings, onEdit, onDelete }: HoldingsTableProps) => {
  const sortedHoldings = [...holdings].sort((a, b) => b.marketValue - a.marketValue);

  return (
    <Card className="p-6 bg-gradient-to-br from-card to-card/80 border-border shadow-lg">
      <h2 className="text-xl font-semibold mb-4 text-foreground">Holdings</h2>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border">
              <TableHead className="text-muted-foreground">Symbol</TableHead>
              <TableHead className="text-muted-foreground">Type</TableHead>
              <TableHead className="text-muted-foreground">Current Price</TableHead>
              <TableHead className="text-muted-foreground">Quantity</TableHead>
              <TableHead className="text-muted-foreground">Total Current Value</TableHead>
              <TableHead className="text-muted-foreground">Total Gain/Loss ($)</TableHead>
              <TableHead className="text-muted-foreground">Total Gain/Loss (%)</TableHead>
              <TableHead className="text-muted-foreground">Daily Gain/Loss ($)</TableHead>
              <TableHead className="text-muted-foreground">Daily  Gain/Loss (%)</TableHead>
              <TableHead className="text-muted-foreground">Purchase Price</TableHead>
              <TableHead className="text-muted-foreground">Total Cost</TableHead>
              {(onEdit || onDelete) && (
                <TableHead className="text-muted-foreground">Actions</TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedHoldings.map((holding) => {
              const isTotalPositive = holding.gainLoss >= 0;
              const totalCost = holding.shares * holding.avgCost;

              return (
                <TableRow key={`${holding.symbol}::${holding.type}`} className="border-border hover:bg-muted/50">
                  <TableCell className="text-foreground">{holding.symbol}</TableCell>
                  <TableCell className="text-foreground capitalize">{holding.type}</TableCell>
                  <TableCell className="text-foreground font-medium">${holding.currentPrice.toFixed(3)}</TableCell>
                  <TableCell className="text-foreground">{holding.shares}</TableCell>
                  <TableCell className="text-foreground">${holding.marketValue.toLocaleString()}</TableCell>
                  <TableCell className={`${isTotalPositive ? "text-profit" : "text-loss"} font-semibold`}>
                    {isTotalPositive ? "+" : ""}${holding.gainLoss.toFixed(2)}
                  </TableCell>
                  <TableCell className={`${isTotalPositive ? "text-profit" : "text-loss"} font-semibold`}>
                    {isTotalPositive ? "+" : ""}{holding.gainLossPercent.toFixed(2)}%
                  </TableCell>
                  <TableCell className={`${holding.dayChange >= 0 ? "text-profit" : "text-loss"} font-semibold`}>
                    {holding.dayChange >= 0 ? "+" : ""}${holding.dayChange.toFixed(2)}
                  </TableCell>
                  <TableCell className={`${holding.dayChangePercent >= 0 ? "text-profit" : "text-loss"} font-semibold`}>
                    {holding.dayChangePercent >= 0 ? "+" : ""}{holding.dayChangePercent.toFixed(2)}%
                  </TableCell>
                  <TableCell className="text-foreground">${holding.avgCost.toFixed(2)}</TableCell>
                  <TableCell className="text-foreground">${totalCost.toFixed(2)}</TableCell>
                  {(onEdit || onDelete) && (
                    <TableCell className="whitespace-nowrap flex">
                      {onEdit && (
                        <button
                          onClick={() => onEdit(holding.id)}
                          className="text-green-500 hover:underline flex justify-center items-center"
                        >
                          <SquarePen size={18} />
                        </button>
                      )}
                      {onDelete && (
                        <button
                          onClick={() => onDelete(holding.id)}
                          className="text-red-500 hover:underline ml-3"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
