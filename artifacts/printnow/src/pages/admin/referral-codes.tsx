import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useListReferralCodes,
  useCreateReferralCode,
  useDeleteReferralCode,
  useToggleReferralCode,
} from "@workspace/api-client-react";
import { AdminLayout } from "@/components/admin-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trash2, Plus, ToggleLeft, ToggleRight, Tag } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const formSchema = z.object({
  code: z
    .string()
    .min(3, "Minimum 3 characters")
    .max(20, "Maximum 20 characters")
    .regex(/^[A-Z0-9_-]+$/i, "Only letters, numbers, _ and -"),
  discountPercent: z.coerce
    .number()
    .min(1, "Minimum 1%")
    .max(100, "Maximum 100%"),
  maxUses: z.coerce.number().min(1).optional().or(z.literal("")),
});

export default function AdminReferralCodes() {
  const queryClient = useQueryClient();
  const { data: codes = [], isLoading } = useListReferralCodes();
  const createCode = useCreateReferralCode();
  const deleteCode = useDeleteReferralCode();
  const toggleCode = useToggleReferralCode();
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { code: "", discountPercent: 10, maxUses: "" },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    await createCode.mutateAsync({
      data: {
        code: values.code.toUpperCase(),
        discountPercent: values.discountPercent,
        ...(values.maxUses && values.maxUses !== ""
          ? { maxUses: Number(values.maxUses) }
          : {}),
      },
    });
    form.reset();
    queryClient.invalidateQueries({ queryKey: ["/api/referral-codes"] });
  }

  async function handleDelete(code: string) {
    setDeletingCode(code);
    try {
      await deleteCode.mutateAsync({ code });
      queryClient.invalidateQueries({ queryKey: ["/api/referral-codes"] });
    } finally {
      setDeletingCode(null);
    }
  }

  async function handleToggle(code: string) {
    await toggleCode.mutateAsync({ code });
    queryClient.invalidateQueries({ queryKey: ["/api/referral-codes"] });
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Referral Codes</h1>
          <p className="text-muted-foreground">
            Create and manage discount codes for students.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" /> Create New Code
            </CardTitle>
            <CardDescription>
              Codes are case-insensitive. Leave max uses blank for unlimited.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
              >
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Code</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="PRINT10"
                          {...field}
                          onChange={(e) =>
                            field.onChange(e.target.value.toUpperCase())
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="discountPercent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount (%)</FormLabel>
                      <FormControl>
                        <Input type="number" min="1" max="100" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxUses"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Uses</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="Unlimited"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  disabled={createCode.isPending}
                  className="w-full"
                >
                  {createCode.isPending ? "Creating…" : "Create Code"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5" /> All Codes
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <p className="p-6 text-muted-foreground text-sm">Loading…</p>
            ) : codes.length === 0 ? (
              <p className="p-6 text-muted-foreground text-sm">
                No referral codes yet.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Uses</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {codes.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-mono font-semibold">
                        {c.code}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{c.discountPercent}% off</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {c.currentUses}
                        {c.maxUses != null ? ` / ${c.maxUses}` : " / ∞"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.isActive ? "default" : "outline"}>
                          {c.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            title={c.isActive ? "Deactivate" : "Activate"}
                            onClick={() => handleToggle(c.code)}
                            disabled={toggleCode.isPending}
                          >
                            {c.isActive ? (
                              <ToggleRight className="h-4 w-4 text-primary" />
                            ) : (
                              <ToggleLeft className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            title="Delete"
                            onClick={() => handleDelete(c.code)}
                            disabled={deletingCode === c.code}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
