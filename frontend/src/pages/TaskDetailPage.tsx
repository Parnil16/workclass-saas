import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { AppShell } from "../layouts/AppShell";
import type { TaskAssignment, Team } from "../types/domain";
import * as teamService from "../services/team.service";
import * as taskService from "../services/task.service";
import * as submissionService from "../services/submission.service";
import { getApiErrorMessage } from "../services/http";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/ui/Badge";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { formatDate } from "../utils/format";

export default function TaskDetailPage() {
  const { taskId } = useParams();
  const navigate = useNavigate();
  
  const [taskItem, setTaskItem] = useState<TaskAssignment | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [submitForm, setSubmitForm] = useState({ contentText: "", fileUrl: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadTask() {
      if (!taskId) return;
      setLoading(true);
      try {
        const teams = await teamService.getTeams();
        
        let foundTask: TaskAssignment | null = null;
        let foundTeam: Team | null = null;
        
        for (const t of teams) {
          const tasks = await taskService.getMyTasks(t.id);
          const match = tasks.find((tk) => tk.task.id === taskId);
          if (match) {
            foundTask = match;
            foundTeam = t;
            break;
          }
        }
        
        if (foundTask) {
          setTaskItem(foundTask);
          setTeam(foundTeam);
          
          if (foundTask && (foundTask as any).submission) {
             setSubmitForm({
                contentText: (foundTask as any).submission.contentText || "",
                fileUrl: (foundTask as any).submission.fileUrl || ""
             });
          }
        }
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Failed to load task"));
      } finally {
        setLoading(false);
      }
    }
    
    loadTask();
  }, [taskId]);

  async function onSubmitTask(e: React.FormEvent) {
    e.preventDefault();
    if (!team || !taskItem) return;
    
    if (!submitForm.contentText.trim() && !submitForm.fileUrl.trim()) {
      toast.error("Please provide a note or file URL");
      return;
    }
    
    setSubmitting(true);
    try {
      await submissionService.submitTask(team.id, taskItem.task.id, {
        contentText: submitForm.contentText || undefined,
        fileUrl: submitForm.fileUrl || undefined,
      });
      toast.success("Task submitted successfully!");
      
      // Update local state
      setTaskItem(prev => prev ? { ...prev, status: "SUBMITTED" } : prev);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Failed to submit task"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!taskItem && !loading) {
    return (
      <AppShell breadcrumb="Tasks">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <h2 className="text-xl font-bold text-slate-900">Task not found</h2>
          <p className="text-slate-500 mt-2">This task doesn't exist or you don't have access to it.</p>
          <Button className="mt-6" onClick={() => navigate("/dashboard")}>Go back to Dashboard</Button>
        </div>
      </AppShell>
    );
  }

  const isOverdue = taskItem && new Date(taskItem.task.deadlineAt) < new Date() && taskItem.status === "PENDING";
  
  return (
    <AppShell breadcrumb={taskItem ? `Tasks / ${taskItem.task.title}` : "Tasks"}>
      {loading ? (
        <div className="animate-pulse flex flex-col md:flex-row gap-8">
           <div className="flex-1 h-96 bg-slate-200 rounded-xl" />
           <div className="w-full md:w-[400px] h-96 bg-slate-200 rounded-xl" />
        </div>
      ) : taskItem && (
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Left Column - Task Info */}
          <div className="flex-1 w-full space-y-6">
            <div className="bg-white rounded-[10px] p-8 border border-slate-200 shadow-sm">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 leading-tight">{taskItem.task.title}</h1>
                  <p className="text-sm text-slate-500 mt-2 flex items-center gap-2">
                    <Link to={`/teams/${team?.id}`} className="hover:text-indigo-600 font-medium transition-colors">
                      {team?.name || "Unknown Team"}
                    </Link>
                    <span className="text-slate-300">•</span>
                    Assigned Task
                  </p>
                </div>
                <StatusBadge status={isOverdue ? "OVERDUE" : taskItem.status} />
              </div>
              
              <div className="flex items-center gap-4 py-4 border-y border-slate-100 mb-6">
                <div className="flex items-center gap-2 text-sm">
                   <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                   </svg>
                   <span className="text-slate-500">Deadline:</span>
                   <span className={isOverdue ? "text-red-600 font-medium" : "text-slate-900 font-medium"}>
                     {formatDate(taskItem.task.deadlineAt)}
                   </span>
                </div>
              </div>
              
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3 uppercase tracking-wider">Description</h3>
                <div className="prose prose-sm prose-slate max-w-none">
                  <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{taskItem.task.description}</p>
                </div>
              </div>
            </div>
            
            {/* Timeline */}
            <Card>
              <h3 className="text-sm font-bold text-slate-900 mb-6 uppercase tracking-wider">Status History</h3>
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                
                <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-indigo-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-center justify-between mb-1">
                      <div className="font-bold text-slate-900 text-sm">Assigned</div>
                      <time className="text-xs text-slate-500">Recently</time>
                    </div>
                    <div className="text-xs text-slate-600">Task was assigned to you.</div>
                  </div>
                </div>
                
                {taskItem.status !== "PENDING" && (
                  <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-indigo-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-slate-200 bg-white shadow-sm">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-bold text-slate-900 text-sm">Submitted</div>
                      </div>
                      <div className="text-xs text-slate-600">You submitted your work for review.</div>
                    </div>
                  </div>
                )}
                
                {(taskItem.status === "APPROVED" || taskItem.status === "REJECTED") && (
                  <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-indigo-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded border border-slate-200 bg-white shadow-sm">
                      <div className="flex items-center justify-between mb-1">
                        <div className="font-bold text-slate-900 text-sm">{taskItem.status === "APPROVED" ? "Approved" : "Rejected"}</div>
                      </div>
                      <div className="text-xs text-slate-600">Admin reviewed your submission.</div>
                    </div>
                  </div>
                )}
                
              </div>
            </Card>
          </div>
          
          {/* Right Column - Submission Form */}
          <div className="w-full lg:w-[400px]">
            <Card highlightColor="#4F46E5" className="sticky top-[80px]">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Your Submission</h2>
              
              {taskItem.status === "APPROVED" ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-center">
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <h3 className="font-bold text-emerald-800">Task Approved</h3>
                  <p className="text-sm text-emerald-600 mt-1">Great job! Your work was approved by the admin.</p>
                </div>
              ) : (
                <form onSubmit={onSubmitTask} className="space-y-4">
                  {taskItem.status === "REJECTED" && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                       <h3 className="font-bold text-red-800 text-sm flex items-center gap-2">
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                         Changes Requested
                       </h3>
                       <p className="text-sm text-red-600 mt-1">Please revise your work and submit again.</p>
                    </div>
                  )}
                  
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Notes / Content</label>
                    <Textarea 
                      placeholder="Describe your work..."
                      rows={5}
                      value={submitForm.contentText}
                      onChange={(e) => setSubmitForm({...submitForm, contentText: e.target.value})}
                      disabled={taskItem.status === "SUBMITTED"}
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Attachment URL</label>
                    <Input 
                      placeholder="https://..."
                      value={submitForm.fileUrl}
                      onChange={(e) => setSubmitForm({...submitForm, fileUrl: e.target.value})}
                      disabled={taskItem.status === "SUBMITTED"}
                    />
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full mt-4" 
                    disabled={submitting || taskItem.status === "SUBMITTED"}
                  >
                    {submitting ? "Submitting..." : taskItem.status === "SUBMITTED" ? "Submitted for Review" : "Submit Work"}
                  </Button>
                  
                  {taskItem.status === "SUBMITTED" && (
                    <p className="text-xs text-center text-slate-500 mt-3">
                      You can't edit your submission while it's pending review.
                    </p>
                  )}
                </form>
              )}
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
