import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AppShell } from "../layouts/AppShell";
import { useAuth } from "../hooks/useAuth";
import type { AdminSubmission, Team } from "../types/domain";
import * as teamService from "../services/team.service";
import * as submissionService from "../services/submission.service";
import { getApiErrorMessage } from "../services/http";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { StatusBadge } from "../components/ui/Badge";
import { Input } from "../components/ui/Input";
import { EmptyState } from "../components/ui/EmptyState";
import { formatDate } from "../utils/format";
import { cn } from "../utils/cn";

export default function AdminSubmissionsPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<Team[]>([]);
  const [submissions, setSubmissions] = useState<(AdminSubmission & { teamName: string, teamId: string })[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [filter, setFilter] = useState<"Pending" | "Reviewed" | "All">("Pending");
  const [feedbackForm, setFeedbackForm] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadSubmissions() {
      setLoading(true);
      try {
        const teamsData = await teamService.getTeams();
        const adminTeams = teamsData.filter(t => t.role === "ADMIN");
        setTeams(adminTeams);
        
        const allSubmissions: (AdminSubmission & { teamName: string, teamId: string })[] = [];
        
        await Promise.all(adminTeams.map(async (team) => {
           try {
             const subs = await submissionService.listSubmissions(team.id);
             allSubmissions.push(...subs.map(s => ({...s, teamName: team.name, teamId: team.id})));
           } catch (e) {
             console.error(`Failed to load submissions for team ${team.id}`);
           }
        }));
        
        // Sort by submission date, newest first
        allSubmissions.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
        setSubmissions(allSubmissions);
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Failed to load submissions"));
      } finally {
        setLoading(false);
      }
    }
    
    loadSubmissions();
  }, []);

  async function handleAction(teamId: string, submissionId: string, action: "approve" | "reject") {
    setProcessingId(submissionId);
    try {
      if (action === "approve") {
        await submissionService.approveSubmission(teamId, submissionId);
        toast.success("Submission approved!");
      } else {
        await submissionService.rejectSubmission(teamId, submissionId);
        toast.success("Changes requested.");
      }
      
      const feedback = feedbackForm[submissionId];
      if (feedback && feedback.trim() !== "") {
        await submissionService.addSubmissionFeedback(teamId, submissionId, feedback);
      }
      
      // Update local state
      setSubmissions(prev => prev.map(s => {
        if (s.id === submissionId) {
          return { ...s, status: action === "approve" ? "APPROVED" : "REJECTED", feedback: feedback || s.feedback };
        }
        return s;
      }));
      
    } catch (error) {
      toast.error(getApiErrorMessage(error, `Failed to ${action} submission`));
    } finally {
      setProcessingId(null);
    }
  }

  const filteredSubmissions = submissions.filter(s => {
    if (filter === "All") return true;
    if (filter === "Pending") return s.status === "SUBMITTED" || s.status === "PENDING";
    return s.status === "APPROVED" || s.status === "REJECTED";
  });

  return (
    <AppShell breadcrumb="Admin / Review Inbox">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Review Inbox</h1>
          <p className="text-slate-500 text-sm mt-1">Review and manage employee submissions across your teams.</p>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-[10px]">
          {(["Pending", "Reviewed", "All"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-4 py-1.5 text-sm font-medium rounded-[8px] transition-colors",
                filter === f ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse h-48" />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <Card className="py-12">
           <EmptyState title="No admin access">You are not an admin of any team.</EmptyState>
        </Card>
      ) : filteredSubmissions.length === 0 ? (
        <Card className="py-12 flex flex-col items-center justify-center text-center">
           <div className="w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-4">
             <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
           </div>
           <h3 className="text-lg font-bold text-slate-900">All caught up!</h3>
           <p className="text-slate-500 mt-1 max-w-sm">There are no {filter.toLowerCase()} submissions to review right now.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {filteredSubmissions.map((sub) => {
            // Check if nested taskMember exists, fallback to standard properties
            const taskTitle = sub.taskMember?.task?.title || "Unknown Task";
            const userEmail = sub.taskMember?.user?.email || "Unknown User";
            const isPending = sub.status === "SUBMITTED" || sub.status === "PENDING";
            
            return (
              <Card key={sub.id} highlightColor={isPending ? "#D97706" : (sub.status === "APPROVED" ? "#10B981" : "#EF4444")}>
                <div className="flex flex-col lg:flex-row gap-6 items-start">
                  <div className="flex-1 w-full space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-[4px]">
                            {sub.teamName}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-xs text-slate-500">{formatDate(sub.submittedAt)}</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">{taskTitle}</h3>
                        <p className="text-sm text-slate-600 mt-0.5">Submitted by <span className="font-medium text-slate-900">{userEmail}</span></p>
                      </div>
                      <StatusBadge status={sub.status} />
                    </div>
                    
                    <div className="bg-slate-50 border border-slate-100 rounded-[8px] p-4 text-sm text-slate-700 whitespace-pre-wrap">
                      {sub.contentText || <span className="text-slate-400 italic">No notes provided.</span>}
                    </div>
                    
                    {sub.fileUrl && (
                      <a href={sub.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-indigo-600 font-medium hover:text-indigo-800 transition-colors">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        View Attachment
                      </a>
                    )}
                  </div>
                  
                  <div className="w-full lg:w-[320px] bg-white border border-slate-200 rounded-[8px] p-4 shadow-sm shrink-0">
                    <h4 className="text-sm font-bold text-slate-900 mb-3">Review Action</h4>
                    
                    {isPending ? (
                      <div className="space-y-4">
                        <div className="space-y-1">
                           <label className="text-xs font-medium text-slate-700">Feedback (optional)</label>
                           <Input 
                             placeholder="Provide feedback..." 
                             value={feedbackForm[sub.id] || ""}
                             onChange={(e) => setFeedbackForm({...feedbackForm, [sub.id]: e.target.value})}
                           />
                        </div>
                        <div className="flex gap-2">
                           <Button 
                             className="flex-1 bg-emerald-600 hover:bg-emerald-700" 
                             disabled={processingId === sub.id}
                             onClick={() => handleAction(sub.teamId, sub.id, "approve")}
                           >
                             {processingId === sub.id ? "..." : "Approve"}
                           </Button>
                           <Button 
                             variant="danger" 
                             className="flex-1"
                             disabled={processingId === sub.id}
                             onClick={() => handleAction(sub.teamId, sub.id, "reject")}
                           >
                             {processingId === sub.id ? "..." : "Request Changes"}
                           </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="mb-3">
                           <p className="text-xs text-slate-500 mb-1">Your Feedback</p>
                           <p className="text-sm text-slate-800">{sub.feedback || <span className="italic text-slate-400">None provided</span>}</p>
                        </div>
                        <div className={cn("text-sm font-medium py-2 px-3 rounded-[6px] text-center", sub.status === "APPROVED" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700")}>
                           This submission was {sub.status.toLowerCase()}.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
