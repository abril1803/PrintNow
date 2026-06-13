import { useState, useMemo, useRef } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetPricing, useListMachines, useCreatePrintJob, PrintJobInputPaperSize, PrintJobInputColorMode } from "@workspace/api-client-react";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Upload as UploadIcon, FileText, X, Loader2 } from "lucide-react";

async function estimatePageCount(file: File): Promise<number> {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    try {
      const buffer = await file.arrayBuffer();
      const text = new TextDecoder("latin1").decode(new Uint8Array(buffer));
      const matches = text.match(/\/Type\s*\/Page[^s]/g);
      if (matches && matches.length > 0) return matches.length;
    } catch {
      // fall through to size estimate
    }
    return Math.max(1, Math.round(file.size / 51200));
  }
  if (file.name.toLowerCase().match(/\.docx?$/)) {
    return Math.max(1, Math.round(file.size / 30720));
  }
  return 1;
}

const formSchema = z.object({
  machineId: z.coerce.number().min(1, "Please select a machine"),
  fileName: z.string().min(1, "Please upload a document"),
  pageCount: z.coerce.number().min(1),
  paperSize: z.nativeEnum(PrintJobInputPaperSize),
  colorMode: z.nativeEnum(PrintJobInputColorMode),
  copies: z.coerce.number().min(1).max(50),
});

export default function Upload() {
  const [, setLocation] = useLocation();
  const { data: pricing } = useGetPricing();
  const { data: machines } = useListMachines();
  const createJob = useCreatePrintJob();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [estimatingPages, setEstimatingPages] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      machineId: 0,
      fileName: "",
      pageCount: 1,
      paperSize: "A4",
      colorMode: "bw",
      copies: 1,
    },
  });

  const { watch } = form;
  const pageCount = watch("pageCount");
  const copies = watch("copies");
  const paperSize = watch("paperSize");
  const colorMode = watch("colorMode");

  const totalPrice = useMemo(() => {
    if (!pricing || !pageCount || !copies) return 0;
    let pricePerPage = 0;
    if (paperSize === "A4" && colorMode === "bw") pricePerPage = pricing.bwA4;
    if (paperSize === "A4" && colorMode === "color") pricePerPage = pricing.colorA4;
    if (paperSize === "F4" && colorMode === "bw") pricePerPage = pricing.bwF4;
    if (paperSize === "F4" && colorMode === "color") pricePerPage = pricing.colorF4;
    return pricePerPage * pageCount * copies;
  }, [pricing, pageCount, copies, paperSize, colorMode]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFile(file);
    form.setValue("fileName", file.name, { shouldValidate: true });
    setEstimatingPages(true);
    const pages = await estimatePageCount(file);
    form.setValue("pageCount", pages);
    setEstimatingPages(false);
  }

  function handleRemoveFile() {
    setUploadedFile(null);
    form.setValue("fileName", "", { shouldValidate: false });
    form.setValue("pageCount", 1);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const res = await createJob.mutateAsync({ data: values });
      setLocation(`/payment/${res.id}`);
    } catch (e) {
      console.error(e);
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Navbar />
      <main className="flex-1 container mx-auto p-4 md:p-8 max-w-2xl">
        <Card className="border-2 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">New Print Job</CardTitle>
            <CardDescription>Upload your document and configure print settings</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

                <FormField
                  control={form.control}
                  name="machineId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Machine</FormLabel>
                      <Select
                        onValueChange={(val) => field.onChange(Number(val))}
                        value={field.value ? field.value.toString() : ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a printer location" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {machines?.filter(m => m.status === "online").map((m) => (
                            <SelectItem key={m.id} value={m.id.toString()}>
                              {m.name} — {m.location}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="fileName"
                  render={() => (
                    <FormItem>
                      <FormLabel>Upload Document</FormLabel>
                      <FormControl>
                        <div>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,.doc,.docx"
                            className="hidden"
                            onChange={handleFileChange}
                          />
                          {uploadedFile ? (
                            <div className="rounded-lg border-2 border-primary/20 bg-primary/5 px-4 py-3">
                              <div className="flex items-center gap-3">
                                <FileText className="h-5 w-5 text-primary shrink-0" />
                                <span className="flex-1 text-sm font-medium truncate">{uploadedFile.name}</span>
                                <button
                                  type="button"
                                  onClick={handleRemoveFile}
                                  className="text-muted-foreground hover:text-destructive transition-colors"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                              <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground pl-8">
                                {estimatingPages ? (
                                  <>
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                    <span>Estimating pages...</span>
                                  </>
                                ) : (
                                  <span>~{pageCount} page{pageCount !== 1 ? "s" : ""} estimated</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="w-full flex flex-col items-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 px-6 py-8 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
                            >
                              <UploadIcon className="h-8 w-8 text-muted-foreground" />
                              <span className="text-sm font-medium">Click to upload document</span>
                              <span className="text-xs text-muted-foreground">PDF, DOC, DOCX</span>
                            </button>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="copies"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Copies</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          max="50"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Jumlah cetak dari 1 dokumen yang sama
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="paperSize"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Paper Size</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col space-y-1"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="A4" />
                              </FormControl>
                              <FormLabel className="font-normal">A4</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="F4" />
                              </FormControl>
                              <FormLabel className="font-normal">F4</FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="colorMode"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Color Mode</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col space-y-1"
                          >
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="bw" />
                              </FormControl>
                              <FormLabel className="font-normal">Black & White</FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="color" />
                              </FormControl>
                              <FormLabel className="font-normal">Color</FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {uploadedFile && (
                  <div className="rounded-lg border bg-muted/40 px-4 py-3 text-sm space-y-1">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Estimasi halaman</span>
                      <span>{pageCount} hal.</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground">
                      <span>Copies</span>
                      <span>× {copies}</span>
                    </div>
                    <div className="flex justify-between text-muted-foreground border-t pt-1 mt-1">
                      <span>Total halaman dicetak</span>
                      <span>{pageCount * copies} hal.</span>
                    </div>
                  </div>
                )}

                <div className="rounded-lg bg-primary/5 p-4 flex items-center justify-between border border-primary/10">
                  <span className="font-medium">Total Price</span>
                  <span className="text-2xl font-bold text-primary">{formatPrice(totalPrice)}</span>
                </div>

                <Button
                  type="submit"
                  className="w-full h-12 text-lg"
                  disabled={createJob.isPending || !pricing || estimatingPages}
                >
                  {createJob.isPending ? "Processing..." : "Continue to Payment"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
