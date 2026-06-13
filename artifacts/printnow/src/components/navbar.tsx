import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function Navbar() {
  const { user, isLoading, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="size-8 bg-primary rounded-md flex items-center justify-center">
            <span className="text-primary-foreground font-bold font-mono text-sm">PN</span>
          </div>
          <span className="font-semibold text-lg tracking-tight">PrintNow</span>
        </Link>
        <div className="flex flex-1 items-center justify-end gap-4">
          {isLoading ? (
            <Loader2 className="animate-spin size-4 text-muted-foreground" />
          ) : user ? (
            <>
              {user.role === "admin" ? (
                <Link href="/admin">
                  <Button variant="ghost">Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link href="/upload">
                    <Button variant="ghost">Print</Button>
                  </Link>
                  <Link href="/history">
                    <Button variant="ghost">History</Button>
                  </Link>
                </>
              )}
              <Button variant="outline" onClick={logout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost">Log in</Button>
              </Link>
              <Link href="/register">
                <Button>Register</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
