import { Link } from "wouter";
import { Sparkles, ArrowRight, BookOpen, PlusCircle, Star, Trophy, Zap, Heart } from "lucide-react";
import { motion } from "framer-motion";
import { useStories } from "@/hooks/use-stories";

export default function Home() {
  const { data: stories, isLoading } = useStories();

  const featuredStories = stories?.slice(0, 3) || [];
  const storyOfTheDay = stories && stories.length > 0
    ? [...stories].sort((a, b) => b.readCount - a.readCount)[0]
    : null;

  const totalReads = stories?.reduce((sum, s) => sum + (s.readCount || 0), 0) || 0;
  const favorites = stories?.filter(s => s.isFavorite).length || 0;

  return (
    <div className="min-h-screen pb-4">
      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative w-full pt-8 sm:pt-12 pb-16 sm:pb-24 overflow-hidden">
        <div className="absolute inset-0 -z-10 pointer-events-none">
          <div className="absolute top-0 inset-x-0 h-full bg-gradient-to-b from-primary/10 via-secondary/10 to-transparent" />
          <img
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-overlay"
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
            {/* Text */}
            <div className="flex-1 text-center lg:text-left">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card text-primary font-bold shadow-sm mb-5 border-2 border-primary/20 text-sm sm:text-base">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-accent" />
                  Ғажайып әлемге қош келдіңіз!
                </span>

                <h1 className="text-4xl sm:text-5xl lg:text-7xl font-display font-extrabold text-foreground mb-5 leading-tight">
                  Өз <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">ертегіңді</span>{' '}
                  <br className="hidden sm:block" />жаса!
                </h1>

                <p className="text-base sm:text-xl text-muted-foreground font-medium mb-8 max-w-2xl mx-auto lg:mx-0">
                  Ertegi-lab — балаларға арналған сиқырлы кітапхана. Мұнда ертегі оқып, дауыс жазып, суреттерден мультфильм жасауға болады!
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4">
                  <Link href="/library" className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 bg-primary text-white text-base sm:text-lg font-bold rounded-2xl shadow-[0_6px_0_hsl(var(--primary-border))] hover:-translate-y-1 hover:shadow-[0_10px_0_hsl(var(--primary-border))] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2">
                    Кітапхананы көру <ArrowRight className="w-5 h-5" />
                  </Link>
                  <Link href="/add" className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 bg-card text-foreground text-base sm:text-lg font-bold rounded-2xl shadow-[0_6px_0_hsl(var(--border))] border-2 border-border hover:-translate-y-1 hover:shadow-[0_10px_0_hsl(var(--border))] active:translate-y-1 active:shadow-none transition-all flex items-center justify-center gap-2">
                    Жаңа ертегі <PlusCircle className="w-5 h-5 text-primary" />
                  </Link>
                </div>
              </motion.div>
            </div>

            {/* Floating book */}
            <motion.div
              className="flex-1 w-full max-w-xs sm:max-w-sm lg:max-w-md animate-float"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <img
                src={`${import.meta.env.BASE_URL}images/magic-book.png`}
                alt="Magic Book"
                className="w-full h-auto drop-shadow-2xl"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Quick Stats ──────────────────────────────────────────────────────── */}
      {!isLoading && stories && stories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="grid grid-cols-3 gap-3 sm:gap-4"
          >
            {[
              { icon: BookOpen, label: 'Ертегі', value: stories.length, color: 'text-primary', bg: 'bg-primary/10' },
              { icon: Zap, label: 'Оқылды', value: totalReads, color: 'text-secondary', bg: 'bg-secondary/10' },
              { icon: Heart, label: 'Сүйікті', value: favorites, color: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-950/30' },
            ].map(({ icon: Icon, label, value, color, bg }) => (
              <div key={label} className={`${bg} rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-center border-2 border-border`}>
                <Icon className={`w-6 h-6 sm:w-7 sm:h-7 ${color} mx-auto mb-1`} />
                <div className={`text-xl sm:text-2xl font-display font-extrabold ${color}`}>{value}</div>
                <div className="text-xs sm:text-sm text-muted-foreground font-bold">{label}</div>
              </div>
            ))}
          </motion.div>
        </section>
      )}

      {/* ── Story of the Day ─────────────────────────────────────────────────── */}
      {storyOfTheDay && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8 sm:mb-10">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Link href={`/story/${storyOfTheDay.id}`} className="block group">
              <div className="relative overflow-hidden bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 rounded-3xl p-5 sm:p-8 shadow-xl border-4 border-amber-300">
                <div className="absolute inset-0 opacity-10">
                  <div className="absolute -top-8 -right-8 w-48 h-48 bg-white rounded-full" />
                  <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-white rounded-full" />
                </div>
                <div className="relative flex items-center gap-4 sm:gap-6">
                  <div className="w-16 h-16 sm:w-24 sm:h-24 bg-white/30 backdrop-blur-sm rounded-2xl sm:rounded-3xl flex items-center justify-center text-4xl sm:text-6xl flex-shrink-0 shadow-inner group-hover:scale-110 group-hover:rotate-6 transition-transform">
                    {storyOfTheDay.coverEmoji}
                  </div>
                  <div className="text-white flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Trophy className="w-4 h-4 flex-shrink-0" />
                      <span className="font-bold text-xs sm:text-sm text-white/90 uppercase tracking-wide">⭐ Күннің ертегісі</span>
                    </div>
                    <h3 className="text-xl sm:text-3xl font-display font-extrabold mb-1 truncate">{storyOfTheDay.title}</h3>
                    <p className="text-white/80 font-medium text-xs sm:text-sm line-clamp-2 mb-3 hidden sm:block">{storyOfTheDay.description}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-white/20 px-2.5 py-1 rounded-full text-xs sm:text-sm font-bold">👁 {storyOfTheDay.readCount}</span>
                      {storyOfTheDay.rating > 0 && (
                        <span className="bg-white/20 px-2.5 py-1 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1">
                          <Star className="w-3 h-3 fill-white" />{storyOfTheDay.rating.toFixed(1)}
                        </span>
                      )}
                      <span className="bg-white text-amber-600 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-extrabold group-hover:scale-105 transition-transform shadow-sm">
                        Оқу →
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>
        </section>
      )}

      {/* ── Featured Stories ─────────────────────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl font-display font-bold flex items-center gap-2 sm:gap-3">
            <div className="p-2 bg-accent rounded-xl rotate-3">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-foreground" />
            </div>
            Танымал ертегілер
          </h2>
          <Link href="/library" className="text-primary font-bold hover:underline text-sm sm:text-base">
            Барлығы →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-3xl h-48 sm:h-64 animate-pulse border-4 border-border" />
            ))}
          </div>
        ) : featuredStories.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
            {featuredStories.map((story, i) => (
              <motion.div
                key={story.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Link href={`/story/${story.id}`} className="block group h-full">
                  <div className="bg-card rounded-3xl p-4 sm:p-6 border-4 border-border hover:border-primary/50 shadow-lg hover:shadow-xl transition-all duration-300 transform group-hover:-translate-y-2 h-full flex flex-col">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 bg-muted rounded-2xl flex items-center justify-center text-3xl sm:text-5xl mb-3 sm:mb-4 group-hover:scale-110 group-hover:rotate-6 transition-transform shadow-inner">
                      {story.coverEmoji}
                    </div>
                    <div className="inline-block px-2 py-0.5 sm:px-3 sm:py-1 bg-secondary/20 text-secondary-foreground font-bold text-xs rounded-full mb-2 sm:mb-3 w-fit">
                      {story.category === 'fairy-tale' ? 'Ертегі' :
                       story.category === 'comic' ? 'Комикс' :
                       story.category === 'cartoon' ? 'Мультфильм' : 'Басқа'}
                    </div>
                    <h3 className="text-lg sm:text-2xl font-display font-bold mb-1 sm:mb-2 line-clamp-1 group-hover:text-primary transition-colors">
                      {story.title}
                    </h3>
                    <p className="text-muted-foreground font-medium line-clamp-2 mt-auto text-xs sm:text-sm">
                      {story.description}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-muted rounded-3xl border-4 border-dashed border-border">
            <p className="text-xl font-bold text-muted-foreground">Әзірге ертегілер жоқ :(</p>
            <Link href="/add" className="mt-4 inline-block px-6 py-3 bg-primary text-white font-bold rounded-2xl">
              Бірінші ертегіні қос! →
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
