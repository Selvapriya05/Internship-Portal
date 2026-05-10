import { useState } from "react";
import { Link } from "wouter";
import { useListStudents, useCreateStudent, getListStudentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, GraduationCap, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";

const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-700 border-green-200",
  inactive: "bg-gray-100 text-gray-600 border-gray-200",
  graduated: "bg-blue-100 text-blue-700 border-blue-200",
};

const formSchema = z.object({
  name: z.string().min(1, "Name required"),
  email: z.string().email("Valid email required"),
  university: z.string().min(1, "University required"),
  major: z.string().min(1, "Major required"),
  year: z.coerce.number().int().min(1).max(6),
  gpa: z.coerce.number().min(0).max(4).optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
});

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [showDialog, setShowDialog] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: students, isLoading } = useListStudents(search ? { search } : undefined);
  const createStudent = useCreateStudent();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", email: "", university: "", major: "", year: 3 },
  });

  const onSubmit = form.handleSubmit((values) => {
    createStudent.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
          setShowDialog(false);
          form.reset();
          toast({ title: "Student added successfully" });
        },
        onError: () => toast({ title: "Failed to add student", variant: "destructive" }),
      }
    );
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Students</h1>
          <p className="text-muted-foreground text-sm mt-1">{students?.length ?? 0} registered students</p>
        </div>
        <Button onClick={() => setShowDialog(true)} data-testid="button-add-student">
          <Plus className="w-4 h-4 mr-2" /> Add Student
        </Button>
      </div>

      <div className="relative mb-5">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search by name, email or university..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-students"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
        </div>
      ) : students?.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16">
          <GraduationCap className="w-12 h-12 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">No students found</p>
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {students?.map((student) => (
            <Link key={student.id} href={`/students/${student.id}`}>
              <Card className="hover:shadow-md transition-all duration-150 cursor-pointer hover:border-blue-200" data-testid={`card-student-${student.id}`}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-700 font-semibold text-sm">{student.name.slice(0, 2).toUpperCase()}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground text-sm">{student.name}</p>
                    <p className="text-muted-foreground text-xs truncate">{student.email} · {student.university} · {student.major}</p>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs text-muted-foreground">Year {student.year}</p>
                      {student.gpa != null && <p className="text-xs font-medium">GPA {student.gpa.toFixed(1)}</p>}
                    </div>
                    <Badge variant="outline" className={`text-xs ${STATUS_COLORS[student.status] || ""}`}>{student.status}</Badge>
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
          <DialogHeader>
            <DialogTitle>Add New Student</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Full Name</FormLabel>
                    <FormControl><Input {...field} data-testid="input-student-name" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" {...field} data-testid="input-student-email" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="university" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>University</FormLabel>
                    <FormControl><Input {...field} data-testid="input-student-university" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="major" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Major</FormLabel>
                    <FormControl><Input {...field} data-testid="input-student-major" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="year" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <FormControl><Input type="number" min={1} max={6} {...field} data-testid="input-student-year" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="gpa" render={({ field }) => (
                  <FormItem>
                    <FormLabel>GPA (optional)</FormLabel>
                    <FormControl><Input type="number" step="0.1" min={0} max={4} {...field} data-testid="input-student-gpa" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (optional)</FormLabel>
                    <FormControl><Input {...field} data-testid="input-student-phone" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="bio" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Bio (optional)</FormLabel>
                    <FormControl><textarea className="w-full border border-input rounded-md px-3 py-2 text-sm resize-none min-h-[80px] bg-background" {...field} data-testid="input-student-bio" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <DialogFooter>
                <Button variant="outline" type="button" onClick={() => setShowDialog(false)}>Cancel</Button>
                <Button type="submit" disabled={createStudent.isPending} data-testid="button-submit-student">
                  {createStudent.isPending ? "Adding..." : "Add Student"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
