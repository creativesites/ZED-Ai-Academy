"use client";

import { useState, useEffect } from "react";
import { 
  Users, Mail, UserPlus, Search, MoreVertical, 
  Trash2, UserCheck, Shield, Loader2, Sparkles,
  LayoutGrid, ListFilter, UsersRound
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getCompanyStudents, getClassroomGroups, getCompanyCourses, addGroupMember, removeGroupMember } from "@/actions/classroom";
import { StudentInviteModal } from "@/components/tenant/admin/StudentInviteModal";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal
} from "@/components/ui/dropdown-menu";

export function StudentsTab({ 
  companyId, 
  isAdminOrInstructor, 
  companySlug,
  onViewPerformance,
}: { 
  companyId: string;
  isAdminOrInstructor: boolean;
  companySlug: string;
  onViewPerformance?: (studentId?: string) => void;
}) {
  const [students, setStudents] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  async function load() {
    try {
      const [studentData, groupData, courseData] = await Promise.all([
        getCompanyStudents(companyId),
        getClassroomGroups(companyId),
        getCompanyCourses(companyId),
      ]);
      setStudents(studentData);
      setGroups(groupData);
      setCourses(courseData);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load students");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [companyId]);

  const filteredStudents = students.filter(s => 
    s.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex h-full flex-col bg-slate-50/30 animate-in fade-in duration-300">
      {/* Header */}
      <div className="p-3 sm:p-5 lg:p-6 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-ink tracking-tight flex items-center gap-2">
              Student Directory
              <Users className="h-5 w-5 text-brand-text" />
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Manage and track your academy's learners.</p>
          </div>
          {isAdminOrInstructor && (
            <Button
              type="button"
              onClick={() => setIsInviteModalOpen(true)}
              className="bg-brand text-white hover:bg-brand-hover rounded-xl h-10 px-4 font-semibold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 w-full sm:w-auto"
            >
              <UserPlus className="h-4 w-4 shrink-0" />
              <span>Invite Student</span>
            </Button>
          )}
        </div>

        <StudentInviteModal
          open={isInviteModalOpen}
          onOpenChange={setIsInviteModalOpen}
          companyId={companyId}
          companySlug={companySlug}
          courses={courses}
          cohorts={groups}
          defaultMode="single"
          onSuccess={load}
        />

        <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 group-focus-within:text-brand-text transition-colors" />
            <Input 
              placeholder="Search by name or email..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-10 rounded-xl border-slate-200 bg-white shadow-xs focus:ring-brand/10 focus:border-brand/30 transition-all font-medium text-xs sm:text-sm"
            />
          </div>
          <Button variant="outline" className="hidden sm:flex h-10 w-10 rounded-xl border-slate-200 bg-white shrink-0 shadow-xs text-slate-400 hover:text-brand-text">
            <ListFilter className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Student List */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 pb-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <Loader2 className="h-10 w-10 animate-spin mb-4 text-brand-text" />
            <p className="text-[10px] font-black uppercase tracking-widest">Accessing Student Records...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 sm:gap-4">
            {filteredStudents.map((student) => (
              <div key={student.id} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md hover:border-brand/30 transition-all group flex items-center gap-3 sm:gap-4 relative overflow-hidden">
                <div className="absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity pointer-events-none">
                  <LayoutGrid className="h-24 w-24" />
                </div>
                
                <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-xl sm:rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 overflow-hidden shadow-inner group-hover:scale-105 transition-transform duration-500">
                  {student.avatar_url ? (
                    <img src={student.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Users className="h-6 w-6 sm:h-8 sm:w-8 text-slate-200" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm sm:text-lg font-black text-ink truncate group-hover:text-brand-text transition-colors">{student.full_name || "Unknown Learner"}</h4>
                    <div className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 text-[8px] font-black uppercase tracking-widest border border-emerald-100 shrink-0">Active</div>
                  </div>
                  <div className="flex items-center gap-4 text-slate-400 font-bold text-xs truncate">
                    <span className="flex items-center gap-1.5 truncate"><Mail className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{student.email}</span></span>
                  </div>
                </div>

                {isAdminOrInstructor && (
                  <DropdownMenu>
                    <DropdownMenuTrigger render={(props) => (
                      <Button {...props} variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-50">
                        <MoreVertical className="h-5 w-5 text-slate-400" />
                      </Button>
                    )} />
                    <DropdownMenuContent align="end" className="rounded-2xl p-2 border-slate-100 shadow-xl w-48">
                      <DropdownMenuItem 
                        onClick={() => onViewPerformance?.(student.id)}
                        className="rounded-xl font-bold text-slate-600 flex items-center gap-2 p-3 focus:bg-brand/5 focus:text-brand-text cursor-pointer"
                      >
                        <UserCheck className="h-4 w-4" /> View Gradebook &amp; Scores
                      </DropdownMenuItem>
                      
                      {groups.length > 0 && (
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger className="rounded-xl font-bold text-slate-600 flex items-center gap-2 p-3 focus:bg-brand/5 focus:text-brand-text cursor-pointer">
                            <UsersRound className="h-4 w-4" /> Assign to Cohort
                          </DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                            <DropdownMenuSubContent className="rounded-2xl p-2 border-slate-100 shadow-xl min-w-[160px]">
                              {groups.map(group => (
                                <DropdownMenuItem 
                                  key={group.id}
                                  onClick={async () => {
                                    try {
                                      await addGroupMember(group.id, student.id, companyId, companySlug);
                                      toast.success(`Assigned to ${group.name}`);
                                      await load();
                                    } catch (e: any) {
                                      toast.error(e.message);
                                    }
                                  }}
                                  className="rounded-xl font-bold text-slate-600 flex items-center p-3 focus:bg-brand/5 focus:text-brand-text cursor-pointer"
                                >
                                  {group.name}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>
                      )}

                      {groups.length > 0 && (
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger className="rounded-xl font-bold text-red-600 flex items-center gap-2 p-3 focus:bg-red-50 focus:text-red-700 cursor-pointer">
                            <Trash2 className="h-4 w-4" /> Remove from Cohort
                          </DropdownMenuSubTrigger>
                          <DropdownMenuPortal>
                            <DropdownMenuSubContent className="rounded-2xl p-2 border-slate-100 shadow-xl min-w-[160px]">
                              {groups.map(group => (
                                <DropdownMenuItem
                                  key={`remove-${group.id}`}
                                  onClick={async () => {
                                    try {
                                      await removeGroupMember(group.id, student.id, companyId, companySlug);
                                      toast.success(`Removed from ${group.name}`);
                                      await load();
                                    } catch (e: any) {
                                      toast.error(e.message);
                                    }
                                  }}
                                  className="rounded-xl font-bold text-red-600 flex items-center p-3 focus:bg-red-50 focus:text-red-700 cursor-pointer"
                                >
                                  {group.name}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuSubContent>
                          </DropdownMenuPortal>
                        </DropdownMenuSub>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            ))}

            {filteredStudents.length === 0 && (
              <div className="col-span-full py-14 text-center bg-white rounded-2xl border-2 border-dashed border-slate-200/80">
                <div className="h-14 w-14 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-4">
                   <Users className="h-7 w-7 text-slate-300" />
                </div>
                <h3 className="text-lg font-bold text-ink">No Students Found</h3>
                <p className="text-slate-400 text-xs mt-1.5 max-w-xs mx-auto">
                  {searchQuery ? `No results for "${searchQuery}"` : "This academy doesn't have any students enrolled yet."}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
