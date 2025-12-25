
import React, { useState, useEffect, useRef } from 'react';
import { 
  Language, 
  ProblemType, 
  ProblemSolution,
  HistoryItem,
  User
} from './types';
import { 
  SUPPORTED_LANGUAGES, 
  PROBLEM_TYPES, 
  PROBLEM_TYPE_ICONS, 
  APP_ICONS 
} from './constants';
import { solveProblem } from './services/geminiService';
import { SolutionDisplay } from './components/SolutionDisplay';
import { HistorySidebar } from './components/HistorySidebar';
import { Login } from './components/Login';
import { UI_TRANSLATIONS } from './translations';

const STORAGE_KEY = 'polysolve_history';
const USER_KEY = 'polysolve_user';
const MIN_PROBLEM_LENGTH = 10;

declare global {
  interface Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
  }
}

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  const [problem, setProblem] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [language, setLanguage] = useState<Language>(Language.ENGLISH);
  const [problemType, setProblemType] = useState<ProblemType>(ProblemType.MATH);
  const [isSolving, setIsSolving] = useState(false);
  const [solution, setSolution] = useState<ProblemSolution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const t = UI_TRANSLATIONS[language] || UI_TRANSLATIONS[Language.ENGLISH];
  const isRTL = language === Language.ARABIC;

  const currentContent = problem + (interimTranscript ? (problem ? ' ' : '') + interimTranscript : '');

  useEffect(() => {
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
      } catch (e) {
        console.error('Failed to load user', e);
      }
    }
    setIsAuthLoading(false);

    const savedHistory = localStorage.getItem(STORAGE_KEY);
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Failed to load history', e);
      }
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let final = '';
        let interim = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += transcript;
          } else {
            interim += transcript;
          }
        }
        
        if (final) {
          setProblem(prev => prev + (prev.endsWith(' ') || prev === '' ? '' : ' ') + final);
          setInterimTranscript('');
          setValidationError(null);
        } else {
          setInterimTranscript(interim);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };
    }
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
  }, [problem, interimTranscript]);

  useEffect(() => {
    if (history.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    }
  }, [history]);

  const handleLogin = (newUser: User, initialLang: Language) => {
    setUser(newUser);
    setLanguage(initialLang);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to log out of PolySolve?')) {
      setUser(null);
      localStorage.removeItem(USER_KEY);
      setSolution(null);
      setProblem('');
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setProblem(e.target.value);
    if (validationError) setValidationError(null);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      const langMap: Record<Language, string> = {
        [Language.ENGLISH]: 'en-US',
        [Language.SPANISH]: 'es-ES',
        [Language.FRENCH]: 'fr-FR',
        [Language.GERMAN]: 'de-DE',
        [Language.CHINESE]: 'zh-CN',
        [Language.JAPANESE]: 'ja-JP',
        [Language.HINDI]: 'hi-IN',
        [Language.ARABIC]: 'ar-SA'
      };
      recognitionRef.current.lang = langMap[language] || 'en-US';
      
      try {
        recognitionRef.current.start();
        setIsListening(true);
        setValidationError(null);
      } catch (err) {
        console.error('Speech recognition failed to start', err);
      }
    }
  };

  const handleSolve = async () => {
    const trimmedProblem = currentContent.trim();
    
    if (!trimmedProblem) {
      setValidationError(t.errorEmpty);
      return;
    }
    
    if (trimmedProblem.length < MIN_PROBLEM_LENGTH) {
      setValidationError(t.errorShort);
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    
    setIsSolving(true);
    setError(null);
    setSolution(null);
    setValidationError(null);
    
    try {
      const result = await solveProblem(trimmedProblem, language, problemType);
      setSolution(result);
      
      const newHistoryItem: HistoryItem = {
        id: Math.random().toString(36).substring(2, 9),
        solution: result,
        timestamp: Date.now()
      };
      setHistory(prev => [newHistoryItem, ...prev].slice(0, 50));
      
      // Auto scroll to result
      setTimeout(() => {
        document.getElementById('solution-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);

    } catch (err: any) {
      setError(err.message || 'The neural network encountered an interruption. Please try again.');
    } finally {
      setIsSolving(false);
    }
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    setSolution(item.solution);
    setProblem(item.solution.problem);
    setLanguage(item.solution.language);
    setProblemType(item.solution.type);
    setIsHistoryOpen(false);
    setValidationError(null);
    setTimeout(() => {
      document.getElementById('solution-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  if (isAuthLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin text-indigo-600">{APP_ICONS.Loading}</div>
    </div>
  );

  if (!user) return <Login onLogin={handleLogin} />;

  return (
    <div className={`min-h-screen bg-slate-50 text-slate-900 pb-20 animate-in fade-in duration-1000 ${isRTL ? 'rtl text-right' : 'ltr text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <HistorySidebar 
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onSelect={handleSelectHistoryItem}
        onClear={() => {
          if (confirm('Clear all historical records?')) {
            setHistory([]);
            localStorage.removeItem(STORAGE_KEY);
          }
        }}
        onDelete={(id) => setHistory(prev => prev.filter(h => h.id !== id))}
        lang={language}
      />

      <header className="sticky top-0 z-50 glass-panel border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <span className="font-black text-lg">P</span>
            </div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold tracking-tight">{t.appTitle}</h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{t.tagline}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsHistoryOpen(true)}
              className="group flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 shadow-sm transition-all"
            >
              <div className="group-hover:rotate-12 transition-transform">{APP_ICONS.History}</div>
              <span className="hidden sm:inline">{t.history}</span>
              {history.length > 0 && (
                <span className="flex items-center justify-center w-5 h-5 bg-indigo-600 text-white text-[10px] rounded-full">
                  {history.length}
                </span>
              )}
            </button>
            
            <div className="h-8 w-[1px] bg-slate-200 mx-1 hidden md:block"></div>

            <div className="flex items-center gap-3 pl-2">
              <div className="hidden md:block text-right">
                <p className="text-xs font-black text-slate-900 leading-none">{user.name}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2.5 bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-xl transition-all"
                title={t.logout}
              >
                {APP_ICONS.LogOut}
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-12 space-y-12">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900 rounded-[2.5rem] p-8 md:p-10 text-white shadow-2xl shadow-indigo-200/20 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -mr-32 -mt-32 group-hover:bg-indigo-500/20 transition-colors duration-1000" />
          <div className="space-y-2 relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                {APP_ICONS.Graduation}
              </div>
              <h2 className="text-2xl font-black tracking-tight">{t.welcome}, {user.name.split(' ')[0]}!</h2>
            </div>
            <p className="text-white/60 font-medium">{t.portalActive}</p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-2xl backdrop-blur-md border border-white/10 w-fit relative z-10">
            <div className={`w-2 h-2 rounded-full animate-pulse ${isListening ? 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,1)]' : 'bg-emerald-400'}`} />
            <span className="text-[10px] font-black uppercase tracking-widest text-white/80">
              {isListening ? 'Vocal Capture Engaged' : 'Core Logic Synchronized'}
            </span>
          </div>
        </div>

        <section className="bg-white rounded-[2.5rem] p-8 shadow-xl shadow-slate-200/50 border border-slate-100 transition-all hover:shadow-2xl hover:shadow-indigo-500/5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="space-y-3">
              <label className={`text-sm font-bold text-slate-700 ml-1 flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                {APP_ICONS.Language} {t.responseLanguage}
              </label>
              <select 
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value as Language);
                  setValidationError(null);
                }}
                className="w-full h-14 px-5 rounded-2xl border border-slate-200 bg-slate-50 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 outline-none transition-all cursor-pointer font-bold text-slate-700 hover:bg-slate-100"
              >
                {SUPPORTED_LANGUAGES.map(lang => (
                  <option key={lang} value={lang}>{lang}</option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-sm font-bold text-slate-700 ml-1">{t.problemCategory}</label>
              <div className="flex flex-wrap gap-2">
                {PROBLEM_TYPES.map(type => (
                  <button
                    key={type}
                    onClick={() => {
                      setProblemType(type);
                      setValidationError(null);
                    }}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold transition-all ${
                      problemType === type 
                        ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-200 scale-105' 
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {PROBLEM_TYPE_ICONS[type]}
                    {type}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className={`flex items-center justify-between ml-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <div className="flex items-center gap-3">
                <label className="text-sm font-bold text-slate-700">{t.describeProblem}</label>
                <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition-colors ${currentContent.trim().length >= MIN_PROBLEM_LENGTH ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                  {currentContent.trim().length} / {MIN_PROBLEM_LENGTH} {t.minChars}
                </div>
              </div>
              <button 
                onClick={toggleListening}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                  isListening 
                  ? 'bg-rose-500 text-white shadow-xl shadow-rose-200 ring-4 ring-rose-100 scale-105 animate-pulse' 
                  : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                }`}
              >
                {isListening ? APP_ICONS.MicOff : APP_ICONS.Mic}
                {isListening ? t.stop : t.voiceInput}
              </button>
            </div>
            
            <div className="relative group">
              <textarea
                ref={textareaRef}
                value={currentContent}
                onChange={handleTextChange}
                placeholder={t.problemPlaceholder}
                className={`w-full min-h-[200px] p-8 rounded-3xl border transition-all resize-none text-xl text-slate-700 placeholder:text-slate-300 outline-none leading-relaxed ${
                  validationError 
                  ? 'border-rose-400 ring-4 ring-rose-50 bg-rose-50/20' 
                  : isListening 
                    ? 'border-rose-400 ring-4 ring-rose-50 bg-rose-50/20 shadow-inner' 
                    : 'border-slate-200 bg-slate-50/50 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500'
                }`}
              />
              {validationError && (
                <div className={`mt-3 p-3 bg-rose-50 text-rose-500 rounded-xl text-xs font-bold border border-rose-100 animate-in fade-in slide-in-from-top-2 duration-300`}>
                  {validationError}
                </div>
              )}
            </div>
            
            <button
              onClick={handleSolve}
              disabled={isSolving}
              className={`w-full h-16 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white rounded-3xl font-black text-xl flex items-center justify-center gap-3 transition-all shadow-2xl shadow-indigo-200 active:scale-[0.98] mt-4 ${(!currentContent.trim() && !isSolving) ? 'opacity-50' : ''}`}
            >
              {isSolving ? (
                <>
                  {APP_ICONS.Loading}
                  <span className="animate-pulse">{t.synthesizing}</span>
                </>
              ) : (
                <>
                  <span>{t.solveProblem}</span>
                  {APP_ICONS.Send}
                </>
              )}
            </button>
          </div>
        </section>

        {isSolving && (
          <div className="flex flex-col items-center justify-center space-y-6 py-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="relative">
              <div className="w-24 h-24 rounded-full border-4 border-indigo-100" />
              <div className="absolute inset-0 w-24 h-24 rounded-full border-4 border-t-indigo-600 animate-spin" />
              <div className="absolute inset-4 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600">
                {APP_ICONS.Sparkles}
              </div>
            </div>
            <div className="text-center space-y-2">
              <p className="text-slate-800 font-black text-xl">{t.thinking}</p>
              <p className="text-slate-400 font-medium">{t.evaluating}</p>
            </div>
          </div>
        )}

        <div id="solution-anchor" className="scroll-mt-24">
          {solution && (
            <div className="pt-12 animate-in fade-in slide-in-from-bottom-12 duration-1000">
              <div className={`flex items-center justify-between mb-8 border-b border-slate-200 pb-6 no-print ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="space-y-1">
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">{t.finalSolution}</h2>
                  <p className="text-slate-500 font-medium">{t.reasoningComplete}</p>
                </div>
                <div className={`flex flex-col gap-2 ${isRTL ? 'items-start' : 'items-end'}`}>
                  <span className="px-4 py-1.5 bg-emerald-100 text-emerald-700 text-[10px] font-black rounded-full uppercase tracking-widest flex items-center gap-2">
                    <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                    {t.verifiedLogic}
                  </span>
                  <span className="text-[10px] text-slate-300 font-bold">{solution.language} &bull; {solution.type}</span>
                </div>
              </div>
              <SolutionDisplay solution={solution} user={user} lang={language} />
            </div>
          )}
        </div>

        {error && (
          <div className="p-8 bg-rose-50 border border-rose-200 rounded-[2.5rem] text-rose-600 text-center animate-in zoom-in duration-300 shadow-xl shadow-rose-500/5">
            <div className="w-12 h-12 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
              {APP_ICONS.Close}
            </div>
            <p className="font-bold text-lg mb-2">Neural Disconnect</p>
            <p className="text-sm opacity-80">{error}</p>
          </div>
        )}
      </main>

      <footer className="mt-20 py-16 border-t border-slate-200 bg-white/50 no-print">
        <div className="max-w-5xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-4">
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-sm">P</div>
                <h3 className="font-bold text-slate-900 tracking-tight">{t.appTitle}</h3>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
                The world's most advanced educational interface for high-level student reasoning, powered by specialized Gemini architectures.
              </p>
            </div>
            <div className={`flex flex-wrap gap-8 ${isRTL ? 'justify-start' : 'justify-end'}`}>
              <div className="space-y-3">
                <p className="text-xs font-black uppercase tracking-widest text-slate-900">Academic Framework</p>
                <div className="flex flex-col gap-2 text-sm font-medium text-slate-500">
                  <span className="flex items-center gap-2">
                    {APP_ICONS.Shield} Verified Logic
                  </span>
                  <span className="flex items-center gap-2">
                    {APP_ICONS.Graduation} University Grade
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t border-slate-100 text-center">
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300">
              © 2025 POLYSOLVE NETWORKS. ALL RIGHTS RESERVED.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
