import { AdminLayout } from "@/components/admin-layout";
import { useListTransactions } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function AdminTransactions() {
  const { data: transactions, isLoading } = useListTransactions();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(price);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
          <p className="text-muted-foreground">All payment records across the system</p>
        </div>

        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>User</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions?.map(tx => (
                <TableRow key={tx.id}>
                  <TableCell className="whitespace-nowrap">
                    {format(new Date(tx.createdAt), "MMM d, yyyy HH:mm")}
                  </TableCell>
                  <TableCell className="font-medium">{tx.userName}</TableCell>
                  <TableCell className="max-w-[200px] truncate" title={tx.fileName || ""}>
                    {tx.fileName}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="uppercase">{tx.method}</Badge>
                  </TableCell>
                  <TableCell className="font-medium">{formatPrice(tx.amount)}</TableCell>
                  <TableCell>
                    <Badge variant={
                      tx.status === 'success' ? 'default' : 
                      tx.status === 'failed' ? 'destructive' : 'secondary'
                    }>
                      {tx.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && transactions?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No transactions found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>
      </div>
    </AdminLayout>
  );
}