import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useRoute } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSaveStory, useStory, useDeleteStory } from "@/hooks/use-stories";
import { fileToBase64, StoryCategory } from "@/lib/storage";
import { apiClient } from "@/lib/api-client";
import {
  ArrowLeft, ArrowRight, Save, Image as ImageIcon, Music, Video,
  Sparkles, Link2, Upload, Gamepad2, Trash2, AlertTriangle,
  CheckCircle2, FileText, Settings, BookOpen, Clock, Type, X,
  Bold, Italic, Quote, Minus, AlignLeft, Maximize2, Minimize2,
  FileUp, RotateCcw
} from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

// ── Schema ────────────────────────────────────────────────────────────────────
const formSchema = z.object({
  title: z.string().min(2, "Атауы өте қысқа"),
  category: z.enum(['fairy-tale', 'comic', 'cartoon', 'custom']),
  description: z.string().min(5, "Сипаттама жазыңыз"),
  content: z.string().min(10, "Ертегі мәтінін жазыңыз"),
  coverEmoji: z.string().min(1, "Эмоджи таңдаңыз"),
  videoUrl: z.string().optional(),
});
type FormValues = z.infer<typeof formSchema>;
type VideoMode = 'url' | 'file';
type AudioMode = 'url' | 'file';

// ── Constants ─────────────────────────────────────────────────────────────────
const EMOJI_GROUPS = [
  { label: '👑 Кейіпкерлер', list: ['👑','🐉','🧚‍♀️','🦄','🦁','🦊','🐻','🦉','🦋','🐺','🦅','🐠','🐷','🐓','🐸','🐼','🦒','🦓'] },
  { label: '🏰 Орындар',    list: ['🏰','🏔️','🌲','🌳','🌺','🌈','🌙','⭐','🌟','💫','🏝️','🌊','🏜️','🏕️'] },
  { label: '🎭 Тақырыптар', list: ['🚀','🎭','🎪','🎨','🎬','🎵','🍎','🍄','🎮','💎','🔮','🪄','🎠','🎡','🎢'] },
  { label: '🦸 Батырлар',   list: ['🦸‍♂️','🦸‍♀️','🧙‍♂️','🧙‍♀️','🧝‍♀️','🧜‍♀️','🧞','🧟','👻','🤖','👽','🐲'] },
];

const CATEGORIES = [
  { value: 'fairy-tale', emoji: '🧚', label: 'Ертегі',    desc: 'Сиқырлы оқиға',   color: 'from-violet-400 to-purple-500', ring: 'ring-violet-400', light: 'bg-violet-50 dark:bg-violet-950/30' },
  { value: 'cartoon',   emoji: '🎬', label: 'Мультфильм', desc: 'Анимация, видео',  color: 'from-orange-400 to-rose-400',   ring: 'ring-orange-400', light: 'bg-orange-50 dark:bg-orange-950/30' },
  { value: 'comic',     emoji: '💥', label: 'Комикс',     desc: 'Суретті оқиға',   color: 'from-sky-400 to-blue-500',      ring: 'ring-sky-400',    light: 'bg-sky-50 dark:bg-sky-950/30' },
  { value: 'custom',   emoji: '✨', label: 'Басқа',      desc: 'Өз жанрым',       color: 'from-green-400 to-emerald-500', ring: 'ring-green-400',  light: 'bg-green-50 dark:bg-green-950/30' },
];

const STEPS = [
  { id: 'basic',   icon: BookOpen,  label: 'Негізгі' },
  { id: 'content', icon: FileText,  label: 'Мәтін'   },
  { id: 'media',   icon: Video,     label: 'Медиа'   },
  { id: 'settings',icon: Settings,  label: 'Параметр'},
];

const DRAFT_KEY = 'ertegi_form_draft';

function wordCount(text: string) { return text.trim() ? text.trim().split(/\s+/).length : 0; }
function readingTime(text: string) { return Math.max(1, Math.ceil(wordCount(text) / 130)); }

