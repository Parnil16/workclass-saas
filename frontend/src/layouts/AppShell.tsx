import { PropsWithChildren, ReactNode, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "../utils/cn";
import type { Team } from "../types/domain";
import { useAuth } from "../hooks/useAuth";
import * as teamService from "../services/team.service";
import * as paymentService from "../services/payment.service";
import { toast } from "react-hot-toast";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";

type NavItem = {
  key: string;
  label: string;
  href: string;
};

export function AppShell({
  breadcrumb,
  children,
}: PropsWithChildren<{
  breadcrumb?: ReactNode;
}>) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [teams, setTeams] = useState<Team[]>([]);

  const [isCreateTeamOpen, setIsCreateTeamOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: "", description: "" });
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  useEffect(() => {
    async function loadTeams() {
      try {
        const data = await teamService.getTeams();
        setTeams(data);
      } catch (err) {
        // ignore error here
      }
    }
    if (user) {
      loadTeams();
    }
  }, [user]);

  const navItems: NavItem[] = [
    { key: "dashboard", label: "Dashboard", href: "/dashboard" },
    { key: "tasks", label: "My Tasks", href: "/tasks" },
    { key: "submissions", label: "Submissions", href: "/submissions" },
  ];

  const getInitials = (name: string) => name.substring(0, 2).toUpperCase();

  const userEmail = user?.email || "employee@company.com";
  const userName = userEmail.split('@')[0];

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!teamForm.name.trim()) return;

    try {
      setIsProcessingPayment(true);
      
      // 1. Create order
      const orderData = await paymentService.createOrder(teamForm.name, teamForm.description);
      
      // 2. Open Razorpay Checkout
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_SjJ7VY0hU02YdL", // Fallback for test mode
        amount: orderData.amount,
        currency: orderData.currency,
        name: "WorkClass",
        description: `Create Team: ${teamForm.name}`,
        order_id: orderData.order_id,
        handler: async function (response: any) {
          try {
            toast.loading("Verifying payment...", { id: "payment-verify" });
            const result = await paymentService.verifyPayment(
              response.razorpay_order_id,
              response.razorpay_payment_id,
              response.razorpay_signature
            );
            
            toast.success("Team Created Successfully!", { id: "payment-verify" });
            setTeams(prev => [...prev, result.team]);
            setIsCreateTeamOpen(false);
            setTeamForm({ name: "", description: "" });
            navigate(`/teams/${result.team.id}`);
          } catch (error: any) {
            toast.error(error.response?.data?.message || "Payment verification failed", { id: "payment-verify" });
          } finally {
            setIsProcessingPayment(false);
          }
        },
        prefill: {
          email: userEmail,
        },
        theme: {
          color: "#4F46E5",
        },
        modal: {
          ondismiss: function () {
            setIsProcessingPayment(false);
            toast.error("Payment cancelled");
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        setIsProcessingPayment(false);
        toast.error(`Payment failed: ${response.error.description}`);
      });
      rzp.open();
      
    } catch (error: any) {
      setIsProcessingPayment(false);
      toast.error(error.response?.data?.message || "Failed to initiate payment");
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex font-sans text-slate-900">
      {/* Sidebar */}
      <aside className="w-[200px] bg-[#0F172A] text-white flex-shrink-0 flex flex-col fixed inset-y-0 left-0 z-20 transition-transform md:translate-x-0 -translate-x-full">
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <div className="w-8 h-8 bg-indigo-500 rounded-[8px] flex items-center justify-center shadow-inner">
            <span className="font-bold text-white text-sm">WC</span>
          </div>
          <span className="font-bold text-lg tracking-tight">WorkClass</span>
        </div>
        
        <div className="flex-1 py-6 flex flex-col gap-8 overflow-y-auto">
          <nav className="px-3 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.href) || (item.href === "/dashboard" && location.pathname === "/");
              return (
                <Link
                  key={item.key}
                  to={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-[8px] text-sm transition-colors",
                    isActive ? "bg-indigo-600 text-white font-medium" : "text-slate-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="px-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                MY TEAMS
              </h3>
              <button 
                onClick={() => setIsCreateTeamOpen(true)}
                className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                + Create
              </button>
            </div>
            <div className="space-y-3">
              {teams.map((team) => {
                const isActive = location.pathname === `/teams/${team.id}`;
                return (
                  <Link key={team.id} to={`/teams/${team.id}`} className="flex items-center gap-3 group">
                    <div className={cn("w-8 h-8 rounded-full text-[10px] font-bold flex items-center justify-center transition-colors shadow-sm",
                      isActive ? "bg-indigo-500 text-white" : "bg-slate-800 text-slate-300 group-hover:bg-indigo-500 group-hover:text-white"
                    )}>
                      {getInitials(team.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn("text-sm font-medium transition-colors truncate", isActive ? "text-white" : "text-slate-300 group-hover:text-white")}>{team.name}</p>
                      <p className="text-[10px] text-slate-500 capitalize truncate">{team.role.toLowerCase()}</p>
                    </div>
                  </Link>
                );
              })}
              {teams.length === 0 && <p className="text-xs text-slate-500 italic">No teams yet</p>}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-white/10 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white shadow-sm cursor-pointer hover:bg-slate-600 transition-colors" onClick={() => {
              logout();
              navigate("/login");
            }}>
            {getInitials(userName)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate capitalize">{userName}</p>
            <p className="text-[10px] text-slate-400 truncate">{userEmail}</p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:ml-[200px] flex flex-col min-w-0 min-h-screen">
        <header className="h-[56px] bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div className="text-sm font-medium text-slate-600 flex items-center gap-2">
            {breadcrumb || "Dashboard"}
          </div>
          <div className="flex items-center gap-4">
            <button className="text-slate-400 hover:text-slate-600 relative transition-colors">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              <span className="absolute 0 right-0 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            </button>
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shadow-sm">
              {getInitials(userName)}
            </div>
          </div>
        </header>
        
        <main className="p-6 flex-1 max-w-6xl mx-auto w-full">
          {children}
        </main>
      </div>

      {/* Create Team Modal with Payment */}
      {isCreateTeamOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md">
            <h2 className="text-lg font-bold text-slate-900 mb-2">Create a New Team</h2>
            <p className="text-sm text-slate-500 mb-6">Create a dedicated workspace for ₹100.</p>
            
            <form onSubmit={handleCreateTeam}>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Team Name</label>
                  <Input
                    required
                    placeholder="e.g. Engineering"
                    value={teamForm.name}
                    onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                    disabled={isProcessingPayment}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Description (Optional)</label>
                  <Textarea
                    placeholder="What is this team for?"
                    rows={3}
                    value={teamForm.description}
                    onChange={(e) => setTeamForm({ ...teamForm, description: e.target.value })}
                    disabled={isProcessingPayment}
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setIsCreateTeamOpen(false)}
                  disabled={isProcessingPayment}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isProcessingPayment || !teamForm.name.trim()}>
                  {isProcessingPayment ? "Processing..." : "Pay ₹100 & Create"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
