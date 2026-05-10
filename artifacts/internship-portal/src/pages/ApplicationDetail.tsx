import { useParams, Link } from "wouter";
import {
  useGetApplication, useUpdateApplication, useListMilestones, useCreateMilestone,
  useUpdateMilestone, useListDocuments, useCreateDocument,
  getGetApplicationQueryKey, getListMilestonesQueryKey, getListDocumentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle, Circle, Clock, AlertCircle, FileText, Plus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  under_review: "bg-yellow-100 text-yellow-700 border-yellow-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  completed: "bg-purple-100 text-purple-700 border-purple-200",
  withdrawn: "bg-gray-100 text-gray-600 border-gray-200",
};

const MILESTONE_ICON: Record<string, React.ElementType> = {
  completed: CheckCircle,
  in_progress: Clock,
  overdue: AlertCircle,
  pending: Circle,
};

const MILESTONE_COLORS: Record<string, string> = {
  completed: "text-green-500",
  in_progress: "text-blue-500",
  overdue: "text-red-500",
  pending: "text-muted-foreground",
};

const DOC_TYPE_LABELS: Record<string, string> = {
  resume: "Resume",
  cover_letter: "Cover Letter",
  offer_letter: "Offer Letter",
  completion_certificate: "Completion Certificate",
  other: "Other",
};

