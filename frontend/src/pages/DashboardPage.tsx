import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AppShell } from "../layouts/AppShell";
import { useAuth } from "../hooks/useAuth";
import type { TaskAssignment, Team } from "../types/domain";
import { getApiErrorMessage } from "../services/http";
import * as teamService from "../services/team.service";
import * as taskService from "../services/task.service";
import * as announcementService from "../services/announcement.service";
import { Card } from "../components/ui/Card";
import { StatusBadge, RoleBadge } from "../components/ui/Badge";
import { formatDate } from "../utils/format";
import { cn } from "../utils/cn";
import { Link } from "react-router-dom";

export default function DashboardPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [tasks, setTasks] = useState<TaskAssignment[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const teamsData = await teamService.getTeams();
        setTeams(teamsData);

        if (teamsData.length > 0) {
          // Fetch tasks for all teams
          const allTasksPromises = teamsData.map(team => taskService.getMyTasks(team.id));
          const allTasksResults = await Promise.all(allTasksPromises);
          
          const flatTasks = allTasksResults.flat().sort((a, b) => {
             return new Date(a.task.deadlineAt).getTime() - new Date(b.task.deadlineAt).getTime();
          });
          setTasks(flatTasks);

          // Fetch announcements for all teams
          const allAnnsPromises = teamsData.map(team => 
            announcementService.listTeamAnnouncements(team.id).then(anns => 
              anns.map((a: any) => ({ ...a, teamName: team.name }))
            )
          );
          const allAnnsResults = await Promise.all(allAnnsPromises);
          
          const flatAnns = allAnnsResults.flat().sort((a, b) => {
             return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          });
          setAnnouncements(flatAnns.slice(0, 5)); // show latest 5
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Failed to load dashboard"));
      } finally {
        setLoading(false);
      }
    }

    if (user) {
      loadDashboard();
    }
  }, [user]);

  if (!user) return null;

  const pendingCount = tasks.filter((t) => t.status === "PENDING").length;
  const submittedCount = tasks.filter((t) => t.status === "SUBMITTED").length;
  const approvedCount = tasks.filter((t) => t.status === "APPROVED").length;
  
  const dueThisWeekCount = tasks.filter(t => {
    if (t.status === "APPROVED") return false;
    const deadline = new Date(t.task.deadlineAt);
    const now = new Date();
    const diffTime = deadline.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7;
  }).length;

  const totalTasks = tasks.length;
  const progressPercentage = totalTasks === 0 ? 0 : Math.round(((approvedCount + submittedCount) / totalTasks) * 100);
  
  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const getUrgencyColor = (status: string, deadline: string) => {
    if (status === "APPROVED") return "#4F46E5"; // Indigo
    const date = new Date(deadline);
    const now = new Date();
    if (date < now) return "#DC2626"; // Red (overdue)
    return "#D97706"; // Amber (pending)
  };

  const getUrgencyLabel = (deadline: string) => {
    const date = new Date(deadline);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'}`;
    if (diffDays === 0) return "Due today";
    return `Due in ${diffDays} day${diffDays === 1 ? '' : 's'}`;
  };

  const greetingTime = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";

  return (
    <AppShell breadcrumb="Dashboard">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{greetingTime}, {user.email.split('@')[0]}</h1>
        <p className="text-slate-500 text-sm mt-1">{formatDate(new Date().toISOString())}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Pending Tasks</p>
            <div className="w-6 h-6 rounded bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xs">!</div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{pendingCount}</p>
        </Card>
        <Card className="flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Submitted</p>
            <div className="w-6 h-6 rounded bg-indigo-50 text-indigo-500 flex items-center justify-center font-bold text-xs">✓</div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{submittedCount}</p>
        </Card>
        <Card className="flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <p className="text-sm font-medium text-slate-500">Approved</p>
            <div className="w-6 h-6 rounded bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xs">★</div>
          </div>
          <p className="text-3xl font-bold text-slate-900 mt-2">{approvedCount}</p>
        </Card>
        <Card className="flex flex-col justify-between bg-indigo-600 border-indigo-600 text-white">
          <p className="text-sm font-medium text-indigo-100">Due This Week</p>
          <div>
            <p className="text-4xl font-bold mt-1">{dueThisWeekCount}</p>
            <p className="text-xs text-indigo-200 mt-1">tasks need attention</p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Upcoming Tasks */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 mb-2">Upcoming Tasks</h2>
          
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <Card key={i} className="animate-pulse h-28" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <Card className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900">You're all caught up!</h3>
              <p className="text-sm text-slate-500 mt-1">No pending tasks assigned to you right now.</p>
            </Card>
          ) : (
            tasks.map(item => {
              const urgencyColor = getUrgencyColor(item.status, item.task.deadlineAt);
              const team = teams.find(t => t.id === item.task.teamId);
              
              return (
                <Link key={item.taskMemberId} to={`/tasks/${item.task.id}`} className="block transition-transform hover:-translate-y-1">
                  <Card highlightColor={urgencyColor} className="hover:shadow-md transition-shadow">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-slate-900 text-base">{item.task.title}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-slate-500 font-medium">{team?.name || 'Unknown Team'}</span>
                          <span className="text-slate-300">•</span>
                          <span className={cn("text-sm", 
                            item.status === 'APPROVED' ? 'text-slate-500' :
                            new Date(item.task.deadlineAt) < new Date() ? 'text-red-600 font-medium' : 'text-slate-500'
                          )}>
                            {item.status === 'APPROVED' ? 'Completed' : getUrgencyLabel(item.task.deadlineAt)}
                          </span>
                        </div>
                        <div className="mt-3">
                           <StatusBadge status={new Date(item.task.deadlineAt) < new Date() && item.status === 'PENDING' ? 'OVERDUE' : item.status} />
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                          <div 
                            className="h-full rounded-full" 
                            style={{ 
                              width: item.status === 'APPROVED' || item.status === 'SUBMITTED' ? '100%' : '30%',
                              backgroundColor: urgencyColor 
                            }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-500 hidden sm:block">
                          {item.status === 'APPROVED' ? 'Done' : item.status === 'SUBMITTED' ? 'Submitted' : new Date(item.task.deadlineAt) < new Date() ? 'Overdue' : 'Not started'}
                        </span>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })
          )}
        </div>

        {/* Right Column - Announcements & Progress */}
        <div className="space-y-6">
          <Card className="p-0 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Announcements</h2>
            </div>
            <div className="p-5 space-y-5">
              {announcements.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">No recent announcements.</p>
              ) : announcements.map(ann => (
                <div key={ann.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5 bg-indigo-100 text-indigo-700">
                    {getInitials(ann.teamName)}
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{ann.teamName}</h4>
                      <span className="text-xs text-slate-400 whitespace-nowrap">{formatDate(ann.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5 leading-relaxed">{ann.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-bold text-slate-900 mb-4">My Progress</h2>
            <div className="flex items-center justify-center gap-6">
              <div className="relative w-28 h-28 flex items-center justify-center">
                {/* SVG Donut Chart */}
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-slate-100"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="text-indigo-600 transition-all duration-1000 ease-out"
                    strokeDasharray={`${progressPercentage}, 100`}
                    strokeWidth="3"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-slate-900">{progressPercentage}%</span>
                  <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">Complete</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-600" />
                  <span className="text-xs text-slate-600">{approvedCount + submittedCount} done</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-slate-200" />
                  <span className="text-xs text-slate-600">{pendingCount} pending</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
