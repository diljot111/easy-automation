"use client";
import { useState } from "react";
import { useParams } from "next/navigation";
import { ChevronLeft, Save, Zap, ChevronDown, Info } from "lucide-react";
import Link from "next/link";
import { toast, Toaster } from "sonner";
import { saveAutomationAction } from "../../../../../actions/automation-logic";

export default function NewAutomationPage() {
  const { id } = useParams();
  const [selectedTemplate, setSelectedTemplate] = useState("");

  const salonEvents = [
    "New appointment", "Appointment re-schedule", "Appointment cancel",
    "Appointment reminder before 30 mins of appopintment", "New bill",
    "Reward points granted / earned", "membership buy",
    "Feedback after 2 mins of new bill generation", "Service reminder"
  ];

  // Helper to identify parameter needs
  const getParamCount = (name: string) => {
    if (name === "payment_due_reminder") return 4;
    if (name === "payment_confirmation_3") return 2;
    return 1; // Default for welcomeeasy, feedback_survey_1, etc.
  };

  async function handleSubmit(formData: FormData) {
    const result = await saveAutomationAction(id as string, formData);
    if (result?.error) {
      toast.error(result.error);
    } else {
      toast.success("Salon workflow saved successfully");
    }
  }

  return (
    <main className="min-h-screen bg-white text-slate-900 font-sans antialiased w-full">
      <Toaster position="top-right" />
      <div className="w-full px-8 py-10">
        
        <nav className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-6">
          <Link href={`/admin/clients/${id}/automation`} className="hover:text-blue-600 flex items-center gap-1 transition-colors">
            <ChevronLeft size={12} /> Back to List
          </Link>
          <span>/</span>
          <span className="text-slate-900 font-black italic">Logic Builder</span>
        </nav>

        <header className="mb-12">
          <h1 className="text-xl font-bold text-slate-900 uppercase tracking-tight italic">Set Automation Logic</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium flex items-center gap-2">
            <Zap size={14} className="text-blue-600" /> Building active system agents for Client: <span className="font-bold">{id}</span>
          </p>
        </header>

        <form action={handleSubmit}>
          <section className="border border-slate-200 rounded-sm p-12 bg-white w-full relative min-h-[500px]">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-10 text-lg font-medium text-slate-800">
              
              {/* --- ROW 1: EVENT --- */}
              <span className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">When</span>
              <div className="group relative min-w-[400px]">
                <select name="eventType" required className="w-full bg-slate-50 border-b-2 border-slate-200 py-2 px-1 outline-none focus:border-blue-600 transition-all text-slate-900 font-bold italic appearance-none cursor-pointer pr-8">
                  <option value="" disabled selected>Select Salon Event</option>
                  {salonEvents.map((e, i) => <option key={i} value={e}>{e}</option>)}
                </select>
                <ChevronDown className="absolute right-2 top-3 text-slate-300 group-hover:text-blue-600 pointer-events-none" size={16} />
              </div>
              <span className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">happens</span>

              <div className="w-full h-px bg-slate-50"></div>

              {/* --- ROW 2: TEMPLATE + PARAMETER INFO --- */}
              <span className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">Send</span>
              <div className="group relative min-w-[350px]">
                <select 
                  name="templateName" 
                  required 
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                  className="w-full bg-slate-50 border-b-2 border-slate-200 py-2 px-1 outline-none focus:border-blue-600 transition-all text-slate-900 font-bold italic appearance-none cursor-pointer pr-8"
                >
                  <option value="" disabled selected>Select WhatsApp Template</option>
                  <option value="appointment_confirmation_1">appointment_confirmation_1</option>
                  <option value="payment_successful">payment_successful</option>
                  <option value="welcomeeasy">welcomeeasy</option>
                  <option value="payment_due_reminder">payment_due_reminder</option>
                  <option value="feedback_survey_1">feedback_survey_1</option>
                </select>
                <ChevronDown className="absolute right-2 top-3 text-slate-300 group-hover:text-blue-600 pointer-events-none" size={16} />
                
                {/* Visual Feedback for Param mismatch prevention */}
                {selectedTemplate && (
                  <div className="absolute -bottom-6 left-1 flex items-center gap-1.5 text-[9px] font-bold text-blue-500 uppercase tracking-tighter">
                    <Info size={10} /> Requires {getParamCount(selectedTemplate)} Parameters
                  </div>
                )}
              </div>
              
              <span className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">via</span>
              <div className="group relative min-w-[180px]">
                <select className="w-full bg-slate-50 border-b-2 border-slate-200 py-2 px-1 outline-none text-blue-600 font-black appearance-none cursor-not-allowed pr-8">
                  <option>WhatsApp</option>
                </select>
                <ChevronDown className="absolute right-2 top-3 text-blue-300 pointer-events-none" size={16} />
              </div>

              <div className="w-full h-px bg-slate-50"></div>

              {/* --- ROW 3: DELAY --- */}
              <span className="text-slate-400 font-bold uppercase tracking-[0.2em] text-[10px]">After delay of</span>
              <div className="w-24 group">
                <input name="delayValue" type="number" defaultValue="0" className="w-full bg-slate-50 border-b-2 border-slate-200 py-2 text-center outline-none focus:border-blue-600 transition-all text-slate-900 font-bold italic" />
              </div>
              
              <div className="group relative min-w-[140px]">
                <select name="delayUnit" className="w-full bg-slate-50 border-b-2 border-slate-200 py-2 px-1 outline-none focus:border-blue-600 transition-all text-slate-500 font-bold appearance-none cursor-pointer pr-8 text-sm">
                  <option>Minutes</option>
                  <option>Hours</option>
                  <option>Days</option>
                </select>
                <ChevronDown className="absolute right-2 top-3 text-slate-300 group-hover:text-blue-600 pointer-events-none" size={16} />
              </div>
            </div>

            <div className="absolute bottom-12 right-12">
              <button type="submit" className="bg-red-600 hover:bg-red-700 text-white text-[11px] font-black px-12 py-4 rounded shadow-lg shadow-red-100 transition-all uppercase tracking-[0.2em] flex items-center gap-3">
                <Save size={16} /> Save Workflow
              </button>
            </div>
          </section>
        </form>
      </div>
    </main>
  );
}