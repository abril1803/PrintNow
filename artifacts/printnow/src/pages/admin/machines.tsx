import { AdminLayout } from "@/components/admin-layout";
import { useListMachines, useCreateMachine, useUpdateMachine, useDeleteMachine, getListMachinesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";

export default function AdminMachines() {
  const { data: machines, isLoading } = useListMachines();
  const createMachine = useCreateMachine();
  const updateMachine = useUpdateMachine();
  const deleteMachine = useDeleteMachine();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newMachine, setNewMachine] = useState({ name: "", location: "", qrCode: "" });

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await updateMachine.mutateAsync({ id, data: { status: status as any } });
      queryClient.invalidateQueries({ queryKey: getListMachinesQueryKey() });
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this machine?")) return;
    try {
      await deleteMachine.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListMachinesQueryKey() });
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMachine.mutateAsync({ data: newMachine });
      queryClient.invalidateQueries({ queryKey: getListMachinesQueryKey() });
      setIsDialogOpen(false);
      setNewMachine({ name: "", location: "", qrCode: "" });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Machines</h1>
            <p className="text-muted-foreground">Manage printer kiosks and statuses</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 size-4" /> Add Machine</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Machine</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input value={newMachine.name} onChange={e => setNewMachine({ ...newMachine, name: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={newMachine.location} onChange={e => setNewMachine({ ...newMachine, location: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>QR Code Value</Label>
                  <Input value={newMachine.qrCode} onChange={e => setNewMachine({ ...newMachine, qrCode: e.target.value })} />
                </div>
                <Button type="submit" className="w-full" disabled={createMachine.isPending}>Create</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Added</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {machines?.map(machine => (
                <TableRow key={machine.id}>
                  <TableCell className="font-medium">{machine.name}</TableCell>
                  <TableCell>{machine.location}</TableCell>
                  <TableCell>
                    <Select 
                      defaultValue={machine.status} 
                      onValueChange={(val) => handleStatusChange(machine.id, val)}
                    >
                      <SelectTrigger className="w-32 h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="online">Online</SelectItem>
                        <SelectItem value="offline">Offline</SelectItem>
                        <SelectItem value="busy">Busy</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>{format(new Date(machine.createdAt), "MMM d, yyyy")}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(machine.id)} className="text-destructive">
                      <Trash2 className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && machines?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No machines configured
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