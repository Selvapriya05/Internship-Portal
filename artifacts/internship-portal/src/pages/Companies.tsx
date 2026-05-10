import { useState } from "react";
import { Link } from "wouter";
import { useListCompanies, useCreateCompany, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Building2, Globe, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-700 border-green-200",
  inactive: "bg-gray-100 text-gray-600 border-gray-200",
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

const INDUSTRY_COLORS: Record<string, string> = {
  Software: "bg-blue-100 text-blue-700",
  Technology: "bg-purple-100 text-purple-700",
  Consulting: "bg-orange-100 text-orange-700",
  Aerospace: "bg-sky-100 text-sky-700",
  Finance: "bg-emerald-100 text-emerald-700",
};

const formSchema = z.object({
  name: z.string().min(1, "Company name required"),
  industry: z.string().min(1, "Industry required"),
  contactEmail: z.string().email("Valid email required"),
  website: z.string().optional(),
  contactName: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  description: z.string().optional(),
});

export default function CompaniesPage() {
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: companies, isLoading } = useListCompanies(search ? { search } : undefined);
  const createCompany = useCreateCompany();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", industry: "", contactEmail: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    createCompany.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
        setShowDialog(false);
        form.reset();
        toast({ title: "Company added successfully" });
      },
      onError: () => toast({ title: "Failed to add company", variant: "destructive" }),
    });
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Companies</h1>
          <p className="text-muted-foreground text-sm mt-1">{companies?.length ?? 0} partner companies</p>
        </div>
        <Button onClick={() => setShowDialog(true)} data-testid="button-add-company">
          <Plus className="w-4 h-4 mr-2" /> Add Company
        </Button>
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search companies..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search-companies" />
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : companies?.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16">
          <Building2 className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No companies found</p>
        </CardContent></Card>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {companies?.map((company) => (
            <Link key={company.id} href={`/companies/${company.id}`}>
              <Card className="hover:shadow-md transition-all duration-150 cursor-pointer hover:border-blue-200 h-full" data-testid={`card-company-${company.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                        <Building2 className="w-5 h-5 text-slate-500" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{company.name}</p>
                        <p className="text-xs text-muted-foreground truncate">{company.contactEmail}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-1" />
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${INDUSTRY_COLORS[company.industry] || "bg-gray-100 text-gray-600"}`}>{company.industry}</span>
                    <Badge variant="outline" className={`text-xs ${STATUS_COLORS[company.status] || ""}`}>{company.status}</Badge>
                    {company.website && (
                      <span className="text-muted-foreground ml-auto">
                        <Globe className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  {company.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{company.description}</p>}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add New Company</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>Company Name</FormLabel><FormControl><Input {...field} data-testid="input-company-name" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="industry" render={({ field }) => (
                  <FormItem><FormLabel>Industry</FormLabel><FormControl><Input {...field} data-testid="input-company-industry" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="contactEmail" render={({ field }) => (
                  <FormItem><FormLabel>Contact Email</FormLabel><FormControl><Input type="email" {...field} data-testid="input-company-email" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="contactName" render={({ field }) => (
                  <FormItem><FormLabel>Contact Name</FormLabel><FormControl><Input {...field} data-testid="input-company-contact" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="website" render={({ field }) => (
                  <FormItem><FormLabel>Website</FormLabel><FormControl><Input {...field} data-testid="input-company-website" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem className="col-span-2"><FormLabel>Description</FormLabel><FormControl><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-none min-h-[80px] bg-background" {...field} data-testid="input-company-description" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={createCompany.isPending} data-testid="button-submit-company">
                  {createCompany.isPending ? "Adding..." : "Add Company"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
