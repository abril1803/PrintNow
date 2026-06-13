import { useLocation, useParams } from "wouter";
import { useGetPrintJob, getGetPrintJobQueryKey, usePayPrintJob } from "@workspace/api-client-react";
import { Navbar } from "@/components/navbar";
import { useLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useQueryClient } from "@tanstack/react-query";
import { QrCode, ArrowLeft, Loader2 } from "lucide-react";
import { useEffect } from "react";

export default function Payment() {
  const { id } = useParams();
  const jobId = Number(id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  
  const { data: job, isLoading } = useGetPrintJob(jobId, {
    query: {
      enabled: !!jobId,
      queryKey: getGetPrintJobQueryKey(jobId)
    }
  });

  const pay = usePayPrintJob();

  useEffect(() => {
    if (job?.status !== 'pending' && job?.status !== undefined) {
      setLocation(`/status/${jobId}`);
    }
  }, [job?.status, jobId, setLocation]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(price);
  };

  const handlePayment = async () => {
    try {
      await pay.mutateAsync({ id: jobId });
      queryClient.invalidateQueries({ queryKey: getGetPrintJobQueryKey(jobId) });
      setLocation(`/status/${jobId}`);
    } catch (e) {
      console.error(e);
    }
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;
  if (!job) return null;

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Navbar />
      <main className="flex-1 container mx-auto p-4 flex items-center justify-center">
        <Card className="w-full max-w-md border-2 shadow-sm">
          <CardHeader className="text-center">
            <CardTitle>{t("payment_title")}</CardTitle>
            <CardDescription>{t("payment_desc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            
            <div className="aspect-square bg-white rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center p-8">
              <QrCode className="w-full h-full text-primary/80" />
            </div>

            <div className="space-y-2 text-center">
              <p className="text-sm text-muted-foreground">{job.fileName}</p>
              <p className="text-3xl font-bold text-primary">{formatPrice(job.totalPrice)}</p>
            </div>

          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button className="w-full h-12 text-lg" onClick={handlePayment} disabled={pay.isPending}>
              {pay.isPending ? t("payment_submitting") : t("payment_submit")}
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setLocation("/upload")}>
              <ArrowLeft className="mr-2 size-4" /> {t("payment_cancel")}
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}