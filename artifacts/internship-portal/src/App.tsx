import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/Layout";
import DashboardPage from "@/pages/Dashboard";
import StudentsPage from "@/pages/Students";
import StudentDetailPage from "@/pages/StudentDetail";
import CompaniesPage from "@/pages/Companies";
import CompanyDetailPage from "@/pages/CompanyDetail";
import InternshipsPage from "@/pages/Internships";
import InternshipDetailPage from "@/pages/InternshipDetail";
import ApplicationsPage from "@/pages/Applications";
import ApplicationDetailPage from "@/pages/ApplicationDetail";
import DocumentsPage from "@/pages/Documents";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/students" component={StudentsPage} />
        <Route path="/students/:id" component={StudentDetailPage} />
        <Route path="/companies" component={CompaniesPage} />
        <Route path="/companies/:id" component={CompanyDetailPage} />
        <Route path="/internships" component={InternshipsPage} />
        <Route path="/internships/:id" component={InternshipDetailPage} />
        <Route path="/applications" component={ApplicationsPage} />
        <Route path="/applications/:id" component={ApplicationDetailPage} />
        <Route path="/documents" component={DocumentsPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
