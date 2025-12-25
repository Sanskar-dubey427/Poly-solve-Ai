
import React from 'react';
import { ProblemSolution, User, Language } from '../types';
import { APP_ICONS } from '../constants';
import { UI_TRANSLATIONS } from '../translations';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

interface Props {
  solution: ProblemSolution;
  user: User;
  lang: Language;
}

const COLORS = ['#6366f1', '#a855f7', '#ec4899', '#f43f5e', '#f97316', '#eab308'];

export const SolutionDisplay: React.FC<Props> = ({ solution, user, lang }) => {
  const t = UI_TRANSLATIONS[lang];
  const isRTL = lang === Language.ARABIC;

  const handleExport = () => {
    window.print();
  };

  return (
    <div className={`space-y-8 printable-solution animate-in fade-in slide-in-from-bottom-4 duration-1000 ${isRTL ? 'rtl text-right' : 'ltr text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Hidden Academic Header for PDF */}
      <div className="hidden print:block mb-10 border-b-2 border-slate-900 pb-6">
        <div className="flex justify-between items-end">
          <div className={isRTL ? 'text-right' : 'text-left'}>
            <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">{t.academicReport}</h1>
            <p className="text-slate-500 font-bold text-sm">{t.tagline}</p>
          </div>
          <div className={isRTL ? 'text-left' : 'text-right'}>
            <p className="font-black text-slate-900">{user.name}</p>
            <p className="text-[10px] text-slate-300 font-medium mt-1">{new Date().toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className={`flex ${isRTL ? 'justify-start' : 'justify-end'} no-print animate-in fade-in slide-in-from-right-4 duration-500 fill-mode-both`}>
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-black hover:bg-slate-800 transition-all shadow-lg active:scale-95"
        >
          {APP_ICONS.Download}
          {t.exportPdf}
        </button>
      </div>

      <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 print:border-none print:p-0 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-75 fill-mode-both">
        <h2 className={`text-xl font-bold text-slate-900 mb-3 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
          {APP_ICONS.Sparkles}
          {t.summary}
        </h2>
        <p className="text-slate-600 leading-relaxed">
          {solution.summary}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 print:grid-cols-1">
        <section className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            {t.stepByStep}
          </h2>
          <div className="space-y-4">
            {solution.steps.map((step, idx) => (
              <div 
                key={idx} 
                className={`flex gap-4 p-4 bg-white rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow print:shadow-none print:border-slate-200 ${isRTL ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-left-4 duration-500`}
                style={{ animationDelay: `${200 + idx * 100}ms`, animationFillMode: 'both' }}
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  {idx + 1}
                </div>
                <div className={isRTL ? 'text-right' : 'text-left'}>
                  <h3 className="font-semibold text-slate-800">{step.title}</h3>
                  <p className="text-sm text-slate-500 mt-1">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
          {solution.visualizationData && solution.visualizationData.length > 0 && (
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit print:border-slate-200">
              <h2 className="text-xl font-bold text-slate-900 mb-6">{t.visualization}</h2>
              <div className="h-[300px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={solution.visualizationData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" fontSize={12} axisLine={false} tickLine={false} />
                    <YAxis fontSize={12} axisLine={false} tickLine={false} />
                    <Tooltip 
                      cursor={{fill: '#f8fafc'}}
                      contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {solution.visualizationData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-6 p-4 bg-slate-50 rounded-xl border border-slate-100 print:bg-white print:border-slate-200">
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">{t.visualizationInsight}</h4>
                <p className="text-sm text-slate-600 leading-relaxed italic">
                  {solution.visualizationDescription || "This chart illustrates key data points derived from the problem's logic."}
                </p>
              </div>
            </section>
          )}

          <section className="bg-indigo-900 text-indigo-50 p-6 rounded-2xl shadow-lg print:shadow-none print:border-2 print:border-indigo-900 print:text-indigo-900 print:bg-white animate-in zoom-in-95 duration-500 delay-500 fill-mode-both">
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
              {t.conclusion}
            </h2>
            <p className="leading-relaxed opacity-90 italic">
              " {solution.conclusion} "
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
