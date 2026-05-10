import { useParams, Link } from "wouter";
import { useGetInternship, useUpdateInternship, useListApplications, getGetInternshipQueryKey, getListInternshipsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin, Clock, DollarSign, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  open: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
  draft: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

const APP_STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  under_review: "bg-yellow-100 text-yellow-700 border-yellow-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  completed: "bg-purple-100 text-purple-700 border-purple-200",
  withdrawn: "bg-gray-100 text-gray-600 border-gray-200",
};

const TYPE_LABELS: Record<string, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  remote: "Remote",
  hybrid: "Hybrid",
};

export default function InternshipDetailPage() {
  const { id } = useParams<{ id: string }>();
  const internshipId = Number(id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: internship, isLoading } = useGetInternship(internshipId, {
    query: { enabled: !!internshipId, queryKey: getGetInternshipQueryKey(internshipId) },
  });
  const { data: applications } = useListApplications({ internshipId });
  const updateInternship = useUpdateInternship();

  const handleStatusChange = (status: string) => {
    updateInternship.mutate({ id: internshipId, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInternshipQueryKey(internshipId) });
        queryClient.invalidateQueries({ queryKey: getListInternshipsQueryKey() });
        toast({ title: "Status updated" });
      },
      onError: () => toast({ title: "Failed to update", variant: "destructive" }),
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!internship) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <p className="text-muted-foreground">Internship not found</p>
        <Link href="/internships"><Button variant="outline" className="mt-4"><ArrowLeft className="w-4 h-4 mr-2" />Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/internships">
        <Button variant="ghost" size="sm" className="mb-4 -ml-2" data-testid="button-back-internships">
          <ArrowLeft className="w-4 h-4 mr-1" /> Internships
        </Button>
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-xl font-bold text-foreground" data-testid="text-internship-title">{internship.title}</h1>
                  <Link href={`/companies/${internship.companyId}`}>
                    <p className="text-blue-600 font-medium text-sm mt-1 hover:underline cursor-pointer">{internship.companyName}</p>
                  </Link>
                </div>
                <Badge variant="outline" className={STATUS_COLORS[internship.status] || ""}>{internship.status}</Badge>
              </div>
              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{internship.location}</span>
                <span className="flex items-center gap-1.5"><Clock className="w-4 h-4" />{internship.duration}</span>
                {internship.stipend != null && <span className="flex items-center gap-1.5"><DollarSign className="w-4 h-4" />${internship.stipend.toLocaleString()}/mo</span>}
                <span className="px-2 py-0.5 bg-muted rounded text-xs font-medium">{TYPE_LABELS[internship.type] || internship.type}</span>
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{internship.description}</p>
              </div>
              {internship.skills && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-xs font-medium text-foreground mb-2">Required Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {internship.skills.split(",").map((skill) => (
                      <span key={skill.trim()} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-medium border border-blue-100">{skill.trim()}</span>
                    ))}
                  </div>
                </div>
              )}
              {internship.deadline && (
                <div className="mt-3">
                  <p className="text-xs text-muted-foreground">Application deadline: <span className="font-medium text-foreground">{internship.deadline}</span></p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Applications */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Applications ({applications?.length ?? 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {!applications || applications.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No applications yet</p>
              ) : (
                <ul className="space-y-2">
                  {applications.map((app) => (
                    <li key={app.id}>
                      <Link href={`/applications/${app.id}`}>
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-blue-200 hover:bg-blue-50/30 transition-colors cursor-pointer" data-testid={`app-link-${app.id}`}>
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                            <span className="text-blue-700 font-semibold text-xs">{app.studentName.slice(0, 2).toUpperCase()}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{app.studentName}</p>
                            <p className="text-xs text-muted-foreground">Applied {new Date(app.appliedAt).toLocaleDateString()}</p>
                          </div>
                          <Badge variant="outline" className={`text-xs flex-shrink-0 ${APP_STATUS_COLORS[app.status] || ""}`}>{app.status.replace(/_/g, " ")}</Badge>
                          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Manage Listing</CardTitle></CardHeader>
            <CardContent>
              <Select value={internship.status} onValueChange={handleStatusChange}>
                <SelectTrigger data-testid="select-internship-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Total applicants</span><span className="font-semibold">{applications?.length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Approved</span><span className="font-semibold text-green-600">{applications?.filter(a => a.status === "approved").length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Pending</span><span className="font-semibold text-yellow-600">{applications?.filter(a => ["submitted","under_review"].includes(a.status)).length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Posted</span><span className="font-medium">{new Date(internship.createdAt).toLocaleDateString()}</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
