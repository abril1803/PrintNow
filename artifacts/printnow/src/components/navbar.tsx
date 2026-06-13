import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export function Navbar() {
  const { user, isLoading, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="size-8 bg-primary rounded-md flex items-center justify-center">
            <span className="text-primary-foreground font-bold font-mono text-sm">PN</span>
          </div>
          <span className="font-semibold text-lg tracking-tight">PrintNow</span>
        </Link>

        <div className="flex flex-1 items-center justify-end gap-2">
          <div className="flex items-center rounded-full border text-xs font-semibold overflow-hidden mr-2">
            <button
              onClick={() => setLang("id")}
              className={`px-3 py-1.5 transition-colors ${
                lang === "id"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              ID
            </button>
            <button
              onClick={() => setLang("en")}
              className={`px-3 py-1.5 transition-colors ${
                lang === "en"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              EN
            </button>
          </div>

          {isLoading ? (
            <Loader2 className="animate-spin size-4 text-muted-foreground" />
          ) : user ? (
            <>
              {user.role === "admin" ? (
                <Link href="/admin">
                  <Button variant="ghost">{t("nav_dashboard")}</Button>
                </Link>
              ) : (
                <>
                  <Link href="/upload">
                    <Button variant="ghost">{t("nav_print")}</Button>
                  </Link>
                  <Link href="/history">
                    <Button variant="ghost">{t("nav_history")}</Button>
                  </Link>
                </>
              )}
              <Button variant="outline" onClick={logout}>
                {t("nav_logout")}
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost">{t("nav_login")}</Button>
              </Link>
              <Link href="/register">
                <Button>{t("nav_register")}</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
