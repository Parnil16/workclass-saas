import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { AppShell } from "../layouts/AppShell";
import { useAuth } from "../hooks/useAuth";
import type { Team, TaskAssignment, AdminSubmission } from "../types/domain";
import * as teamService from "../services/team.service";
import * as taskService from "../services/task.service";
import * as submissionService from "../services/submission.service";
import * as announcementService from "../services/announcement.service";
import { getApiErrorMessage } from "../services/http";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { StatusBadge, RoleBadge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { formatDate } from "../utils/format";
import { cn } from "../utils/cn";

type Tab = "Tasks" | "Members" | "Announcements" | "Submissions";

export default function TeamDetailPage() {
  const { teamId } = useParams();
  const { user } = useAuth();
  
  const [team, setTeam] = useState<Team | null>(null);
  const [tasks, setTasks] = useState<TaskAssignment[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>("Tasks");
  const [taskFilter, setTaskFilter] = useState<"All" | "Pending" | "Submitted" | "Approved">("All");

  // Modals state
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", deadlineAt: "" });
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  
  const [isEditRoleOpen, setIsEditRoleOpen] = useState<{ userId: string; role: string; roleTitle: string } | null>(null);
  
  const [announcementContent, setAnnouncementContent] = useState("");

  async function loadData() {
    if (!teamId) return;
    setLoading(true);
    try {
      const teams = await teamService.getTeams();
      const foundTeam = teams.find(t => t.id === teamId);
      if (foundTeam) {
        setTeam(foundTeam);
        
        const [tasksData, membersData, announcementsData] = await Promise.all([
          taskService.getMyTasks(teamId),
          teamService.getMembers(teamId),
          announcementService.listTeamAnnouncements(teamId)
        ]);
        setTasks(tasksData);
        setMembers(membersData);
        setAnnouncements(announcementsData);
        
        if (foundTeam.role === "ADMIN") {
          const subs = await submissionService.listSubmissions(teamId);
          setSubmissions(subs);
        }
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to load team details"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [teamId]);

  if (!team && !loading) {
    return <AppShell breadcrumb="Teams"><EmptyState title="Team not found">The team you are looking for does not exist or you don't have access.</EmptyState></AppShell>;
  }

  const isAdmin = team?.role === "ADMIN";
  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const filteredTasks = tasks.filter(t => {
    if (taskFilter === "All") return true;
    return t.status === taskFilter.toUpperCase();
  });

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!teamId || !memberEmail) return;
    try {
      await teamService.addMember(teamId, { email: memberEmail });
      toast.success("Member added successfully");
      setIsAddMemberOpen(false);
      setMemberEmail("");
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to add member"));
    }
  }

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!teamId) return;
    
    // Convert local datetime-local to UTC string for backend
    const deadlineDate = new Date(taskForm.deadlineAt);
    
    try {
      await taskService.createTask(teamId, { 
        ...taskForm, 
        deadlineAt: deadlineDate.toISOString(),
        assigneeIds: selectedAssignees.length > 0 ? selectedAssignees : undefined
      });
      toast.success("Task created successfully");
      setIsCreatingTask(false);
      setTaskForm({ title: "", description: "", deadlineAt: "" });
      setSelectedAssignees([]);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to create task"));
    }
  }

  async function handleUpdateRole(e: React.FormEvent) {
    e.preventDefault();
    if (!teamId || !isEditRoleOpen) return;
    try {
      await teamService.updateMemberRole(teamId, isEditRoleOpen.userId, {
        role: isEditRoleOpen.role as "ADMIN" | "EMPLOYEE",
        roleTitle: isEditRoleOpen.roleTitle || null
      });
      toast.success("Role updated successfully");
      setIsEditRoleOpen(null);
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to update role"));
    }
  }

  async function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!teamId || !announcementContent.trim()) return;
    try {
      await announcementService.createAnnouncement(teamId, announcementContent);
      toast.success("Announcement posted");
      setAnnouncementContent("");
      loadData();
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to post announcement"));
    }
  }

  return (
    <AppShell breadcrumb={team ? `Teams / ${team.name}` : "Teams"}>
      {loading ? (
        <div className="animate-pulse flex flex-col gap-8">
           <div className="h-32 bg-slate-200 rounded-xl" />
           <div className="h-64 bg-slate-200 rounded-xl" />
        </div>
      ) : team && (
        <div className="space-y-6">
          {/* Team Header */}
          <div className="bg-white rounded-[10px] p-6 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
            <div className="flex items-center gap-5">
              <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl font-bold shadow-inner">
                {getInitials(team.name)}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{team.name}</h1>
                <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
                  {team.description || "No description provided"} 
                  <span className="text-slate-300">•</span>
                  {members.length || 1} members 
                  <span className="text-slate-300">•</span>
                  Created {formatDate(team.createdAt)}
                </p>
              </div>
            </div>
            
            {isAdmin && (
              <div className="flex items-center gap-3">
                <Button variant="secondary" onClick={() => setIsAddMemberOpen(true)}>
                  + Add Member
                </Button>
                <Button onClick={() => setIsCreatingTask(true)}>
                  + New Task
                </Button>
              </div>
            )}
          </div>

          {/* Tabs */}
          <div className="border-b border-slate-200">
            <nav className="flex gap-6 overflow-x-auto no-scrollbar">
              {(["Tasks", "Members", "Announcements", ...(isAdmin ? ["Submissions"] : [])] as Tab[]).map((tab) => (
                <button
                  key={tab}
                  className={cn(
                    "py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                    activeTab === tab 
                      ? "border-indigo-600 text-indigo-600" 
                      : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                  )}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-[10px] border border-slate-200 p-1 shadow-sm">
            {activeTab === "Tasks" && (
              <div>
                <div className="p-4 border-b border-slate-100 flex gap-2 overflow-x-auto no-scrollbar">
                  {(["All", "Pending", "Submitted", "Approved"] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setTaskFilter(filter)}
                      className={cn(
                        "px-4 py-1.5 rounded-[9999px] text-xs font-medium transition-colors whitespace-nowrap",
                        taskFilter === filter 
                          ? "bg-indigo-50 text-indigo-700" 
                          : "bg-transparent text-slate-600 hover:bg-slate-50"
                      )}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
                
                {filteredTasks.length === 0 ? (
                  <div className="p-8"><EmptyState title="No tasks found" /></div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[600px]">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/50">
                          <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Task</th>
                          <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Deadline</th>
                          <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                          <th className="p-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTasks.map((item) => {
                          const isOverdue = new Date(item.task.deadlineAt) < new Date() && item.status === "PENDING";
                          return (
                            <tr key={item.taskMemberId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/80 transition-colors">
                              <td className="p-4">
                                <p className="font-bold text-sm text-slate-900">{item.task.title}</p>
                              </td>
                              <td className="p-4">
                                <span className={cn("text-sm font-medium", isOverdue ? "text-red-600" : "text-slate-600")}>
                                  {formatDate(item.task.deadlineAt)}
                                </span>
                              </td>
                              <td className="p-4">
                                <StatusBadge status={isOverdue ? "OVERDUE" : item.status} />
                              </td>
                              <td className="p-4 text-right">
                                <Link to={`/tasks/${item.task.id}`} className="text-indigo-600 hover:text-indigo-800 text-sm font-medium">
                                  View
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
            
            {activeTab === "Members" && (
              <div className="p-6">
                <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                   Team Members
                   <span className="bg-slate-100 text-slate-600 py-0.5 px-2 rounded-full text-xs">{members.length}</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {members.map(member => (
                    <div key={member.id} className="flex flex-col p-4 border border-slate-200 rounded-[8px] bg-white hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between">
                         <div className="flex items-center gap-3 mb-3">
                           <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm border border-indigo-100">
                             {getInitials(member.email)}
                           </div>
                           <div className="overflow-hidden">
                             <p className="text-sm font-bold text-slate-900 truncate">{member.email}</p>
                             <p className="text-xs text-slate-500 mt-0.5 truncate">{member.roleTitle || (member.role === "ADMIN" ? "Admin" : "Employee")}</p>
                           </div>
                         </div>
                         <RoleBadge role={member.role} />
                      </div>
                      
                      {isAdmin && member.userId !== user?.id && (
                        <div className="mt-auto pt-3 border-t border-slate-100 flex justify-end">
                           <button 
                             onClick={() => setIsEditRoleOpen({ userId: member.userId, role: member.role, roleTitle: member.roleTitle || "" })}
                             className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                           >
                             Edit Role
                           </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === "Announcements" && (
              <div className="p-6 max-w-3xl">
                 {isAdmin && (
                   <form onSubmit={handlePostAnnouncement} className="mb-8 bg-slate-50 p-4 rounded-[8px] border border-slate-100">
                     <h3 className="text-sm font-bold text-slate-900 mb-3">Post Announcement</h3>
                     <Textarea 
                       placeholder="What's on your mind? This will be visible to all team members." 
                       value={announcementContent}
                       onChange={e => setAnnouncementContent(e.target.value)}
                       rows={3}
                     />
                     <div className="mt-3 flex justify-end">
                       <Button type="submit" disabled={!announcementContent.trim()}>Post</Button>
                     </div>
                   </form>
                 )}
                 
                 <h3 className="text-sm font-bold text-slate-900 mb-4">Recent Announcements</h3>
                 {announcements.length === 0 ? (
                   <EmptyState title="No Announcements" />
                 ) : (
                   <div className="space-y-4">
                     {announcements.map(ann => (
                       <div key={ann.id} className="p-4 border border-slate-200 rounded-[8px] bg-white">
                          <p className="text-slate-800 text-sm whitespace-pre-wrap">{ann.content}</p>
                          <p className="text-xs text-slate-400 mt-3">{formatDate(ann.createdAt)}</p>
                       </div>
                     ))}
                   </div>
                 )}
              </div>
            )}

            {activeTab === "Submissions" && isAdmin && (
               <div className="p-6">
                 {submissions.length === 0 ? (
                   <EmptyState title="No submissions yet" />
                 ) : (
                   <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-6 text-center max-w-lg mx-auto mt-8">
                     <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                       <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                     </div>
                     <h3 className="font-bold text-slate-900">Manage in Inbox</h3>
                     <p className="text-sm text-slate-500 mt-2 mb-4">Head over to the centralized Submissions Inbox to review and grade all pending work across your teams.</p>
                     <Link to="/submissions">
                        <Button>Go to Review Inbox</Button>
                     </Link>
                   </div>
                 )}
               </div>
            )}
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isAddMemberOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Add Team Member</h2>
            <form onSubmit={handleAddMember}>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Email Address</label>
                  <Input
                    type="email"
                    required
                    placeholder="colleague@company.com"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setIsAddMemberOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Add Member</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Edit Role Modal */}
      {isEditRoleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Edit Member Role</h2>
            <form onSubmit={handleUpdateRole}>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Access Level</label>
                  <select 
                    className="w-full rounded-[8px] border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    value={isEditRoleOpen.role}
                    onChange={(e) => setIsEditRoleOpen({...isEditRoleOpen, role: e.target.value})}
                  >
                    <option value="EMPLOYEE">Employee (Standard Access)</option>
                    <option value="ADMIN">Admin (Full Access)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Custom Role Title (Optional)</label>
                  <Input
                    placeholder="e.g. Software Developer, Manager"
                    value={isEditRoleOpen.roleTitle}
                    onChange={(e) => setIsEditRoleOpen({...isEditRoleOpen, roleTitle: e.target.value})}
                  />
                  <p className="text-xs text-slate-500 mt-1">This will be displayed instead of their default role name.</p>
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <Button type="button" variant="ghost" onClick={() => setIsEditRoleOpen(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* New Task Modal */}
      {isCreatingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto no-scrollbar">
            <h2 className="text-lg font-bold text-slate-900 mb-4">Create New Task</h2>
            <form onSubmit={handleCreateTask}>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Title</label>
                  <Input
                    required
                    placeholder="e.g. Complete Quarterly Report"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Description</label>
                  <Textarea
                    required
                    placeholder="Provide details about the task..."
                    rows={4}
                    value={taskForm.description}
                    onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Deadline</label>
                  <Input
                    type="datetime-local"
                    required
                    value={taskForm.deadlineAt}
                    onChange={(e) => setTaskForm({ ...taskForm, deadlineAt: e.target.value })}
                  />
                </div>
                
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-2 flex justify-between items-center">
                    Assignees
                    <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded">Optional</span>
                  </label>
                  <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-[8px] divide-y divide-slate-100 bg-white">
                     {members.map(m => (
                       <label key={m.userId} className="flex items-center gap-3 p-3 hover:bg-slate-50 cursor-pointer">
                         <input 
                           type="checkbox" 
                           className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                           checked={selectedAssignees.includes(m.userId)}
                           onChange={(e) => {
                             if (e.target.checked) {
                               setSelectedAssignees([...selectedAssignees, m.userId]);
                             } else {
                               setSelectedAssignees(selectedAssignees.filter(id => id !== m.userId));
                             }
                           }}
                         />
                         <div className="flex-1 min-w-0">
                           <p className="text-sm font-medium text-slate-900 truncate">{m.email}</p>
                           <p className="text-xs text-slate-500 truncate">{m.roleTitle || (m.role === "ADMIN" ? "Admin" : "Employee")}</p>
                         </div>
                       </label>
                     ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-2">If nobody is selected, the task will be assigned to all team members.</p>
                </div>

              </div>
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button type="button" variant="ghost" onClick={() => setIsCreatingTask(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create Task</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
