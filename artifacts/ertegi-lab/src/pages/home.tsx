import { Link } from "wouter";
import { Sparkles, ArrowRight, BookOpen, PlusCircle, Star, Trophy, Zap, Heart, TrendingUp, Clock, BookMarked, Play } from "lucide-react";
import { motion } from "framer-motion";
import { useStories } from "@/hooks/use-stories";

const CATEGORY_CARDS = [
  { id: 'fairy-tale', label: 'Ертегілер', emoji: '🧚', color: 'from-violet-400 to-purple-500', border: 'border-violet-300', shadow: 'shadow-violet-200 dark:shadow-violet-900' },
  { id: 'cartoon',   label: 'Мультфильм', emoji: '🎬', color: 'from-orange-400 to-rose-400',   border: 'border-orange-300', shadow: 'shadow-orange-200 dark:shadow-orange-900' },
  { id: 'comic',     label: 'Комикс',     emoji: '💥', color: 'from-sky-400 to-blue-500',      border: 'border-sky-300',    shadow: 'shadow-sky-200 dark:shadow-sky-900' },
];

const READING_TIPS = [
  'Кітап — ойдың қанаты! 📖',
  'Оқыған бала — дана бала! ✨',
  'Ертегі — балалықтың сиқыры! 🌟',
  'Жақсы ертегі — ең жақсы дос! 💫',
];

function getReadingTime(content: string) {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 130));
}

const stagger = {
  container: { animate: { transition: { staggerChildren: 0.08 } } },
  item: {
    initial: { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 280, damping: 22 } },
  },
};

