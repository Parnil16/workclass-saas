import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F9] p-4 text-center font-sans">
      <div className="mb-8 relative flex items-center justify-center">
        <div className="text-[120px] font-black text-slate-200 leading-none tracking-tighter">404</div>
        <div className="absolute inset-0 flex items-center justify-center">
           <svg className="w-24 h-24 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
           </svg>
        </div>
      </div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Page Not Found</h1>
      <p className="text-slate-500 mb-8 max-w-sm">
        Oops! We couldn't find the page you were looking for. It might have been moved or doesn't exist.
      </p>
      <Link to="/dashboard">
        <Button variant="primary" className="px-8 py-3 text-base shadow-sm">
          Take me back home
        </Button>
      </Link>
    </div>
  );
}
