import { useLocation, useParams } from "wouter";
import { useGetPrintJob, getGetPrintJobQueryKey } from "@workspace/api-client-react";
import { Navbar } from "@/components/navbar";
import { useLanguage } from "@/hooks/use-language";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, CheckCircle2, Clock, Printer, XCircle } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function Status() {
  const { id } = useParams();
  const jobId = Number(id);
  const [, setLocation] = useLocation();
  const { t } = useLanguage();
  
  const { data: job, isLoading } = useGetPrintJob(jobId, {
    query: {
      enabled: !!jobId,
      queryKey: getGetPrintJobQueryKey(jobId),
      refetchInterval: (query) => {
        const data = query.state.data;
        if (data && (data.status === 'completed' || data.status === 'cancelled')) return false;
        return 3000;
      }
    }
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;
  if (!job) return null;

  const StatusIcon = () => {
    switch (job.status) {
      case 'pending':
      case 'paid': return <Clock className="size-12 text-blue-500" />;
      case 'printing': return <Printer className="size-12 text-yellow-500 animate-pulse" />;
      case 'completed': return <CheckCircle2 className="size-12 text-green-500" />;
      case 'cancelled': return <XCircle className="size-12 text-red-500" />;
      default: return null;
    }
  };

  const getStatusText = () => {
    switch (job.status) {
      case 'pending': return t("status_pending");
      case 'paid': return t("status_paid");
      case 'printing': return t("status_printing");
      case 'completed': return t("status_completed");
      case 'cancelled': return t("status_cancelled");
      default: return job.status;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Navbar />
      <main className="flex-1 container mx-auto p-4 flex items-center justify-center">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>{t("status_title")}</CardTitle>
            <CardDescription>{t("status_job")}{job.id}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8 py-8">
            <div className="flex justify-center">
              <StatusIcon />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-xl font-semibold">{getStatusText()}</h2>
              <p className="text-muted-foreground">{job.fileName}</p>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("status_machine")}</span>
                <span className="font-medium">{job.machineName || "Unknown"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("status_pages")}</span>
                <span className="font-medium">{job.pageCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("status_copies")}</span>
                <span className="font-medium">{job.copies}</span>
              </div>
            </div>

            <Button className="w-full" variant={job.status === 'completed' ? "default" : "outline"} onClick={() => setLocation("/upload")}>
              {t("status_print_another")}
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}