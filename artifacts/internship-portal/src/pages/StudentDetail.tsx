import { useParams, Link } from "wouter";
import { useGetStudent, useUpdateStudent, useListApplications, getGetStudentQueryKey, getListStudentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, GraduationCap, Mail, Phone, BookOpen, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-700 border-green-200",
  inactive: "bg-gray-100 text-gray-600 border-gray-200",
  graduated: "bg-blue-100 text-blue-700 border-blue-200",
};

const APP_STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  under_review: "bg-yellow-100 text-yellow-700 border-yellow-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  completed: "bg-purple-100 text-purple-700 border-purple-200",
  withdrawn: "bg-gray-100 text-gray-600 border-gray-200",
};

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const studentId = Number(id);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: student, isLoading } = useGetStudent(studentId, {
    query: { enabled: !!studentId, queryKey: getGetStudentQueryKey(studentId) },
  });
  const { data: applications } = useListApplications({ studentId });
  const updateStudent = useUpdateStudent();

  const handleStatusChange = (status: string) => {
    updateStudent.mutate({ id: studentId, data: { status } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStudentQueryKey(studentId) });
        queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
        toast({ title: "Student status updated" });
      },
      onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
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

  if (!student) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <p className="text-muted-foreground">Student not found</p>
        <Link href="/students"><Button variant="outline" className="mt-4"><ArrowLeft className="w-4 h-4 mr-2" />Back</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <Link href="/students">
        <Button variant="ghost" size="sm" className="mb-4 -ml-2" data-testid="button-back-students">
          <ArrowLeft className="w-4 h-4 mr-1" /> Students
        </Button>
      </Link>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-5">
          {/* Profile */}
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-700 font-bold text-lg">{student.name.slice(0, 2).toUpperCase()}</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-foreground" data-testid="text-student-name">{student.name}</h1>
                  <p className="text-sm text-muted-foreground">{student.major} · {student.university}</p>
                </div>
                <div className="ml-auto">
                  <Badge variant="outline" className={`${STATUS_COLORS[student.status] || ""}`} data-testid="badge-student-status">{student.status}</Badge>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate" data-testid="text-student-email">{student.email}</span>
                </div>
                {student.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="w-4 h-4 flex-shrink-0" />
                    <span>{student.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <GraduationCap className="w-4 h-4 flex-shrink-0" />
                  <span>Year {student.year}</span>
                </div>
                {student.gpa != null && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <BookOpen className="w-4 h-4 flex-shrink-0" />
                    <span>GPA {student.gpa.toFixed(2)}</span>
                  </div>
                )}
              </div>
              {student.bio && (
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">{student.bio}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Applications */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Applications</CardTitle></CardHeader>
            <CardContent>
              {!applications || applications.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No applications yet</p>
              ) : (
                <ul className="space-y-2">
                  {applications.map((app) => (
                    <li key={app.id}>
                      <Link href={`/applications/${app.id}`}>
                        <div className="flex items-center gap-3 p-3 rounded-lg border border-border hover:border-blue-200 hover:bg-blue-50/30 transition-colors cursor-pointer" data-testid={`app-link-${app.id}`}>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-foreground truncate">{app.internshipTitle}</p>
                            <p className="text-xs text-muted-foreground">{app.companyName} · {new Date(app.appliedAt).toLocaleDateString()}</p>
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

        {/* Side panel */}
        <div>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Manage Status</CardTitle></CardHeader>
            <CardContent>
              <Select value={student.status} onValueChange={handleStatusChange}>
                <SelectTrigger data-testid="select-student-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="graduated">Graduated</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-2">Change will take effect immediately.</p>
            </CardContent>
          </Card>
          <Card className="mt-4">
            <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Summary</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Total Applications</span><span className="font-semibold">{applications?.length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Approved</span><span className="font-semibold text-green-600">{applications?.filter(a => a.status === "approved").length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Completed</span><span className="font-semibold text-purple-600">{applications?.filter(a => a.status === "completed").length ?? 0}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Member since</span><span className="font-medium">{new Date(student.createdAt).toLocaleDateString()}</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
