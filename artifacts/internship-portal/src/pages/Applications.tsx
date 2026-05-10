import { useState } from "react";
import { Link } from "wouter";
import { useListApplications, useCreateApplication, useListStudents, useListInternships, getListApplicationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, FileText, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  under_review: "bg-yellow-100 text-yellow-700 border-yellow-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  completed: "bg-purple-100 text-purple-700 border-purple-200",
  withdrawn: "bg-gray-100 text-gray-600 border-gray-200",
};

const STATUS_OPTIONS = ["all", "submitted", "under_review", "approved", "rejected", "completed", "withdrawn"];

const formSchema = z.object({
  studentId: z.coerce.number().int().positive("Student required"),
  internshipId: z.coerce.number().int().positive("Internship required"),
  coverLetter: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export default function ApplicationsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: applications, isLoading } = useListApplications(
    statusFilter !== "all" ? { status: statusFilter } : undefined
  );
  const { data: students } = useListStudents();
  const { data: internships } = useListInternships();
  const createApplication = useCreateApplication();

  const filtered = applications?.filter((a) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return a.studentName.toLowerCase().includes(s) || a.internshipTitle.toLowerCase().includes(s) || a.companyName.toLowerCase().includes(s);
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { coverLetter: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    createApplication.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
        setShowDialog(false);
        form.reset();
        toast({ title: "Application submitted" });
      },
      onError: () => toast({ title: "Failed to submit application", variant: "destructive" }),
    });
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Applications</h1>
          <p className="text-muted-foreground text-sm mt-1">{filtered?.length ?? 0} applications</p>
        </div>
        <Button onClick={() => setShowDialog(true)} data-testid="button-add-application">
          <Plus className="w-4 h-4 mr-2" /> New Application
        </Button>
      </div>

      <div className="flex gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by student, internship, or company..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search-applications" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40" data-testid="select-application-status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>{s === "all" ? "All Status" : s.replace(/_/g, " ")}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : filtered?.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16">
          <FileText className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No applications found</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered?.map((app) => (
            <Link key={app.id} href={`/applications/${app.id}`}>
              <Card className="hover:shadow-md transition-all duration-150 cursor-pointer hover:border-blue-200" data-testid={`card-application-${app.id}`}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-slate-600 font-semibold text-xs">{app.studentName.slice(0, 2).toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-foreground">{app.studentName}</p>
                    <p className="text-xs text-muted-foreground truncate">{app.internshipTitle} · {app.companyName}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Applied {new Date(app.appliedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="outline" className={`text-xs ${STATUS_COLORS[app.status] || ""}`}>
                      {app.status.replace(/_/g, " ")}
                    </Badge>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Application</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <FormField control={form.control} name="studentId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Student</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value?.toString()}>
                    <FormControl><SelectTrigger data-testid="select-app-student"><SelectValue placeholder="Select student" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {students?.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="internshipId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Internship</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value?.toString()}>
                    <FormControl><SelectTrigger data-testid="select-app-internship"><SelectValue placeholder="Select internship" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {internships?.map((i) => <SelectItem key={i.id} value={String(i.id)}>{i.title} — {i.companyName}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="coverLetter" render={({ field }) => (
                <FormItem><FormLabel>Cover Letter</FormLabel><FormControl><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-none min-h-[100px] bg-background" {...field} data-testid="input-app-cover-letter" /></FormControl><FormMessage /></FormItem>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="startDate" render={({ field }) => (
                  <FormItem><FormLabel>Start Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-app-start-date" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="endDate" render={({ field }) => (
                  <FormItem><FormLabel>End Date</FormLabel><FormControl><Input type="date" {...field} data-testid="input-app-end-date" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={createApplication.isPending} data-testid="button-submit-application">
                  {createApplication.isPending ? "Submitting..." : "Submit Application"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
