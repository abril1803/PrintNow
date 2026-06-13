import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Users, Printer, DollarSign, Receipt, LogOut, Tag } from "lucide-react";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/machines", label: "Machines", icon: Printer },
    { href: "/admin/pricing", label: "Pricing", icon: DollarSign },
    { href: "/admin/transactions", label: "Transactions", icon: Receipt },
    { href: "/admin/referral-codes", label: "Referral Codes", icon: Tag },
  ];

  return (
    <div className="min-h-screen flex bg-muted/30">
      <aside className="w-64 border-r bg-background flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="size-8 bg-primary rounded-md flex items-center justify-center">
              <span className="text-primary-foreground font-bold font-mono text-sm">PN</span>
            </div>
            <span className="font-semibold text-lg tracking-tight">Admin</span>
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className="w-full justify-start"
                >
                  <Icon className="mr-3 size-5" />
                  {item.label}
                </Button>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t">
          <Button variant="outline" className="w-full justify-start text-muted-foreground" onClick={logout}>
            <LogOut className="mr-3 size-5" />
            Logout
          </Button>
        </div>
      </aside>
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b bg-background flex items-center px-6 md:hidden">
          <span className="font-semibold text-lg">Admin</span>
        </header>
        <div className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
