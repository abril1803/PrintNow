import { AdminLayout } from "@/components/admin-layout";
import { useGetPricing, useUpdatePricing, getGetPricingQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AdminPricing() {
  const { data: pricing, isLoading } = useGetPricing();
  const updatePricing = useUpdatePricing();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [prices, setPrices] = useState({
    bwA4: 0,
    colorA4: 0,
    bwF4: 0,
    colorF4: 0
  });

  useEffect(() => {
    if (pricing) {
      setPrices({
        bwA4: pricing.bwA4,
        colorA4: pricing.colorA4,
        bwF4: pricing.bwF4,
        colorF4: pricing.colorF4
      });
    }
  }, [pricing]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updatePricing.mutateAsync({ data: prices });
      queryClient.invalidateQueries({ queryKey: getGetPricingQueryKey() });
      toast({ title: "Pricing updated successfully" });
    } catch (error) {
      console.error(error);
      toast({ title: "Failed to update pricing", variant: "destructive" });
    }
  };

  if (isLoading) return <AdminLayout><div className="flex justify-center p-12"><Loader2 className="animate-spin" /></div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pricing</h1>
          <p className="text-muted-foreground">Configure price per page (IDR)</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Global Pricing Configuration</CardTitle>
            <CardDescription>Prices apply immediately to all new print jobs</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold text-lg border-b pb-2">A4 Paper</h3>
                  <div className="space-y-2">
                    <Label>Black & White (IDR)</Label>
                    <Input 
                      type="number" 
                      value={prices.bwA4} 
                      onChange={e => setPrices({...prices, bwA4: Number(e.target.value)})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Color (IDR)</Label>
                    <Input 
                      type="number" 
                      value={prices.colorA4} 
                      onChange={e => setPrices({...prices, colorA4: Number(e.target.value)})} 
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-lg border-b pb-2">F4 Paper</h3>
                  <div className="space-y-2">
                    <Label>Black & White (IDR)</Label>
                    <Input 
                      type="number" 
                      value={prices.bwF4} 
                      onChange={e => setPrices({...prices, bwF4: Number(e.target.value)})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Color (IDR)</Label>
                    <Input 
                      type="number" 
                      value={prices.colorF4} 
                      onChange={e => setPrices({...prices, colorF4: Number(e.target.value)})} 
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button type="submit" disabled={updatePricing.isPending}>
                  {updatePricing.isPending ? "Saving..." : "Save Pricing"}
                </Button>
              </div>

            </form>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}