// ── Reusable field wrapper ────────────────────────────────────────────────────
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <label className="font-extrabold text-foreground text-sm sm:text-base block">{label}</label>
      {children}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="text-destructive font-bold text-sm flex items-center gap-1"
          >
            <AlertTriangle className="w-3.5 h-3.5" /> {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Input class ───────────────────────────────────────────────────────────────
const inputCls = "w-full bg-muted/50 dark:bg-muted/20 border-[3px] border-border rounded-2xl py-3 px-4 font-semibold text-foreground focus:outline-none focus:border-primary focus:bg-card transition-all placeholder:text-muted-foreground/60";

// ══════════════════════════════════════════════════════════════════════════════
export default function StoryForm() {
  const [, setLocation] = useLocation();
  const [, params] = useRoute("/edit/:id");
  const isEdit = !!params?.id;
  const { toast } = useToast();

  const { data: existingStory, isLoading: isLoadingStory } = useStory(params?.id || "");
  const saveStory = useSaveStory();
  const deleteStory = useDeleteStory();

  // ── Step wizard ─────────────────────────────────────────────────────────────
  const [step, setStep] = useState(0);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // ── Media state ─────────────────────────────────────────────────────────────
  const [audioMode, setAudioMode] = useState<AudioMode>('file');
  const [audioBase64, setAudioBase64] = useState<string | undefined>();
  const [audioUrl, setAudioUrl] = useState('');
  const [imagesBase64, setImagesBase64] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [videoMode, setVideoMode] = useState<VideoMode>('url');
  const [videoFileKey, setVideoFileKey] = useState<string | undefined>();
  const [videoFileName, setVideoFileName] = useState<string | undefined>();
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | undefined>();
  const [existingHasVideoFile, setExistingHasVideoFile] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
  const [quizEnabled, setQuizEnabled] = useState(true);
  const [dragOver, setDragOver] = useState(false);

  // ── Draft ───────────────────────────────────────────────────────────────────
  const [hasDraft, setHasDraft] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);

  // ── Emoji group ─────────────────────────────────────────────────────────────
  const [emojiGroup, setEmojiGroup] = useState(0);

  // ── Form ────────────────────────────────────────────────────────────────────
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: '', category: 'fairy-tale', description: '', content: '', coverEmoji: '👑', videoUrl: '' },
  });

  const watchedValues = form.watch();
  const content = watchedValues.content || '';
  const coverEmoji = watchedValues.coverEmoji;
  const category = watchedValues.category;

  // ── Text editor ─────────────────────────────────────────────────────────────
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [importedFileName, setImportedFileName] = useState<string | null>(null);

  // Auto-resize textarea
  const autoResize = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(Math.max(el.scrollHeight, 220), focusMode ? 9999 : 480) + 'px';
  }, [focusMode]);

  useEffect(() => { autoResize(); }, [focusMode, autoResize]);

  // Insert text at cursor position
  const insertAtCursor = useCallback((before: string, after = '', placeholder = '') => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = el.value.slice(start, end) || placeholder;
    const newVal = el.value.slice(0, start) + before + selected + after + el.value.slice(end);
    form.setValue('content', newVal, { shouldDirty: true });
    requestAnimationFrame(() => {
      el.focus();
      const cur = start + before.length + selected.length + after.length;
      el.setSelectionRange(cur, cur);
    });
  }, [form]);

  // .txt / .md file import
  const handleDocImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      form.setValue('content', text, { shouldDirty: true });
      setImportedFileName(file.name);
      toast({ title: '✅ Файл импортталды', description: file.name });
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const TOOLBAR = [
    { icon: Bold,      title: 'Жирный',    action: () => insertAtCursor('**', '**', 'мәтін') },
    { icon: Italic,    title: 'Курсив',    action: () => insertAtCursor('*', '*', 'мәтін') },
    { icon: Quote,     title: 'Дәйексөз', action: () => insertAtCursor('\n> ', '', 'Дәйексөз...') },
    { icon: Minus,     title: 'Сызық',     action: () => insertAtCursor('\n\n---\n\n') },
    { icon: AlignLeft, title: 'Жол өту',  action: () => insertAtCursor('\n\n') },
  ] as const;

  // ── Load existing story ─────────────────────────────────────────────────────
  useEffect(() => {
    if (existingStory && isEdit) {
      form.reset({
        title: existingStory.title, category: existingStory.category,
        description: existingStory.description, content: existingStory.content,
        coverEmoji: existingStory.coverEmoji, videoUrl: existingStory.videoUrl || '',
      });
      if (existingStory.audioFile) {
        const isUrl = existingStory.audioFile.startsWith('http');
        setAudioMode(isUrl ? 'url' : 'file');
        if (isUrl) setAudioUrl(existingStory.audioFile);
        else setAudioBase64(existingStory.audioFile);
      }
      setImagesBase64(existingStory.images || []);
      if (existingStory.videoFile) {
        setVideoFileKey(existingStory.videoFile);
        setVideoMode('file');
        apiClient.getVideoBase64(existingStory.videoFile).then(() => setExistingHasVideoFile(true)).catch(() => {});
      }
      setQuizEnabled(existingStory.quizEnabled !== false);
    }
  }, [existingStory, isEdit, form]);

  // ── Draft: check on mount ───────────────────────────────────────────────────
  useEffect(() => {
    if (isEdit) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) setHasDraft(true);
    } catch {}
  }, [isEdit]);

  // ── Draft: auto-save with debounce ──────────────────────────────────────────
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (isEdit || !draftRestored && !form.formState.isDirty) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(watchedValues)); } catch {}
    }, 1200);
    return () => clearTimeout(saveTimer.current);
  }, [watchedValues, isEdit, draftRestored, form.formState.isDirty]);

  const restoreDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const vals = JSON.parse(raw) as Partial<FormValues>;
      form.reset({ ...form.getValues(), ...vals });
      setHasDraft(false);
      setDraftRestored(true);
      toast({ title: '✅ Жобаңыз қалпына келтірілді!' });
    } catch {}
  };
  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
    setHasDraft(false);
  };

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setIsUploading(true);
    try {
      setAudioBase64(await fileToBase64(file));
      toast({ title: '✓ Аудио жүктелді', description: file.name });
    } catch { toast({ title: 'Қате', description: 'Аудио жүктелмеді', variant: 'destructive' }); }
    setIsUploading(false);
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    if (file.size > 600 * 1024 * 1024) {
      toast({ title: 'Ескерту', description: 'Файл тым үлкен (макс. 600 МБ)', variant: 'destructive' });
      return;
    }
    setIsUploading(true); setVideoUploadProgress(0);
    try {
      const key = `video_${Date.now()}`;
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onprogress = ev => { if (ev.lengthComputable) setVideoUploadProgress(Math.round(ev.loaded / ev.total * 45)); };
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setVideoUploadProgress(50);
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/videos');
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.upload.onprogress = ev => { if (ev.lengthComputable) setVideoUploadProgress(50 + Math.round(ev.loaded / ev.total * 50)); };
        xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject();
        xhr.onerror = reject;
        xhr.send(JSON.stringify({ key, dataBase64 }));
      });
      setVideoFileKey(key); setVideoFileName(file.name);
      setVideoPreviewUrl(URL.createObjectURL(file));
      setVideoUploadProgress(100);
      toast({ title: '✓ Видео жүктелді!', description: `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} МБ)` });
    } catch { toast({ title: 'Қате', description: 'Видео жүктелмеді', variant: 'destructive' }); setVideoUploadProgress(null); }
    setIsUploading(false);
    setTimeout(() => setVideoUploadProgress(null), 1500);
  };

  const addImages = useCallback(async (files: File[]) => {
    if (!files.length) return;
    const remaining = 8 - imagesBase64.length;
    if (remaining <= 0) { toast({ title: 'Ескерту', description: 'Ең көбі 8 сурет' }); return; }
    setIsUploading(true);
    try {
      const results = await Promise.all(files.slice(0, remaining).map(fileToBase64));
      setImagesBase64(prev => [...prev, ...results]);
      toast({ title: '✓ Суреттер қосылды', description: `${results.length} сурет` });
    } catch { toast({ title: 'Қате', description: 'Суреттер жүктелмеді', variant: 'destructive' }); }
    setIsUploading(false);
  }, [imagesBase64.length, toast]);

  const handleImagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    addImages(Array.from(e.target.files || []));
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false);
    addImages(Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/')));
  };

  const onSubmit = (data: FormValues) => {
    saveStory.mutate({
      id: isEdit ? params.id : undefined,
      ...data,
      videoUrl: videoMode === 'url' ? (data.videoUrl || undefined) : undefined,
      videoFile: videoMode === 'file' ? videoFileKey : undefined,
      audioFile: audioMode === 'url' ? (audioUrl.trim() || undefined) : audioBase64,
      images: imagesBase64,
      quizEnabled,
    }, {
      onSuccess: (saved) => {
        try { localStorage.removeItem(DRAFT_KEY); } catch {}
        toast({ title: '🎉 Тамаша!', description: 'Ертегі сәтті сақталды!' });
        setLocation(`/story/${saved.id}`);
      },
    });
  };

  // ── Step validation before advancing ────────────────────────────────────────
  const goNext = async () => {
    let fields: (keyof FormValues)[] = [];
    if (step === 0) fields = ['title', 'coverEmoji', 'category'];
    if (step === 1) fields = ['description', 'content'];
    const ok = await form.trigger(fields);
    if (ok) setStep(s => Math.min(s + 1, STEPS.length - 1));
  };
  const goPrev = () => setStep(s => Math.max(s - 1, 0));

  if (isEdit && isLoadingStory) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="text-5xl">⏳</motion.div>
      </div>
    );
  }

  const catMeta = CATEGORIES.find(c => c.value === category) || CATEGORIES[0];

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen pb-28 sm:pb-10">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-6">

        {/* Back */}
        <Link href={isEdit ? `/story/${params?.id}` : '/library'}
          className="inline-flex items-center gap-2 text-muted-foreground font-bold hover:text-foreground transition-colors mb-6 text-sm sm:text-base">
          <ArrowLeft className="w-4 h-4" />
          {isEdit ? 'Ертегіге оралу' : 'Кітапханаға оралу'}
        </Link>

        {/* Header card */}
        <div className={`bg-gradient-to-r ${catMeta.color} rounded-3xl p-5 sm:p-7 mb-6 shadow-xl relative overflow-hidden`}>
          <div className="absolute inset-0 opacity-10">
            <div className="absolute -top-8 -right-8 w-40 h-40 bg-white rounded-full" />
            <div className="absolute -bottom-6 -left-6 w-28 h-28 bg-white rounded-full" />
          </div>
          <div className="relative flex items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/25 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl shadow-inner flex-shrink-0">
              {coverEmoji}
            </div>
            <div className="text-white">
              <p className="text-white/75 text-xs font-bold uppercase tracking-wide mb-0.5">
                {isEdit ? '✏️ Ертегіні өңдеу' : '✨ Жаңа ертегі жасау'}
              </p>
              <h1 className="text-xl sm:text-2xl font-display font-extrabold leading-tight">
                {watchedValues.title || 'Атауы жоқ...'}
              </h1>
              {content && (
                <div className="flex items-center gap-3 mt-1.5 text-white/70 text-xs font-medium">
                  <span className="flex items-center gap-1"><Type className="w-3 h-3" /> {wordCount(content)} сөз</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> ~{readingTime(content)} мин оқу</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Draft banner */}
        <AnimatePresence>
          {hasDraft && !isEdit && (
            <motion.div
              initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="mb-4 bg-amber-50 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700 rounded-2xl p-4 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-extrabold text-amber-700 dark:text-amber-400 text-sm">📝 Сақталған жоба бар</p>
                <p className="text-xs text-amber-600 dark:text-amber-500">Алдыңғы сессиядан жалғастырасыз ба?</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={restoreDraft} className="px-3 py-2 bg-amber-500 text-white font-bold rounded-xl text-xs hover:bg-amber-600 transition-colors">Жалғастыру</button>
                <button onClick={discardDraft} className="p-2 text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-xl transition-colors"><X className="w-4 h-4" /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Step indicator */}
        <div className="flex items-center gap-1 sm:gap-2 mb-6">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const active = i === step;
            const done = i < step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => { if (done) setStep(i); }}
                disabled={!done && i !== step}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-2xl font-bold text-xs sm:text-sm transition-all border-2 ${
                  active ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20 scale-105' :
                  done  ? 'bg-card text-primary border-primary/40 hover:border-primary cursor-pointer' :
                           'bg-muted text-muted-foreground border-border'
                }`}
              >
                {done
                  ? <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-primary" />
                  : <Icon className="w-4 h-4 flex-shrink-0" />
                }
                <span className="hidden sm:inline">{s.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form card */}
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.2 }}
              className="bg-card rounded-3xl border-4 border-border shadow-lg p-5 sm:p-8 space-y-6"
            >

              {/* ── STEP 0: Негізгі ─────────────────────────────────────────── */}
              {step === 0 && (
                <>
                  <Field label="📝 Атауы" error={form.formState.errors.title?.message}>
                    <input
                      {...form.register('title')}
                      className={`${inputCls} text-lg sm:text-xl font-bold`}
                      placeholder="Сиқырлы орман..."
                    />
                  </Field>

                  {/* Category cards */}
                  <Field label="📂 Санат" error={form.formState.errors.category?.message}>
                    <div className="grid grid-cols-2 gap-3">
                      {CATEGORIES.map(cat => {
                        const active = category === cat.value;
                        return (
                          <button
                            key={cat.value}
                            type="button"
                            onClick={() => form.setValue('category', cat.value as StoryCategory)}
                            className={`relative rounded-2xl p-4 border-[3px] transition-all text-left group ${
                              active
                                ? `${cat.light} border-primary ring-2 ${cat.ring} ring-offset-1`
                                : 'bg-muted/40 border-border hover:border-primary/40'
                            }`}
                          >
                            {active && (
                              <CheckCircle2 className="absolute top-2.5 right-2.5 w-4 h-4 text-primary" />
                            )}
                            <span className="text-2xl block mb-1">{cat.emoji}</span>
                            <span className="font-extrabold text-foreground text-sm block">{cat.label}</span>
                            <span className="text-muted-foreground text-xs font-medium">{cat.desc}</span>
                          </button>
                        );
                      })}
                    </div>
                  </Field>

                  {/* Emoji picker */}
                  <Field label="🎨 Мұқаба суреті" error={form.formState.errors.coverEmoji?.message}>
                    {/* Group tabs */}
                    <div className="flex gap-1.5 mb-3 overflow-x-auto pb-1">
                      {EMOJI_GROUPS.map((g, i) => (
                        <button
                          key={i} type="button"
                          onClick={() => setEmojiGroup(i)}
                          className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border-2 transition-all ${
                            emojiGroup === i ? 'bg-primary text-white border-primary' : 'bg-muted border-border text-muted-foreground hover:border-primary/40'
                          }`}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                    {/* Selected preview */}
                    <div className="flex items-center gap-3 mb-3 p-3 bg-muted/40 rounded-2xl border-2 border-border">
                      <span className="text-4xl">{coverEmoji}</span>
                      <span className="text-sm text-muted-foreground font-medium">Таңдалды</span>
                    </div>
                    {/* Grid */}
                    <div className="grid grid-cols-8 sm:grid-cols-10 gap-1.5">
                      {EMOJI_GROUPS[emojiGroup].list.map(e => (
                        <button
                          key={e} type="button"
                          onClick={() => form.setValue('coverEmoji', e)}
                          className={`w-9 h-9 sm:w-10 sm:h-10 text-xl sm:text-2xl rounded-xl flex items-center justify-center transition-all ${
                            coverEmoji === e
                              ? 'bg-primary/20 ring-2 ring-primary scale-110 shadow-sm'
                              : 'bg-muted hover:bg-primary/10 hover:scale-110'
                          }`}
                        >
                          {e}
                        </button>
                      ))}
                    </div>
                  </Field>
                </>
              )}

              {/* ── STEP 1: Мәтін ───────────────────────────────────────────── */}
              {step === 1 && (
                <>
                  <Field label="📄 Қысқаша сипаттама" error={form.formState.errors.description?.message}>
                    <input
                      {...form.register('description')}
                      className={inputCls}
                      placeholder="Бұл ертегі не туралы? Бір-екі сөйлем..."
                    />
                  </Field>

                  {/* Rich text editor */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-extrabold text-foreground text-sm sm:text-base">📖 Ертегі мәтіні</label>
                      {/* Focus mode toggle */}
                      <button
                        type="button"
                        onClick={() => setFocusMode(f => !f)}
                        className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-primary transition-colors px-2.5 py-1.5 rounded-lg hover:bg-primary/5"
                      >
                        {focusMode ? <><Minimize2 className="w-3.5 h-3.5" /> Қысқарту</> : <><Maximize2 className="w-3.5 h-3.5" /> Кеңейту</>}
                      </button>
                    </div>

                    <AnimatePresence>
                      {focusMode && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
                          onClick={() => setFocusMode(false)}
                        />
                      )}
                    </AnimatePresence>

                    <div className={`${focusMode ? 'fixed inset-4 sm:inset-10 z-50 bg-card rounded-3xl border-4 border-primary shadow-2xl flex flex-col overflow-hidden' : 'rounded-2xl border-[3px] border-border bg-muted/30 overflow-hidden'} transition-all`}>

                      {/* Toolbar */}
                      <div className="flex items-center gap-1 px-3 py-2 border-b-2 border-border bg-card flex-wrap">
                        {/* Formatting buttons */}
                        <div className="flex items-center gap-1">
                          {TOOLBAR.map(({ icon: Icon, title, action }) => (
                            <button
                              key={title}
                              type="button"
                              title={title}
                              onClick={action}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all"
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          ))}
                        </div>

                        <div className="w-px h-5 bg-border mx-1" />

                        {/* Quick insert phrases */}
                        <div className="flex items-center gap-1 flex-wrap">
                          {['Ерте, ерте...', 'Бір ертеде...', 'Соңы'].map(phrase => (
                            <button
                              key={phrase}
                              type="button"
                              onClick={() => insertAtCursor(phrase)}
                              className="px-2 py-1 text-[11px] font-bold bg-muted rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all whitespace-nowrap"
                            >
                              {phrase}
                            </button>
                          ))}
                        </div>

                        <div className="ml-auto flex items-center gap-1">
                          {/* Reset */}
                          {content && (
                            <button
                              type="button"
                              title="Тазалау"
                              onClick={() => { form.setValue('content', '', { shouldDirty: true }); setImportedFileName(null); }}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {/* File import */}
                          <label className="cursor-pointer w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:bg-primary/10 hover:text-primary transition-all" title="Файлдан импорт (.txt, .md)">
                            <FileUp className="w-3.5 h-3.5" />
                            <input type="file" accept=".txt,.md,.text" className="hidden" onChange={handleDocImport} />
                          </label>
                        </div>
                      </div>

                      {/* Imported file badge */}
                      <AnimatePresence>
                        {importedFileName && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                            className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-950/30 border-b border-green-200 dark:border-green-800 text-xs font-bold text-green-700 dark:text-green-400"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                            <span className="truncate">{importedFileName} импортталды</span>
                            <button type="button" onClick={() => setImportedFileName(null)} className="ml-auto flex-shrink-0 hover:text-green-900"><X className="w-3 h-3" /></button>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Textarea */}
                      <textarea
                        {...form.register('content')}
                        ref={(el) => {
                          textareaRef.current = el;
                          const { ref } = form.register('content');
                          if (typeof ref === 'function') ref(el);
                        }}
                        onInput={autoResize}
                        className={`w-full bg-transparent px-4 py-4 font-medium text-base sm:text-lg text-foreground leading-[1.85] resize-none outline-none placeholder:text-muted-foreground/50 ${focusMode ? 'flex-1 overflow-y-auto' : ''}`}
                        style={{ minHeight: focusMode ? '100%' : '220px' }}
                        placeholder={"Ерте, ерте, ертеде...\n\nЖаңа параграф үшін Enter басыңыз.\nТақырып аралықтарын екі рет Enter арқылы бөліңіз."}
                        spellCheck
                      />

                      {/* Footer with counters */}
                      <div className="flex items-center justify-between px-4 py-2 border-t-2 border-border bg-card/80 text-xs">
                        <div className="flex items-center gap-3 text-muted-foreground font-medium">
                          <span className="flex items-center gap-1"><Type className="w-3 h-3" /> {wordCount(content)} сөз</span>
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> ~{readingTime(content)} мин оқу</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {focusMode && (
                            <button
                              type="button"
                              onClick={() => setFocusMode(false)}
                              className="text-xs font-bold text-muted-foreground hover:text-foreground px-2 py-1 rounded-lg hover:bg-muted transition-all"
                            >
                              Жабу ✕
                            </button>
                          )}
                          <span className={`font-bold ${content.length > 800 ? 'text-primary' : 'text-muted-foreground'}`}>
                            {content.length} симв.
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Error */}
                    <AnimatePresence>
                      {form.formState.errors.content && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                          className="text-destructive font-bold text-sm flex items-center gap-1"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" /> {form.formState.errors.content.message}
                        </motion.p>
                      )}
                    </AnimatePresence>

                    {/* Import hint */}
                    {!content && (
                      <p className="text-xs text-muted-foreground font-medium text-center pt-1">
                        💡 Жоғарыдағы <FileUp className="w-3 h-3 inline" /> батырмасы арқылы .txt файлдан импорт жасауға болады
                      </p>
                    )}
                  </div>
                </>
              )}

              {/* ── STEP 2: Медиа ───────────────────────────────────────────── */}
              {step === 2 && (
                <div className="space-y-8">

                  {/* Video */}
                  <div className="space-y-3">
                    <p className="font-extrabold text-foreground flex items-center gap-2">
                      <Video className="w-5 h-5 text-secondary" /> Видео
                    </p>
                    <div className="flex gap-2">
                      {(['url', 'file'] as VideoMode[]).map(m => (
                        <button key={m} type="button" onClick={() => setVideoMode(m)}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border-2 transition-all ${
                            videoMode === m ? 'bg-secondary text-white border-secondary shadow-sm' : 'bg-card border-border text-muted-foreground hover:border-secondary/50'
                          }`}
                        >
                          {m === 'url' ? <><Link2 className="w-4 h-4" /> YouTube URL</> : <><Upload className="w-4 h-4" /> Файл жүктеу</>}
                        </button>
                      ))}
                    </div>
                    <AnimatePresence mode="wait">
                      {videoMode === 'url' ? (
                        <motion.div key="url" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                          <input {...form.register('videoUrl')} className={inputCls} placeholder="https://youtube.com/watch?v=..." />
                        </motion.div>
                      ) : (
                        <motion.div key="file" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                          <label className={`cursor-pointer flex items-center justify-center gap-3 border-[3px] border-dashed rounded-2xl py-5 px-4 font-bold text-sm transition-all ${
                            isUploading ? 'border-secondary/50 bg-secondary/5 text-secondary' : 'border-border bg-muted/30 hover:border-secondary hover:bg-secondary/5 text-muted-foreground'
                          }`}>
                            <Upload className="w-5 h-5" />
                            {isUploading ? '⏳ Жүктелуде...' : 'Видео файл таңдаңыз (MP4, WebM · макс 600 МБ)'}
                            <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} disabled={isUploading} />
                          </label>

                          <AnimatePresence>
                            {videoUploadProgress !== null && (
                              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-1.5">
                                <div className="flex justify-between text-xs font-bold text-secondary">
                                  <span>{videoUploadProgress < 50 ? '📂 Файл оқылуда...' : videoUploadProgress < 100 ? '☁️ Жіберілуде...' : '✅ Дайын!'}</span>
                                  <span>{videoUploadProgress}%</span>
                                </div>
                                <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                                  <motion.div className="h-full rounded-full bg-gradient-to-r from-secondary to-primary"
                                    initial={{ width: 0 }} animate={{ width: `${videoUploadProgress}%` }} />
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          {videoPreviewUrl && (
                            <div className="rounded-2xl overflow-hidden border-4 border-secondary/30 shadow-md">
                              <video src={videoPreviewUrl} controls className="w-full max-h-56 bg-black" />
                              <div className="bg-secondary/5 px-4 py-2 text-sm font-bold text-secondary flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4" /> {videoFileName}
                              </div>
                            </div>
                          )}
                          {!videoPreviewUrl && existingHasVideoFile && (
                            <div className="bg-secondary/5 px-4 py-3 rounded-xl border-2 border-secondary/20 text-sm font-bold text-secondary flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4" /> Видео бұрын жүктелген
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Audio */}
                  <div className="space-y-3">
                    <p className="font-extrabold text-foreground flex items-center gap-2">
                      <Music className="w-5 h-5 text-primary" /> 🎙 Дубляж / Аудио
                    </p>
                    <p className="text-xs text-muted-foreground font-medium -mt-1">Ертегінің дауыстық оқылуы</p>
                    <div className="flex gap-2">
                      {(['url', 'file'] as AudioMode[]).map(m => (
                        <button key={m} type="button" onClick={() => setAudioMode(m)}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-sm border-2 transition-all ${
                            audioMode === m ? 'bg-primary text-white border-primary shadow-sm' : 'bg-card border-border text-muted-foreground hover:border-primary/50'
                          }`}
                        >
                          {m === 'url' ? <><Link2 className="w-4 h-4" /> URL</> : <><Upload className="w-4 h-4" /> Файл</>}
                        </button>
                      ))}
                    </div>
                    <AnimatePresence mode="wait">
                      {audioMode === 'url' ? (
                        <motion.div key="aurl" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                          <input type="url" value={audioUrl} onChange={e => setAudioUrl(e.target.value)} className={inputCls} placeholder="https://example.com/audio.mp3" />
                          {audioUrl.trim() && <audio src={audioUrl.trim()} controls className="w-full h-10" />}
                        </motion.div>
                      ) : (
                        <motion.div key="afile" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                          <label className={`cursor-pointer flex items-center justify-center gap-3 border-[3px] border-dashed rounded-2xl py-4 px-4 font-bold text-sm transition-all ${
                            isUploading ? 'border-primary/50 bg-primary/5 text-primary' : 'border-border bg-muted/30 hover:border-primary hover:bg-primary/5 text-muted-foreground'
                          }`}>
                            <Music className="w-5 h-5" />
                            {isUploading ? 'Жүктелуде...' : 'Аудио файл таңдаңыз (MP3, WAV...)'}
                            <input type="file" accept="audio/*" className="hidden" onChange={handleAudioUpload} disabled={isUploading} />
                          </label>
                          {audioBase64 && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-green-600 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Аудио жүктелді</span>
                                <button type="button" onClick={() => setAudioBase64(undefined)} className="text-xs text-destructive font-bold hover:underline">Өшіру</button>
                              </div>
                              <audio src={audioBase64} controls className="w-full h-10" />
                            </motion.div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Images — drag and drop */}
                  <div className="space-y-3">
                    <p className="font-extrabold text-foreground flex items-center gap-2">
                      <ImageIcon className="w-5 h-5 text-amber-500" /> Слайд-шоу суреттері
                      <span className="ml-auto text-xs text-muted-foreground font-medium">{imagesBase64.length}/8</span>
                    </p>

                    <label
                      onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                      className={`cursor-pointer flex flex-col items-center justify-center gap-2 border-[3px] border-dashed rounded-2xl py-6 px-4 transition-all text-center ${
                        dragOver ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/30 scale-[1.01]' :
                        imagesBase64.length >= 8 ? 'border-border bg-muted/20 opacity-50 cursor-not-allowed' :
                        'border-border bg-muted/30 hover:border-amber-400 hover:bg-amber-50/50 dark:hover:bg-amber-950/20'
                      }`}
                    >
                      <ImageIcon className={`w-7 h-7 ${dragOver ? 'text-amber-500' : 'text-muted-foreground'}`} />
                      <span className="font-bold text-sm text-muted-foreground">
                        {dragOver ? '⬇️ Осында тастаңыз!' : imagesBase64.length >= 8 ? '8 сурет толды' : 'Суреттерді апарып тастаңыз немесе таңдаңыз'}
                      </span>
                      <span className="text-xs text-muted-foreground/70">PNG, JPG, WebP · ең көбі 8</span>
                      <input type="file" accept="image/*" multiple className="hidden" onChange={handleImagesUpload} disabled={isUploading || imagesBase64.length >= 8} />
                    </label>

                    {imagesBase64.length > 0 && (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                        {imagesBase64.map((img, i) => (
                          <motion.div key={i} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                            className="relative aspect-square rounded-xl overflow-hidden border-[3px] border-border group shadow-sm"
                          >
                            <img src={img} alt="" className="w-full h-full object-cover" />
                            <button type="button" onClick={() => setImagesBase64(prev => prev.filter((_, j) => j !== i))}
                              className="absolute inset-0 bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity font-bold text-lg">
                              <X className="w-5 h-5" />
                            </button>
                            <span className="absolute bottom-0.5 right-1 text-[10px] text-white font-bold drop-shadow">{i + 1}</span>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 3: Параметрлер ─────────────────────────────────────── */}
              {step === 3 && (
                <div className="space-y-6">
                  {/* Preview summary */}
                  <div className="bg-muted/40 rounded-2xl border-2 border-border p-4 space-y-2.5">
                    <p className="font-extrabold text-foreground text-sm mb-3 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500" /> Ертегіңіз дайын!
                    </p>
                    {[
                      { label: 'Атауы', value: watchedValues.title || '—' },
                      { label: 'Санат', value: catMeta.emoji + ' ' + catMeta.label },
                      { label: 'Мәтін', value: `${wordCount(content)} сөз · ~${readingTime(content)} мин` },
                      { label: 'Суреттер', value: imagesBase64.length ? `${imagesBase64.length} сурет` : '—' },
                      { label: 'Аудио', value: (audioBase64 || audioUrl) ? '✅ Бар' : '—' },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex justify-between items-center text-sm gap-4">
                        <span className="text-muted-foreground font-medium">{label}</span>
                        <span className="font-bold text-foreground text-right">{value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Quiz toggle */}
                  <div className={`rounded-2xl p-5 border-[3px] transition-all ${quizEnabled ? 'bg-primary/5 border-primary/40' : 'bg-muted/40 border-border'}`}>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl transition-colors ${quizEnabled ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
                          <Gamepad2 className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-extrabold text-foreground">🎮 Ойын (Викторина)</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {quizEnabled ? 'Оқырмандар тест тапсыра алады' : 'Ойын өшірулі'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuizEnabled(v => !v)}
                        className={`relative w-14 h-7 rounded-full transition-colors duration-300 flex-shrink-0 ${quizEnabled ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                      >
                        <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-300 ${quizEnabled ? 'translate-x-7' : 'translate-x-0'}`} />
                      </button>
                    </div>
                  </div>

                  {/* Delete (edit mode) */}
                  {isEdit && (
                    <div className="bg-destructive/5 rounded-2xl border-[3px] border-destructive/20 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="font-extrabold text-destructive">🗑 Ертегіні өшіру</p>
                          <p className="text-xs text-muted-foreground">Бұл әрекет кері қайтарылмайды</p>
                        </div>
                        <button type="button" onClick={() => setShowDeleteConfirm(true)}
                          className="flex items-center gap-1.5 px-4 py-2.5 bg-destructive text-white font-bold rounded-xl text-sm shadow-[0_4px_0_hsl(0,70%,35%)] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none transition-all flex-shrink-0">
                          <Trash2 className="w-4 h-4" /> Өшіру
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* ── Navigation buttons ─────────────────────────────────────────────── */}
          {/* Desktop */}
          <div className="hidden sm:flex items-center justify-between mt-6 gap-3">
            <button type="button" onClick={goPrev} disabled={step === 0}
              className="flex items-center gap-2 px-5 py-3 bg-muted rounded-2xl font-bold text-foreground hover:bg-primary/10 hover:text-primary transition-all disabled:opacity-30 disabled:cursor-not-allowed">
              <ArrowLeft className="w-4 h-4" /> Артқа
            </button>

            {step < STEPS.length - 1 ? (
              <button type="button" onClick={goNext}
                className="flex items-center gap-2 px-7 py-3 bg-primary text-white font-bold rounded-2xl shadow-[0_5px_0_hsl(var(--primary-border))] hover:-translate-y-0.5 hover:shadow-[0_8px_0_hsl(var(--primary-border))] active:translate-y-0.5 active:shadow-none transition-all">
                Келесі <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="submit" disabled={saveStory.isPending || isUploading}
                className="flex items-center gap-2 px-8 py-3 bg-green-500 text-white font-extrabold rounded-2xl shadow-[0_5px_0_hsl(142,70%,30%)] hover:-translate-y-0.5 hover:shadow-[0_8px_0_hsl(142,70%,30%)] active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50">
                <Save className="w-5 h-5" />
                {saveStory.isPending ? '⏳ Сақталуда...' : '💾 Сақтау'}
              </button>
            )}
          </div>

          {/* Mobile — sticky bottom bar */}
          <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 dark:bg-card/95 backdrop-blur-xl border-t-4 border-border px-4 py-3 flex gap-3"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)' }}>
            <button type="button" onClick={goPrev} disabled={step === 0}
              className="p-3 bg-muted rounded-2xl font-bold text-foreground hover:bg-primary/10 transition-all disabled:opacity-30">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 flex items-center justify-center gap-1.5">
              {STEPS.map((_, i) => (
                <div key={i} className={`h-2 rounded-full transition-all ${i === step ? 'bg-primary w-6' : i < step ? 'bg-primary/50 w-2' : 'bg-border w-2'}`} />
              ))}
            </div>
            {step < STEPS.length - 1 ? (
              <button type="button" onClick={goNext}
                className="flex items-center gap-2 px-5 py-3 bg-primary text-white font-extrabold rounded-2xl shadow-[0_4px_0_hsl(var(--primary-border))] active:translate-y-0.5 active:shadow-none transition-all text-sm">
                Келесі <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="submit" disabled={saveStory.isPending || isUploading}
                className="flex items-center gap-2 px-5 py-3 bg-green-500 text-white font-extrabold rounded-2xl shadow-[0_4px_0_hsl(142,70%,30%)] active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-50 text-sm">
                <Save className="w-4 h-4" />
                {saveStory.isPending ? '⏳...' : '💾 Сақтау'}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Delete Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="bg-card rounded-3xl border-4 border-border shadow-2xl max-w-sm w-full p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex flex-col items-center text-center gap-3 mb-6">
                <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/50 flex items-center justify-center">
                  <AlertTriangle className="w-8 h-8 text-destructive" />
                </div>
                <h2 className="text-xl font-display font-extrabold">Өшіруге сенімдісіз бе?</h2>
                <p className="text-muted-foreground text-sm">
                  <span className="font-bold text-foreground">«{existingStory?.title}»</span> ертегісі біржола жойылады.
                </p>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-3 rounded-2xl border-[3px] border-border font-bold hover:border-primary/50 transition-all">
                  Болдырмау
                </button>
                <button
                  onClick={() => params?.id && deleteStory.mutate(params.id, {
                    onSuccess: () => { toast({ title: '🗑 Өшірілді' }); setLocation('/library'); }
                  })}
                  disabled={deleteStory.isPending}
                  className="flex-1 py-3 rounded-2xl bg-destructive text-white font-bold shadow-[0_4px_0_hsl(0,70%,35%)] hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none transition-all disabled:opacity-60">
                  {deleteStory.isPending ? 'Өшірілуде...' : 'Иә, өшіру'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
