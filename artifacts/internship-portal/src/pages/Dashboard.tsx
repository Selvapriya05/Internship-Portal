import { useGetDashboardStats, useGetDashboardActivity, useGetApplicationsByStatus } from "@workspace/api-client-react";
import { Users, Building2, Briefcase, FileText, CheckCircle, Clock, TrendingUp, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-700 border-blue-200",
  under_review: "bg-yellow-100 text-yellow-700 border-yellow-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  completed: "bg-purple-100 text-purple-700 border-purple-200",
  withdrawn: "bg-gray-100 text-gray-700 border-gray-200",
};

function StatCard({ label, value, icon: Icon, color }: { label: string; value?: number; icon: React.ElementType; color: string }) {
  return (
    <Card data-testid={`stat-card-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
            {value === undefined ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <p className="text-3xl font-bold text-foreground mt-1">{value}</p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data: stats } = useGetDashboardStats();
  const { data: activity } = useGetDashboardActivity({ limit: 10 });
  const { data: byStatus } = useGetApplicationsByStatus();

  const totalByStatus = byStatus?.reduce((acc, s) => acc + s.count, 0) || 0;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of internship programme activity</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Students" value={stats?.totalStudents} icon={Users} color="bg-blue-50 text-blue-600" />
        <StatCard label="Companies" value={stats?.totalCompanies} icon={Building2} color="bg-purple-50 text-purple-600" />
        <StatCard label="Internships" value={stats?.totalInternships} icon={Briefcase} color="bg-teal-50 text-teal-600" />
        <StatCard label="Applications" value={stats?.totalApplications} icon={FileText} color="bg-orange-50 text-orange-600" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Application pipeline */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500" />
              Application Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!byStatus ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : byStatus.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No applications yet</div>
            ) : (
              <div className="space-y-3">
                {byStatus.map((item) => {
                  const pct = totalByStatus > 0 ? Math.round((item.count / totalByStatus) * 100) : 0;
                  return (
                    <div key={item.status} data-testid={`pipeline-row-${item.status}`}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_COLORS[item.status] || "bg-gray-100 text-gray-600 border-gray-200"}`}>
                          {item.status.replace(/_/g, " ")}
                        </span>
                        <span className="text-sm font-semibold text-foreground">{item.count} <span className="text-muted-foreground font-normal text-xs">({pct}%)</span></span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-blue-500 transition-all duration-700"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick stats */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-8 h-8 text-green-500 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Completed</p>
                  {stats === undefined ? <Skeleton className="h-6 w-10 mt-1" /> : <p className="text-xl font-bold" data-testid="stat-completed">{stats.completedApplications}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Clock className="w-8 h-8 text-yellow-500 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Pending Review</p>
                  {stats === undefined ? <Skeleton className="h-6 w-10 mt-1" /> : <p className="text-xl font-bold" data-testid="stat-pending">{stats.pendingApplications}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-8 h-8 text-blue-500 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Active</p>
                  {stats === undefined ? <Skeleton className="h-6 w-10 mt-1" /> : <p className="text-xl font-bold" data-testid="stat-active">{stats.activeApplications}</p>}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent activity */}
      <Card className="mt-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-500" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!activity ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : activity.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">No recent activity</div>
          ) : (
            <ul className="divide-y divide-border">
              {activity.map((item) => (
                <li key={item.id} className="py-3 flex items-start gap-3" data-testid={`activity-item-${item.id}`}>
                  <div className="w-2 h-2 rounded-full bg-blue-400 mt-1.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{item.message}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{new Date(item.createdAt).toLocaleString()}</p>
                  </div>
                  <Badge variant="outline" className="text-xs flex-shrink-0">{item.entityType}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