const reviewSchema = z.object({
  status: z.string().min(1),
  reviewerNotes: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

const milestoneSchema = z.object({
  title: z.string().min(1, "Title required"),
  description: z.string().optional(),
  dueDate: z.string().min(1, "Due date required"),
});

const docSchema = z.object({
  type: z.string().min(1),
  name: z.string().min(1, "Name required"),
  url: z.string().min(1, "URL required"),
  notes: z.string().optional(),
});

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const appId = Number(id);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [showDocDialog, setShowDocDialog] = useState(false);

  const { data: application, isLoading } = useGetApplication(appId, {
    query: { enabled: !!appId, queryKey: getGetApplicationQueryKey(appId) },
  });
  const { data: milestones } = useListMilestones({ applicationId: appId });
  const { data: documents } = useListDocuments({ applicationId: appId });

  const updateApplication = useUpdateApplication();
  const createMilestone = useCreateMilestone();
  const updateMilestone = useUpdateMilestone();
  const createDocument = useCreateDocument();

  const reviewForm = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { status: application?.status || "", reviewerNotes: application?.reviewerNotes || "" },
    values: { status: application?.status || "", reviewerNotes: application?.reviewerNotes || "", startDate: application?.startDate || "", endDate: application?.endDate || "" },
  });

  const milestoneForm = useForm<z.infer<typeof milestoneSchema>>({
    resolver: zodResolver(milestoneSchema),
    defaultValues: { title: "", dueDate: "" },
  });

  const docForm = useForm<z.infer<typeof docSchema>>({
    resolver: zodResolver(docSchema),
    defaultValues: { type: "other", name: "", url: "" },
  });

  const onUpdateStatus = reviewForm.handleSubmit((values) => {
    updateApplication.mutate({ id: appId, data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetApplicationQueryKey(appId) });
        toast({ title: "Application updated" });
      },
      onError: () => toast({ title: "Failed to update", variant: "destructive" }),
    });
  });

  const onAddMilestone = milestoneForm.handleSubmit((values) => {
    createMilestone.mutate({ data: { applicationId: appId, ...values } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMilestonesQueryKey({ applicationId: appId }) });
        setShowMilestoneDialog(false);
        milestoneForm.reset();
        toast({ title: "Milestone added" });
      },
      onError: () => toast({ title: "Failed to add milestone", variant: "destructive" }),
    });
  });

  const onAddDocument = docForm.handleSubmit((values) => {
    createDocument.mutate({ data: { applicationId: appId, ...values } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDocumentsQueryKey({ applicationId: appId }) });
        setShowDocDialog(false);
        docForm.reset();
        toast({ title: "Document added" });
      },
      onError: () => toast({ title: "Failed to add document", variant: "destructive" }),
    });
  });

  const toggleMilestone = (milestoneId: number, current: string) => {
    const newStatus = current === "completed" ? "pending" : "completed";
    const completedAt = newStatus === "completed" ? new Date().toISOString().split("T")[0] : undefined;
    updateMilestone.mutate({ id: milestoneId, data: { status: newStatus, completedAt } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMilestonesQueryKey({ applicationId: appId }) });
        toast({ title: `Milestone marked as ${newStatus}` });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (!application) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <p className="text-muted-foreground">Application not found</p>
        <Link href="/applications"><Button variant="outline" className="mt-4"><ArrowLeft className="w-4 h-4 mr-2" />Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/applications">
        <Button variant="ghost" size="sm" className="mb-4 -ml-2" data-testid="button-back-applications">
          <ArrowLeft className="w-4 h-4 mr-1" /> Applications
        </Button>
      </Link>

      <div className="flex items-start justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{application.studentName}</h1>
          <p className="text-muted-foreground text-sm mt-1">{application.internshipTitle} · {application.companyName}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Applied {new Date(application.appliedAt).toLocaleDateString()}</p>
        </div>
        <Badge variant="outline" className={`text-sm px-3 py-1 ${STATUS_COLORS[application.status] || ""}`} data-testid="badge-application-status">
          {application.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Cover letter */}
          {application.coverLetter && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Cover Letter</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{application.coverLetter}</p>
              </CardContent>
            </Card>
          )}

          {/* Milestones */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Milestones</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setShowMilestoneDialog(true)} data-testid="button-add-milestone">
                <Plus className="w-3 h-3 mr-1" /> Add
              </Button>
            </CardHeader>
            <CardContent>
              {!milestones || milestones.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No milestones yet</p>
              ) : (
                <ul className="space-y-2">
                  {milestones.map((m) => {
                    const Icon = MILESTONE_ICON[m.status] || Circle;
                    return (
                      <li key={m.id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer group" onClick={() => toggleMilestone(m.id, m.status)} data-testid={`milestone-item-${m.id}`}>
                        <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${MILESTONE_COLORS[m.status]}`} />
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${m.status === "completed" ? "line-through text-muted-foreground" : "text-foreground"}`}>{m.title}</p>
                          {m.description && <p className="text-xs text-muted-foreground truncate">{m.description}</p>}
                          <p className="text-xs text-muted-foreground mt-0.5">Due {m.dueDate}</p>
                        </div>
                        <Badge variant="outline" className="text-xs flex-shrink-0">{m.status.replace(/_/g, " ")}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Documents */}
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Documents</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setShowDocDialog(true)} data-testid="button-add-document">
                <Plus className="w-3 h-3 mr-1" /> Add
              </Button>
            </CardHeader>
            <CardContent>
              {!documents || documents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No documents uploaded</p>
              ) : (
                <ul className="space-y-2">
                  {documents.map((doc) => (
                    <li key={doc.id} className="flex items-center gap-3 p-2 rounded-lg border border-border" data-testid={`doc-item-${doc.id}`}>
                      <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{doc.name}</p>
                        <p className="text-xs text-muted-foreground">{DOC_TYPE_LABELS[doc.type] || doc.type} · {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                      </div>
                      <Badge variant="outline" className="text-xs flex-shrink-0">{DOC_TYPE_LABELS[doc.type] || doc.type}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Review panel */}
        <div>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Review &amp; Update</CardTitle></CardHeader>
            <CardContent>
              <Form {...reviewForm}>
                <form onSubmit={onUpdateStatus} className="space-y-4">
                  <FormField control={reviewForm.control} name="status" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger data-testid="select-update-status"><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          {["submitted", "under_review", "approved", "rejected", "completed", "withdrawn"].map((s) => (
                            <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={reviewForm.control} name="reviewerNotes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reviewer Notes</FormLabel>
                      <FormControl><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-none min-h-[80px] bg-background" {...field} data-testid="input-reviewer-notes" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-2">
                    <FormField control={reviewForm.control} name="startDate" render={({ field }) => (
                      <FormItem><FormLabel className="text-xs">Start Date</FormLabel><FormControl><input type="date" className="w-full border border-input rounded-md px-2 py-1.5 text-xs bg-background" {...field} /></FormControl></FormItem>
                    )} />
                    <FormField control={reviewForm.control} name="endDate" render={({ field }) => (
                      <FormItem><FormLabel className="text-xs">End Date</FormLabel><FormControl><input type="date" className="w-full border border-input rounded-md px-2 py-1.5 text-xs bg-background" {...field} /></FormControl></FormItem>
                    )} />
                  </div>
                  <Button type="submit" className="w-full" disabled={updateApplication.isPending} data-testid="button-update-application">
                    {updateApplication.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          {/* Application details */}
          <Card className="mt-4">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Details</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {application.startDate && <div className="flex justify-between"><span className="text-muted-foreground">Start</span><span className="font-medium">{application.startDate}</span></div>}
              {application.endDate && <div className="flex justify-between"><span className="text-muted-foreground">End</span><span className="font-medium">{application.endDate}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">Last updated</span><span className="font-medium">{new Date(application.updatedAt).toLocaleDateString()}</span></div>
              {application.notes && <div><p className="text-muted-foreground mb-1">Notes</p><p>{application.notes}</p></div>}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Milestone dialog */}
      <Dialog open={showMilestoneDialog} onOpenChange={setShowMilestoneDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Milestone</DialogTitle></DialogHeader>
          <Form {...milestoneForm}>
            <form onSubmit={onAddMilestone} className="space-y-4">
              <FormField control={milestoneForm.control} name="title" render={({ field }) => (
                <FormItem><FormLabel>Title</FormLabel><FormControl><input className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background" {...field} data-testid="input-milestone-title" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={milestoneForm.control} name="description" render={({ field }) => (
                <FormItem><FormLabel>Description (optional)</FormLabel><FormControl><input className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background" {...field} /></FormControl></FormItem>
              )} />
              <FormField control={milestoneForm.control} name="dueDate" render={({ field }) => (
                <FormItem><FormLabel>Due Date</FormLabel><FormControl><input type="date" className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background" {...field} data-testid="input-milestone-due-date" /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowMilestoneDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={createMilestone.isPending} data-testid="button-submit-milestone">Add</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Document dialog */}
      <Dialog open={showDocDialog} onOpenChange={setShowDocDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Document</DialogTitle></DialogHeader>
          <Form {...docForm}>
            <form onSubmit={onAddDocument} className="space-y-4">
              <FormField control={docForm.control} name="type" render={({ field }) => (
                <FormItem>
                  <FormLabel>Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger data-testid="select-doc-type"><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      {Object.entries(DOC_TYPE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={docForm.control} name="name" render={({ field }) => (
                <FormItem><FormLabel>File Name</FormLabel><FormControl><input className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background" {...field} data-testid="input-doc-name" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={docForm.control} name="url" render={({ field }) => (
                <FormItem><FormLabel>URL / Path</FormLabel><FormControl><input className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background" {...field} data-testid="input-doc-url" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={docForm.control} name="notes" render={({ field }) => (
                <FormItem><FormLabel>Notes (optional)</FormLabel><FormControl><input className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background" {...field} /></FormControl></FormItem>
              )} />
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowDocDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={createDocument.isPending} data-testid="button-submit-document">Add</Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
