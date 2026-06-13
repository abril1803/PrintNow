import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Upload from "@/pages/upload";
import Payment from "@/pages/payment";
import Status from "@/pages/status";
import History from "@/pages/history";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminMachines from "@/pages/admin/machines";
import AdminPricing from "@/pages/admin/pricing";
import AdminTransactions from "@/pages/admin/transactions";
import AdminReferralCodes from "@/pages/admin/referral-codes";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/upload" component={Upload} />
      <Route path="/payment/:id" component={Payment} />
      <Route path="/status/:id" component={Status} />
      <Route path="/history" component={History} />
      
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/users" component={AdminUsers} />
      <Route path="/admin/machines" component={AdminMachines} />
      <Route path="/admin/pricing" component={AdminPricing} />
      <Route path="/admin/transactions" component={AdminTransactions} />
      <Route path="/admin/referral-codes" component={AdminReferralCodes} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
