import { useParams, Link } from "wouter";
import { useGetCompany, useUpdateCompany, useListInternships, useListApplications, getGetCompanyQueryKey, getListCompaniesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Globe, Mail, Phone, Building2, ChevronRight, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-700 border-green-200",
  inactive: "bg-gray-100 text-gray-600 border-gray-200",
  pending: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

const INTERNSHIP_STATUS_COLORS: Record<string, string> = {
  open: "bg-green-100 text-green-700 border-green-200",
  closed: "bg-gray-100 text-gray-600 border-gray-200",
  draft: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const companyId = Number(id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: company, isLoading } = useGetCompany(companyId, {
    query: { enabled: !!companyId, queryKey: getGetCompanyQueryKey(companyId) },
  });
  const { data: internships } = useListInternships({ companyId });
  const { data: applications } = useListApplications();
  const updateCompany = useUpdateCompany();

  const companyApplications = applications?.filter((a) =>
    internships?.some((i) => i.id === a.internshipId)
  );

  const handleStatusChange = (status: string) => {
    updateCompany.mutate({ id: companyId, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCompanyQueryKey(companyId) });
        queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
        toast({ title: "Company status updated" });
      },
      onError: () => toast({ title: "Failed to update", variant: "destructive" }),
    });
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <p className="text-muted-foreground">Company not found</p>
        <Link href="/companies"><Button variant="outline" className="mt-4"><ArrowLeft className="w-4 h-4 mr-2" />Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/companies">
        <Button variant="ghost" size="sm" className="mb-4 -ml-2" data-testid="button-back-companies">
          <ArrowLeft className="w-4 h-4 mr-1" /> Companies
        </Button>
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-7 h-7 text-slate-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="text-xl font-bold text-foreground" data-testid="text-company-name">{company.name}</h1>
                  <p className="text-sm text-muted-foreground">{company.industry}</p>
                </div>
                <Badge variant="outline" className={STATUS_COLORS[company.status] || ""}>{company.status}</Badge>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{company.contactEmail}</span>
                </div>
                {company.contactName && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Building2 className="w-4 h-4 flex-shrink-0" />
                    <span>{company.contactName}</span>
                  </div>
                )}
                {company.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span>{company.phone}</span>
                  </div>
                )}
                {company.website && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Globe className="w-4 h-4 flex-shrink-0" />
                    <a href={company.website} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">{company.website}</a>
                  </div>
                )}
                {company.address && (
                  <div className="flex items-center gap-2 text-muted-foreground col-span-2">
                    <MapPin className="w-4 h-4 flex-shrink-0" />
                    <span>{company.address}</span>
                  </div>
                )}
              </div>
              {company.description && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">{company.description}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Internship listings */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Internship Listings</CardTitle></CardHeader>
            <CardContent>
              {!internships || internships.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No internships posted</p>
              ) : (
                <ul className="space-y-2">
                  {internships.map((internship) => (
                    <li key={internship.id}>
                      <Link href={`/internships/${internship.id}`}>
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-blue-200 hover:bg-blue-50/30 transition-colors cursor-pointer" data-testid={`internship-link-${internship.id}`}>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{internship.title}</p>
                            <p className="text-xs text-muted-foreground">{internship.location} · {internship.duration}</p>
                          </div>
                          <Badge variant="outline" className={`text-xs flex-shrink-0 ${INTERNSHIP_STATUS_COLORS[internship.status] || ""}`}>{internship.status}</Badge>
                          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Recent applications */}
          {companyApplications && companyApplications.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Recent Applications</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {companyApplications.slice(0, 5).map((app) => (
                    <li key={app.id}>
                      <Link href={`/applications/${app.id}`}>
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-blue-200 hover:bg-blue-50/30 transition-colors cursor-pointer">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{app.studentName}</p>
                            <p className="text-xs text-muted-foreground truncate">{app.internshipTitle}</p>
                          </div>
                          <Badge variant="outline" className="text-xs flex-shrink-0">{app.status.replace(/_/g, " ")}</Badge>
                          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Manage Status</CardTitle></CardHeader>
            <CardContent>
              <Select value={company.status} onValueChange={handleStatusChange}>
                <SelectTrigger data-testid="select-company-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Internships</span><span className="font-semibold">{internships?.length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Open Listings</span><span className="font-semibold text-green-600">{internships?.filter(i => i.status === "open").length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Total Applications</span><span className="font-semibold">{companyApplications?.length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Partner since</span><span className="font-medium">{new Date(company.createdAt).toLocaleDateString()}</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
