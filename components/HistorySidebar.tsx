
import React, { useState } from 'react';
import { HistoryItem, Language } from '../types';
import { APP_ICONS, PROBLEM_TYPE_ICONS } from '../constants';
import { UI_TRANSLATIONS } from '../translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onClear: () => void;
  onDelete: (id: string) => void;
  lang: Language;
}

export const HistorySidebar: React.FC<Props> = ({ 
  isOpen, 
  onClose, 
  history, 
  onSelect, 
  onClear,
  onDelete,
  lang
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const t = UI_TRANSLATIONS[lang];
  const isRTL = lang === Language.ARABIC;

  const filteredHistory = history.filter(item => {
    const query = searchQuery.toLowerCase();
    return (
      item.solution.problem.toLowerCase().includes(query) ||
      item.solution.type.toLowerCase().includes(query)
    );
  });

  return (
    <>
      <div 
        className={`fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[60] transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />
      
      <aside 
        className={`fixed top-0 ${isRTL ? 'left-0' : 'right-0'} h-full w-full max-w-sm bg-white shadow-2xl z-[70] transition-transform duration-300 ease-in-out transform ${
          isOpen ? 'translate-x-0' : (isRTL ? '-translate-x-full' : 'translate-x-full')
        }`}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                {APP_ICONS.History}
                <h2 className="text-lg font-bold text-slate-900">{t.history}</h2>
              </div>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 transition-colors"
              >
                {APP_ICONS.Close}
              </button>
            </div>

            {history.length > 0 && (
              <div className="relative group">
                <div className={`absolute inset-y-0 ${isRTL ? 'right-3' : 'left-3'} flex items-center text-slate-400`}>
                  {APP_ICONS.Search}
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === Language.ENGLISH ? "Search history..." : "Buscar en el historial..."}
                  className={`w-full h-10 ${isRTL ? 'pr-10 pl-10' : 'pl-10 pr-10'} bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-300 font-medium`}
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className={`absolute inset-y-0 ${isRTL ? 'left-2' : 'right-2'} flex items-center text-slate-300 hover:text-slate-500`}
                  >
                    {APP_ICONS.Close}
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {history.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-300 mb-4">
                  {APP_ICONS.History}
                </div>
                <p className="text-slate-400 text-sm font-medium">{t.noHistory}</p>
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <p className="text-slate-400 text-sm font-medium">No results found for "{searchQuery}"</p>
              </div>
            ) : (
              filteredHistory.map((item) => (
                <div 
                  key={item.id}
                  className="group relative bg-slate-50 hover:bg-white border border-transparent hover:border-indigo-100 p-4 rounded-xl transition-all cursor-pointer shadow-sm hover:shadow-md animate-in fade-in slide-in-from-bottom-2 duration-300"
                  onClick={() => onSelect(item)}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 p-2 bg-white rounded-lg text-indigo-600 shadow-sm">
                      {PROBLEM_TYPE_ICONS[item.solution.type]}
                    </div>
                    <div className="flex-1 min-w-0 text-start">
                      <h3 className="font-semibold text-slate-800 text-sm truncate">
                        {item.solution.problem}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold uppercase text-slate-400">
                          {item.solution.language}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(item.id);
                    }}
                    className={`absolute top-2 ${isRTL ? 'left-2' : 'right-2'} p-1.5 text-slate-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity`}
                  >
                    {APP_ICONS.Trash}
                  </button>
                </div>
              ))
            )}
          </div>

          {history.length > 0 && (
            <div className="p-4 border-t border-slate-100">
              <button 
                onClick={onClear}
                className="w-full py-3 flex items-center justify-center gap-2 text-sm font-bold text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
              >
                {APP_ICONS.Trash}
                {t.clearHistory}
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
