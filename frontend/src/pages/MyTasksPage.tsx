import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { AppShell } from "../layouts/AppShell";
import { getApiErrorMessage } from "../services/http";
import * as teamService from "../services/team.service";
import * as taskService from "../services/task.service";
import type { TaskAssignment, Team } from "../types/domain";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/ui/Badge";
import { SkeletonCard } from "../components/ui/Skeleton";
import { EmptyState } from "../components/ui/EmptyState";
import { formatDate } from "../utils/format";

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<(TaskAssignment & { teamName: string })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchAllTasks() {
      setLoading(true);
      try {
        const teams = await teamService.getTeams();
        const allTasks: (TaskAssignment & { teamName: string })[] = [];
        
        await Promise.all(
          teams.map(async (team) => {
            try {
              const teamTasks = await taskService.getMyTasks(team.id);
              allTasks.push(...teamTasks.map(t => ({ ...t, teamName: team.name })));
            } catch (err) {
              console.error(`Failed to load tasks for team ${team.id}`);
            }
          })
        );
        
        // Sort by deadline, soonest first
        allTasks.sort((a, b) => new Date(a.task.deadlineAt).getTime() - new Date(b.task.deadlineAt).getTime());
        setTasks(allTasks);
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Failed to load tasks"));
      } finally {
        setLoading(false);
      }
    }
    
    fetchAllTasks();
  }, []);

  return (
    <AppShell breadcrumb="My Tasks">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">All tasks assigned to you across your teams.</p>
        </div>
      </div>
      
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : tasks.length === 0 ? (
        <Card className="py-12">
          <EmptyState title="No tasks assigned">You don't have any tasks assigned to you yet.</EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tasks.map(item => {
            const isOverdue = new Date(item.task.deadlineAt) < new Date() && item.status === "PENDING";
            const urgencyColor = isOverdue ? "#EF4444" : item.status === "SUBMITTED" ? "#D97706" : item.status === "APPROVED" ? "#10B981" : "#4F46E5";
            
            return (
              <Link key={item.taskMemberId} to={`/tasks/${item.task.id}`} className="block transition-transform hover:-translate-y-1">
                <Card highlightColor={urgencyColor} className="hover:shadow-md transition-shadow h-full flex flex-col">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-[4px]">
                      {item.teamName}
                    </span>
                    <StatusBadge status={isOverdue ? "OVERDUE" : item.status} />
                  </div>
                  
                  <h3 className="text-base font-bold text-slate-900 mb-1">{item.task.title}</h3>
                  <p className="text-sm text-slate-500 line-clamp-2 flex-1 mb-4">{item.task.description}</p>
                  
                  <div className="flex items-center gap-2 text-xs font-medium border-t border-slate-100 pt-3">
                     <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                     <span className={isOverdue ? "text-red-600 font-bold" : "text-slate-600"}>
                       {formatDate(item.task.deadlineAt)}
                     </span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