export default function Home() {
  const { data: stories = [], isLoading } = useStories();

  const totalReads   = stories.reduce((s, x) => s + (x.readCount || 0), 0);
  const favorites    = stories.filter(s => s.isFavorite).length;
  const avgRating    = stories.filter(s => s.rating > 0);
  const ratingAvg    = avgRating.length ? (avgRating.reduce((s, x) => s + x.rating, 0) / avgRating.length).toFixed(1) : null;

  const storyOfDay   = [...stories].sort((a, b) => (b.readCount || 0) - (a.readCount || 0))[0] ?? null;
  const popularList  = [...stories].sort((a, b) => (b.readCount || 0) - (a.readCount || 0)).slice(0, 6);
  const newestList   = [...stories].slice(-4).reverse();

  const tip = READING_TIPS[new Date().getDay() % READING_TIPS.length];

  return (
    <div className="min-h-screen pb-4 overflow-x-hidden">

      {/* ════════ HERO ════════ */}
      <section className="relative w-full pt-6 sm:pt-12 pb-14 sm:pb-24 overflow-hidden">
        {/* Background blobs */}
        <div className="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-full bg-gradient-to-b from-primary/10 via-secondary/5 to-transparent" />
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute top-32 -left-24 w-72 h-72 rounded-full bg-secondary/10 blur-3xl" />
          <img
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay"
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-6 lg:gap-12">

            {/* Text block */}
            <motion.div
              className="flex-1 text-center lg:text-left"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card text-primary font-bold shadow-sm mb-4 border-2 border-primary/20 text-xs sm:text-sm">
                <Sparkles className="w-4 h-4 text-accent animate-wiggle" />
                {tip}
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-7xl font-display font-extrabold text-foreground mb-4 leading-tight">
                Өз{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-pink-500 to-secondary">
                  ертегіңді
                </span>
                <br className="hidden sm:block" />
                {' '}жаса!
              </h1>

              <p className="text-sm sm:text-lg text-muted-foreground font-medium mb-7 max-w-xl mx-auto lg:mx-0">
                Ertegi-lab — балаларға арналған сиқырлы кітапхана. Ертегі оқып, дауыс жазып, мультфильм жасауға болады!
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link
                  href="/library"
                  className="w-full sm:w-auto px-7 py-3.5 bg-primary text-white text-base font-extrabold rounded-2xl shadow-[0_6px_0_hsl(var(--primary-border))] hover:-translate-y-1 hover:shadow-[0_10px_0_hsl(var(--primary-border))] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-5 h-5" /> Кітапхана <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/add"
                  className="w-full sm:w-auto px-7 py-3.5 bg-card text-foreground text-base font-extrabold rounded-2xl shadow-[0_6px_0_hsl(var(--border))] border-2 border-border hover:-translate-y-1 hover:border-primary/40 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-5 h-5 text-primary" /> Жаңа ертегі
                </Link>
              </div>
            </motion.div>

            {/* Floating book */}
            <motion.div
              className="flex-1 w-full max-w-[260px] sm:max-w-sm lg:max-w-md animate-float mx-auto"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.15 }}
            >
              <img
                src={`${import.meta.env.BASE_URL}images/magic-book.png`}
                alt="Сиқырлы кітап"
                className="w-full h-auto drop-shadow-2xl"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ════════ STATS ROW ════════ */}
      {!isLoading && stories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 mb-10">
          <motion.div
            initial="initial" animate="animate" variants={stagger.container}
            className="grid grid-cols-2 sm:grid-cols-4 gap-3"
          >
            {[
              { icon: BookOpen,    label: 'Ертегі',   value: stories.length, color: 'text-primary',    bg: 'bg-primary/10' },
              { icon: Zap,         label: 'Оқылды',   value: totalReads,     color: 'text-secondary',  bg: 'bg-secondary/10' },
              { icon: Heart,       label: 'Сүйікті',  value: favorites,      color: 'text-rose-500',   bg: 'bg-rose-50 dark:bg-rose-950/30' },
              { icon: Star,        label: 'Рейтинг',  value: ratingAvg ? `${ratingAvg}★` : '—', color: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-950/30' },
            ].map(({ icon: Icon, label, value, color, bg }) => (
              <motion.div
                key={label}
                variants={stagger.item}
                className={`${bg} rounded-2xl sm:rounded-3xl p-4 text-center border-2 border-border hover:scale-105 transition-transform`}
              >
                <Icon className={`w-6 h-6 ${color} mx-auto mb-1.5`} />
                <div className={`text-2xl font-display font-extrabold ${color}`}>{value}</div>
                <div className="text-xs text-muted-foreground font-bold">{label}</div>
              </motion.div>
            ))}
          </motion.div>
        </section>
      )}

      {/* ════════ CATEGORIES ════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
        <h2 className="text-xl sm:text-2xl font-display font-bold mb-4 flex items-center gap-2">
          <span className="p-2 bg-accent rounded-xl rotate-3 inline-flex"><TrendingUp className="w-5 h-5 text-foreground" /></span>
          Санаттар бойынша
        </h2>
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {CATEGORY_CARDS.map((cat, i) => {
            const count = stories.filter(s => s.category === cat.id).length;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Link href={`/library?cat=${cat.id}`} className="block group">
                  <div className={`bg-gradient-to-br ${cat.color} rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white text-center shadow-lg ${cat.shadow} border-2 ${cat.border} group-hover:-translate-y-1.5 transition-transform`}>
                    <div className="text-3xl sm:text-4xl mb-2">{cat.emoji}</div>
                    <div className="font-display font-bold text-sm sm:text-lg leading-tight">{cat.label}</div>
                    <div className="text-white/75 text-xs mt-0.5 font-medium">{count} ертегі</div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ════════ STORY OF THE DAY ════════ */}
      {storyOfDay && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
          <h2 className="text-xl sm:text-2xl font-display font-bold mb-4 flex items-center gap-2">
            <span className="p-2 bg-amber-100 dark:bg-amber-900/40 rounded-xl rotate-3 inline-flex"><Trophy className="w-5 h-5 text-amber-500" /></span>
            Күннің ертегісі
          </h2>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Link href={`/story/${storyOfDay.id}`} className="block group">
              <div className="relative overflow-hidden bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 rounded-3xl p-5 sm:p-8 shadow-xl border-4 border-amber-300">
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute -top-12 -right-12 w-56 h-56 bg-white rounded-full" />
                  <div className="absolute -bottom-12 -left-8 w-40 h-40 bg-white rounded-full" />
                </div>
                <div className="relative flex items-center gap-4 sm:gap-6">
                  <div className="w-16 h-16 sm:w-24 sm:h-24 bg-white/30 backdrop-blur-sm rounded-2xl sm:rounded-3xl flex items-center justify-center text-4xl sm:text-6xl flex-shrink-0 shadow-inner group-hover:scale-110 group-hover:rotate-6 transition-transform">
                    {storyOfDay.coverEmoji}
                  </div>
                  <div className="text-white flex-1 min-w-0">
                    <h3 className="text-xl sm:text-3xl font-display font-extrabold mb-1.5 truncate">{storyOfDay.title}</h3>
                    <p className="text-white/80 text-xs sm:text-sm line-clamp-2 mb-3 font-medium hidden sm:block">{storyOfDay.description}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-white/20 px-2.5 py-1 rounded-full text-xs sm:text-sm font-bold">👁 {storyOfDay.readCount}</span>
                      {storyOfDay.rating > 0 && (
                        <span className="bg-white/20 px-2.5 py-1 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1">
                          <Star className="w-3 h-3 fill-white" />{storyOfDay.rating.toFixed(1)}
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-xs sm:text-sm font-bold bg-white/20 px-2.5 py-1 rounded-full">
                        <Clock className="w-3 h-3" /> {getReadingTime(storyOfDay.content)} мин
                      </span>
                      <span className="ml-auto bg-white text-amber-600 px-4 py-1.5 rounded-full text-sm font-extrabold group-hover:scale-105 transition-transform shadow-sm flex items-center gap-1">
                        <Play className="w-3 h-3 fill-amber-600" /> Оқу
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        </section>
      )}

      {/* ════════ POPULAR (horizontal scroll on mobile) ════════ */}
      {popularList.length > 0 && (
        <section className="mb-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl sm:text-2xl font-display font-bold flex items-center gap-2">
                <span className="p-2 bg-rose-100 dark:bg-rose-900/40 rounded-xl rotate-3 inline-flex">
                  <TrendingUp className="w-5 h-5 text-rose-500" />
                </span>
                Танымал ертегілер
              </h2>
              <Link href="/library" className="text-primary font-bold hover:underline text-sm">
                Барлығы →
              </Link>
            </div>
          </div>

          {/* Horizontal scroll container */}
          <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-3 px-4 sm:px-6 lg:px-8 snap-x snap-mandatory scrollbar-none sm:grid sm:grid-cols-3 lg:grid-cols-6 sm:overflow-x-visible sm:max-w-7xl sm:mx-auto"
            style={{ WebkitOverflowScrolling: 'touch' }}>
            {isLoading
              ? [1, 2, 3, 4].map(i => <div key={i} className="flex-shrink-0 w-40 sm:w-auto h-52 bg-muted rounded-3xl animate-pulse border-4 border-border snap-start" />)
              : popularList.map((story, i) => (
                <motion.div
                  key={story.id}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.07 }}
                  className="flex-shrink-0 w-40 sm:w-auto snap-start"
                >
                  <Link href={`/story/${story.id}`} className="block group">
                    <div className="bg-card rounded-2xl sm:rounded-3xl p-4 border-3 border-border hover:border-primary/50 shadow-md hover:shadow-xl transition-all duration-300 transform group-hover:-translate-y-1.5 h-full flex flex-col border-[3px]">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 bg-muted rounded-xl sm:rounded-2xl flex items-center justify-center text-3xl sm:text-4xl mb-3 group-hover:scale-110 group-hover:rotate-6 transition-transform shadow-inner">
                        {story.coverEmoji}
                      </div>
                      <div className="text-[10px] sm:text-xs px-2 py-0.5 bg-secondary/20 text-secondary-foreground font-bold rounded-full mb-2 w-fit">
                        {story.category === 'fairy-tale' ? 'Ертегі' :
                         story.category === 'comic' ? 'Комикс' : 'Мультфильм'}
                      </div>
                      <h3 className="text-sm sm:text-base font-display font-bold line-clamp-2 group-hover:text-primary transition-colors leading-tight mb-auto">
                        {story.title}
                      </h3>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-dashed border-border">
                        <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">👁 {story.readCount || 0}</span>
                        <span className="text-[10px] sm:text-xs text-muted-foreground font-medium flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5" />{getReadingTime(story.content)}м
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))
            }
          </div>
        </section>
      )}

      {/* ════════ NEWEST ════════ */}
      {newestList.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
          <h2 className="text-xl sm:text-2xl font-display font-bold mb-4 flex items-center gap-2">
            <span className="p-2 bg-green-100 dark:bg-green-900/40 rounded-xl rotate-3 inline-flex">
              <Sparkles className="w-5 h-5 text-green-600" />
            </span>
            Соңғы қосылған
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {newestList.map((story, i) => (
              <motion.div
                key={story.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Link href={`/story/${story.id}`} className="block group">
                  <div className="bg-card rounded-2xl sm:rounded-3xl p-4 border-[3px] border-border hover:border-secondary/60 shadow-md hover:shadow-lg transition-all group-hover:-translate-y-1 h-full flex flex-col">
                    <div className="flex items-center gap-3 mb-3">
                      <span className="text-3xl">{story.coverEmoji}</span>
                      {story.isFavorite && <Heart className="w-4 h-4 text-rose-400 fill-rose-400 ml-auto flex-shrink-0" />}
                    </div>
                    <h3 className="text-sm sm:text-base font-display font-bold line-clamp-2 group-hover:text-secondary transition-colors mb-1">
                      {story.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-muted-foreground line-clamp-2 mt-auto font-medium">
                      {story.description}
                    </p>
                    {story.readCount > 0 && (
                      <div className="mt-2 pt-2 border-t border-dashed border-border flex items-center gap-1">
                        <BookMarked className="w-3 h-3 text-secondary" />
                        <span className="text-[10px] text-secondary font-bold">{story.readCount} рет оқылды</span>
                      </div>
                    )}
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ════════ CTA BANNER ════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="relative overflow-hidden bg-gradient-to-r from-primary via-pink-500 to-secondary rounded-3xl p-6 sm:p-8 text-white text-center shadow-xl"
        >
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-1/4 w-40 h-40 bg-white rounded-full blur-2xl" />
            <div className="absolute bottom-0 right-1/4 w-32 h-32 bg-white rounded-full blur-2xl" />
          </div>
          <div className="relative">
            <div className="text-3xl sm:text-4xl mb-2">📖✨</div>
            <h3 className="text-xl sm:text-2xl font-display font-extrabold mb-2">Өз ертегіңді жаз!</h3>
            <p className="text-white/85 text-sm sm:text-base mb-4 font-medium">
              Сиқырлы оқиғаларыңды бүкіл отбасымен бөліс. Бүгін бастаңыз!
            </p>
            <Link
              href="/add"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-primary font-extrabold rounded-2xl shadow-lg hover:scale-105 active:scale-100 transition-transform text-sm sm:text-base"
            >
              <PlusCircle className="w-5 h-5" /> Жазуды бастау
            </Link>
          </div>
        </motion.div>
      </section>

    </div>
  );
}
