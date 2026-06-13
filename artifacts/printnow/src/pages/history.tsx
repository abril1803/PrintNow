import { useListPrintJobs, getListPrintJobsQueryKey } from "@workspace/api-client-react";
import { Navbar } from "@/components/navbar";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Link } from "wouter";

export default function History() {
  const { data: jobs, isLoading } = useListPrintJobs();
  const { t } = useLanguage();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(price);
  };

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case 'completed': return <Badge className="bg-green-500/10 text-green-700 hover:bg-green-500/20">{t("badge_completed")}</Badge>;
      case 'printing': return <Badge className="bg-yellow-500/10 text-yellow-700 hover:bg-yellow-500/20">{t("badge_printing")}</Badge>;
      case 'paid': return <Badge className="bg-blue-500/10 text-blue-700 hover:bg-blue-500/20">{t("badge_paid")}</Badge>;
      case 'pending': return <Badge variant="outline">{t("badge_pending")}</Badge>;
      case 'cancelled': return <Badge variant="destructive">{t("badge_cancelled")}</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Navbar />
      <main className="flex-1 container mx-auto p-4 md:p-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t("history_title")}</h1>
            <p className="text-muted-foreground">{t("history_subtitle")}</p>
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("history_col_date")}</TableHead>
                  <TableHead>{t("history_col_file")}</TableHead>
                  <TableHead>{t("history_col_machine")}</TableHead>
                  <TableHead>{t("history_col_details")}</TableHead>
                  <TableHead>{t("history_col_price")}</TableHead>
                  <TableHead>{t("history_col_status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs?.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(job.createdAt), "MMM d, yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="font-medium max-w-[200px] truncate" title={job.fileName}>
                      <Link href={`/status/${job.id}`} className="hover:underline">
                        {job.fileName}
                      </Link>
                    </TableCell>
                    <TableCell>{job.machineName}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {job.pageCount}p • {job.copies}x • {job.paperSize} {job.colorMode}
                    </TableCell>
                    <TableCell>{formatPrice(job.totalPrice)}</TableCell>
                    <TableCell>
                      <StatusBadge status={job.status} />
                    </TableCell>
                  </TableRow>
                ))}
                {!isLoading && jobs?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      {t("history_empty")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        </div>
      </main>
    </div>
  );
}