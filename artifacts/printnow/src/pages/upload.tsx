import { useState, useMemo, useRef } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetPricing,
  useListMachines,
  useCreatePrintJob,
  useValidateReferralCode,
  PrintJobInputPaperSize,
  PrintJobInputColorMode,
} from "@workspace/api-client-react";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import {
  Upload as UploadIcon,
  FileText,
  X,
  Loader2,
  Tag,
  CheckCircle2,
  XCircle,
} from "lucide-react";

async function estimatePageCount(file: File): Promise<number> {
  if (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  ) {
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

type DiscountState =
  | { status: "idle" }
  | { status: "validating" }
  | { status: "valid"; code: string; discountPercent: number }
  | { status: "invalid"; message: string };

export default function Upload() {
  const [, setLocation] = useLocation();
  const { data: pricing } = useGetPricing();
  const { data: machines } = useListMachines();
  const createJob = useCreatePrintJob();
  const validateCode = useValidateReferralCode();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [estimatingPages, setEstimatingPages] = useState(false);
  const [referralInput, setReferralInput] = useState("");
  const [discount, setDiscount] = useState<DiscountState>({ status: "idle" });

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

  const discountPercent =
    discount.status === "valid" ? discount.discountPercent : 0;

  const basePrice = useMemo(() => {
    if (!pricing || !pageCount || !copies) return 0;
    let pricePerPage = 0;
    if (paperSize === "A4" && colorMode === "bw") pricePerPage = pricing.bwA4;
    if (paperSize === "A4" && colorMode === "color")
      pricePerPage = pricing.colorA4;
    if (paperSize === "F4" && colorMode === "bw") pricePerPage = pricing.bwF4;
    if (paperSize === "F4" && colorMode === "color")
      pricePerPage = pricing.colorF4;
    return pricePerPage * pageCount * copies;
  }, [pricing, pageCount, copies, paperSize, colorMode]);

  const totalPrice = useMemo(
    () => basePrice * (1 - discountPercent / 100),
    [basePrice, discountPercent]
  );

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

  async function handleApplyCode() {
    const code = referralInput.trim().toUpperCase();
    if (!code) return;
    setDiscount({ status: "validating" });
    try {
      const result = await validateCode.mutateAsync({
        data: { code },
      });
      if (result.valid && result.discountPercent != null && result.code) {
        setDiscount({
          status: "valid",
          code: result.code,
          discountPercent: result.discountPercent,
        });
      } else {
        setDiscount({
          status: "invalid",
          message: result.error ?? "Invalid or expired code",
        });
      }
    } catch {
      setDiscount({ status: "invalid", message: "Invalid or expired code" });
    }
  }

  function handleRemoveCode() {
    setDiscount({ status: "idle" });
    setReferralInput("");
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const res = await createJob.mutateAsync({
        data: {
          ...values,
          ...(discount.status === "valid"
            ? { referralCode: discount.code }
            : {}),
        },
      });
      setLocation(`/payment/${res.id}`);
    } catch (e) {
      console.error(e);
    }
  }

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(price);

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Navbar />
      <main className="flex-1 container mx-auto p-4 md:p-8 max-w-2xl">
        <Card className="border-2 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">New Print Job</CardTitle>
            <CardDescription>
              Upload your document and configure print settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                {/* Machine */}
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
                          {machines
                            ?.filter((m) => m.status === "online")
                            .map((m) => (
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

                {/* File Upload */}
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
                                <span className="flex-1 text-sm font-medium truncate">
                                  {uploadedFile.name}
                                </span>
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
                                  <span>
                                    ~{pageCount} page
                                    {pageCount !== 1 ? "s" : ""} estimated
                                  </span>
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
                              <span className="text-sm font-medium">
                                Click to upload document
                              </span>
                              <span className="text-xs text-muted-foreground">
                                PDF, DOC, DOCX
                              </span>
                            </button>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Copies */}
                <FormField
                  control={form.control}
                  name="copies"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Copies</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" max="50" {...field} />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Jumlah cetak dari 1 dokumen yang sama
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Paper Size + Color Mode */}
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
                              <FormLabel className="font-normal">
                                Black & White
                              </FormLabel>
                            </FormItem>
                            <FormItem className="flex items-center space-x-3 space-y-0">
                              <FormControl>
                                <RadioGroupItem value="color" />
                              </FormControl>
                              <FormLabel className="font-normal">
                                Color
                              </FormLabel>
                            </FormItem>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Referral Code */}
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">
                    Referral Code{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </label>
                  {discount.status === "valid" ? (
                    <div className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
                      <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                      <span className="flex-1 text-sm font-medium text-green-800">
                        <span className="font-mono">{discount.code}</span> —{" "}
                        <span className="text-green-700">
                          {discount.discountPercent}% discount applied!
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCode}
                        className="text-green-600 hover:text-red-500 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Enter code e.g. PRINT10"
                          value={referralInput}
                          onChange={(e) =>
                            setReferralInput(e.target.value.toUpperCase())
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleApplyCode();
                            }
                          }}
                          className="pl-9 font-mono uppercase"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleApplyCode}
                        disabled={
                          !referralInput.trim() ||
                          discount.status === "validating"
                        }
                      >
                        {discount.status === "validating" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Apply"
                        )}
                      </Button>
                    </div>
                  )}
                  {discount.status === "invalid" && (
                    <p className="flex items-center gap-1.5 text-xs text-destructive">
                      <XCircle className="h-3.5 w-3.5" />
                      {discount.message}
                    </p>
                  )}
                </div>

                {/* Breakdown */}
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
                    {discountPercent > 0 && (
                      <>
                        <div className="flex justify-between text-muted-foreground border-t pt-1 mt-1">
                          <span>Subtotal</span>
                          <span>{formatPrice(basePrice)}</span>
                        </div>
                        <div className="flex justify-between text-green-600">
                          <span className="flex items-center gap-1">
                            <Tag className="h-3 w-3" />
                            Diskon {discountPercent}%
                          </span>
                          <span>- {formatPrice(basePrice * (discountPercent / 100))}</span>
                        </div>
                      </>
                    )}
                    {discountPercent === 0 && (
                      <div className="flex justify-between text-muted-foreground border-t pt-1 mt-1">
                        <span>Total halaman dicetak</span>
                        <span>{pageCount * copies} hal.</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Total */}
                <div className="rounded-lg bg-primary/5 p-4 flex items-center justify-between border border-primary/10">
                  <div>
                    <span className="font-medium">Total Price</span>
                    {discountPercent > 0 && (
                      <Badge variant="secondary" className="ml-2 text-green-700 bg-green-100">
                        {discountPercent}% off
                      </Badge>
                    )}
                  </div>
                  <div className="text-right">
                    {discountPercent > 0 && (
                      <div className="text-sm text-muted-foreground line-through">
                        {formatPrice(basePrice)}
                      </div>
                    )}
                    <span className="text-2xl font-bold text-primary">
                      {formatPrice(totalPrice)}
                    </span>
                  </div>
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
