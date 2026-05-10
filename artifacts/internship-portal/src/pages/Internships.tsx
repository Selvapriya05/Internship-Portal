import { useState } from "react";
import { Link } from "wouter";
import { useListInternships, useCreateInternship, useListCompanies, getListInternshipsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, Briefcase, MapPin, Clock, DollarSign, ChevronRight } from "lucide-react";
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
  open: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
  draft: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

const TYPE_LABELS: Record<string, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  remote: "Remote",
  hybrid: "Hybrid",
};

const formSchema = z.object({
  companyId: z.coerce.number().int().positive("Company required"),
  title: z.string().min(1, "Title required"),
  description: z.string().min(1, "Description required"),
  location: z.string().min(1, "Location required"),
  type: z.enum(["full_time", "part_time", "remote", "hybrid"]),
  duration: z.string().min(1, "Duration required"),
  stipend: z.coerce.number().optional(),
  skills: z.string().optional(),
  deadline: z.string().optional(),
});

export default function InternshipsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: internships, isLoading } = useListInternships(search ? { search } : undefined);
  const { data: companies } = useListCompanies();
  const createInternship = useCreateInternship();

  const filtered = internships?.filter((i) => statusFilter === "all" || i.status === statusFilter);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", description: "", location: "", type: "full_time", duration: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    createInternship.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListInternshipsQueryKey() });
        setShowDialog(false);
        form.reset();
        toast({ title: "Internship posted successfully" });
      },
      onError: () => toast({ title: "Failed to post internship", variant: "destructive" }),
    });
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Internships</h1>
          <p className="text-muted-foreground text-sm mt-1">{filtered?.length ?? 0} listings</p>
        </div>
        <Button onClick={() => setShowDialog(true)} data-testid="button-add-internship">
          <Plus className="w-4 h-4 mr-2" /> Post Internship
        </Button>
      </div>

      <div className="flex gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search internships..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} data-testid="input-search-internships" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36" data-testid="select-status-filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}</div>
      ) : filtered?.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16">
          <Briefcase className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No internships found</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered?.map((internship) => (
            <Link key={internship.id} href={`/internships/${internship.id}`}>
              <Card className="hover:shadow-md transition-all duration-150 cursor-pointer hover:border-blue-200" data-testid={`card-internship-${internship.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold text-sm text-foreground">{internship.title}</h3>
                        <Badge variant="outline" className={`text-xs ${STATUS_COLORS[internship.status] || ""}`}>{internship.status}</Badge>
                      </div>
                      <p className="text-sm text-blue-600 font-medium mb-2">{internship.companyName}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{internship.description}</p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{internship.location}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{internship.duration}</span>
                        {internship.stipend != null && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${internship.stipend.toLocaleString()}/mo</span>}
                        <span className="px-1.5 py-0.5 bg-muted rounded text-xs">{TYPE_LABELS[internship.type] || internship.type}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-1" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Post Internship</DialogTitle></DialogHeader>
          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <FormField control={form.control} name="companyId" render={({ field }) => (
                <FormItem>
                  <FormLabel>Company</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value?.toString()}>
                    <FormControl>
                      <SelectTrigger data-testid="select-internship-company"><SelectValue placeholder="Select company" /></SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {companies?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} data-testid="input-internship-title" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem><FormLabel>Description</FormLabel><FormControl><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-none min-h-[100px] bg-background" {...field} data-testid="input-internship-description" /></FormControl><FormMessage /></FormItem>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="location" render={({ field }) => (
                  <FormItem><FormLabel>Location</FormLabel><FormControl><Input {...field} data-testid="input-internship-location" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger data-testid="select-internship-type"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="full_time">Full-time</SelectItem>
                        <SelectItem value="part_time">Part-time</SelectItem>
                        <SelectItem value="remote">Remote</SelectItem>
                        <SelectItem value="hybrid">Hybrid</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="duration" render={({ field }) => (
                  <FormItem><FormLabel>Duration</FormLabel><FormControl><Input placeholder="e.g. 12 weeks" {...field} data-testid="input-internship-duration" /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="stipend" render={({ field }) => (
                  <FormItem><FormLabel>Stipend ($/mo)</FormLabel><FormControl><Input type="number" {...field} data-testid="input-internship-stipend" /></FormControl><FormMessage /></FormItem>
                )} />
              </div>
              <FormField control={form.control} name="skills" render={({ field }) => (
                <FormItem><FormLabel>Skills (comma-separated)</FormLabel><FormControl><Input {...field} data-testid="input-internship-skills" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="deadline" render={({ field }) => (
                <FormItem><FormLabel>Application Deadline</FormLabel><FormControl><Input type="date" {...field} data-testid="input-internship-deadline" /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={createInternship.isPending} data-testid="button-submit-internship">
                  {createInternship.isPending ? "Posting..." : "Post Internship"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
