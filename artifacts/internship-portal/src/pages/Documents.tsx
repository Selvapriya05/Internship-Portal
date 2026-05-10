import { useListDocuments, useListApplications } from "@workspace/api-client-react";
import { Link } from "wouter";
import { FileText, Award, File, BookOpen, Files } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

const DOC_TYPE_LABELS: Record<string, string> = {
  resume: "Resume",
  cover_letter: "Cover Letter",
  offer_letter: "Offer Letter",
  completion_certificate: "Completion Certificate",
  other: "Other",
};

const DOC_TYPE_COLORS: Record<string, string> = {
  resume: "bg-blue-100 text-blue-700 border-blue-200",
  cover_letter: "bg-purple-100 text-purple-700 border-purple-200",
  offer_letter: "bg-green-100 text-green-700 border-green-200",
  completion_certificate: "bg-amber-100 text-amber-700 border-amber-200",
  other: "bg-gray-100 text-gray-600 border-gray-200",
};

const DOC_ICONS: Record<string, React.ElementType> = {
  resume: FileText,
  cover_letter: BookOpen,
  offer_letter: File,
  completion_certificate: Award,
  other: Files,
};

export default function DocumentsPage() {
  const [typeFilter, setTypeFilter] = useState("all");
  const { data: documents, isLoading } = useListDocuments(typeFilter !== "all" ? { type: typeFilter } : undefined);
  const { data: applications } = useListApplications();

  const getAppInfo = (applicationId: number) => {
    const app = applications?.find((a) => a.id === applicationId);
    return app ? { studentName: app.studentName, title: app.internshipTitle } : null;
  };

  const filtered = documents?.filter((d) => typeFilter === "all" || d.type === typeFilter);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Documents</h1>
          <p className="text-muted-foreground text-sm mt-1">{filtered?.length ?? 0} documents</p>
        </div>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-48" data-testid="select-doc-type-filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            {Object.entries(DOC_TYPE_LABELS).map(([v, l]) => (
              <SelectItem key={v} value={v}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : filtered?.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Files className="w-12 h-12 text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground">No documents found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered?.map((doc) => {
            const Icon = DOC_ICONS[doc.type] || Files;
            const appInfo = getAppInfo(doc.applicationId);
            return (
              <Card key={doc.id} className="hover:shadow-md transition-all duration-150" data-testid={`card-doc-${doc.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${DOC_TYPE_COLORS[doc.type]?.replace("text-", "text-").replace("border-", "border-") || "bg-gray-100"}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{doc.name}</p>
                      {appInfo && (
                        <Link href={`/applications/${doc.applicationId}`}>
                          <p className="text-xs text-blue-600 hover:underline truncate cursor-pointer">{appInfo.studentName} · {appInfo.title}</p>
                        </Link>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <Badge variant="outline" className={`text-xs ${DOC_TYPE_COLORS[doc.type] || ""}`}>
                      {DOC_TYPE_LABELS[doc.type] || doc.type}
                    </Badge>
                  </div>
                  {doc.notes && <p className="text-xs text-muted-foreground mt-2">{doc.notes}</p>}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
