import { Activity, Apple, BarChart3, Target, Users, Zap, Shield, ChevronRight, Moon, Sun } from "lucide-react";
import { useApp } from "@/contexts/app-context";
import { useLocation } from "wouter";

const BLOG_POSTS = {
  en: [
    { category: "Nutrition", title: "How Many Calories Should You Actually Eat Per Day?", excerpt: "Calorie needs vary widely based on age, weight, height, and activity level. Learn how to calculate your personal TDEE and set realistic goals.", readTime: "5 min", emoji: "🔥" },
    { category: "Fitness", title: "The Best Exercises for Weight Loss (Backed by Science)", excerpt: "Not all exercise is created equal when it comes to fat loss. We break down cardio vs strength training and what the research actually says.", readTime: "7 min", emoji: "💪" },
    { category: "Nutrition", title: "Understanding Macronutrients: Protein, Carbs, and Fat", excerpt: "Macros are the foundation of any diet. Whether you're keto, high-carb, or somewhere in between, understanding them will transform how you eat.", readTime: "6 min", emoji: "🥗" },
    { category: "Q&A", title: "Is It Better to Work Out in the Morning or Evening?", excerpt: "There's no one-size-fits-all answer, but science gives us some clues. We explore how workout timing affects performance, sleep, and hormones.", readTime: "4 min", emoji: "⏰" },
    { category: "Lifestyle", title: "10 Healthy Meal Prep Ideas for the Whole Week", excerpt: "Meal prepping is the single biggest factor in staying on track. These ten ideas take under two hours on Sunday and keep you fueled all week.", readTime: "8 min", emoji: "🥙" },
    { category: "Q&A", title: "Why Am I Not Losing Weight Even Though I'm Eating Less?", excerpt: "Hitting a plateau can be incredibly frustrating. We look at the most common culprits — metabolic adaptation, stress hormones, portion sizes.", readTime: "6 min", emoji: "📉" },
    { category: "Fitness", title: "How Much Protein Do You Really Need to Build Muscle?", excerpt: "The gym community debates this endlessly. We cut through the noise and look at what the peer-reviewed research says about optimal protein intake.", readTime: "5 min", emoji: "🥩" },
    { category: "Lifestyle", title: "How to Stay Motivated When the Results Feel Slow", excerpt: "Consistency beats perfection every time. Discover psychological strategies — from identity-based habits to progress journaling — that keep people going.", readTime: "4 min", emoji: "🧠" },
  ],
  ro: [
    { category: "Nutriție", title: "Câte calorii ar trebui să mănânci pe zi?", excerpt: "Necesarul caloric variază mult în funcție de vârstă, greutate, înălțime și nivelul de activitate. Află cum să îți calculezi TDEE-ul personal și să îți setezi obiective realiste.", readTime: "5 min", emoji: "🔥" },
    { category: "Fitness", title: "Cele mai bune exerciții pentru slăbit (bazate pe știință)", excerpt: "Nu toate exercițiile sunt la fel de eficiente pentru arderea grăsimilor. Analizăm cardio vs antrenament de forță și ce spune cercetarea despre pierderea eficientă a grăsimilor.", readTime: "7 min", emoji: "💪" },
    { category: "Nutriție", title: "Înțelegerea macronutrienților: Proteine, Carbohidrați și Grăsimi", excerpt: "Macro-urile sunt baza oricărei diete. Indiferent dacă ești pe keto, high-carb sau undeva la mijloc, înțelegerea lor îți va transforma modul în care mănânci.", readTime: "6 min", emoji: "🥗" },
    { category: "Întrebări frecvente", title: "E mai bine să faci sport dimineața sau seara?", excerpt: "Nu există un răspuns universal, dar știința ne oferă câteva indicii. Explorăm cum timing-ul antrenamentului afectează performanța, somnul și hormonii.", readTime: "4 min", emoji: "⏰" },
    { category: "Stil de viață", title: "10 idei de meal prep sănătos pentru toată săptămâna", excerpt: "Pregătirea meselor este cel mai important factor pentru a rămâne pe drumul cel bun. Aceste zece idei durează sub două ore duminica și te țin energizat toată săptămâna.", readTime: "8 min", emoji: "🥙" },
    { category: "Întrebări frecvente", title: "De ce nu slăbesc deși mănânc mai puțin?", excerpt: "Atingerea unui platou poate fi incredibil de frustrantă. Analizăm cele mai comune cauze — adaptarea metabolică, hormonii de stres, estimarea greșită a porțiilor.", readTime: "6 min", emoji: "📉" },
    { category: "Fitness", title: "De câtă proteină ai cu adevărat nevoie pentru a construi masă musculară?", excerpt: "Comunitatea de fitness dezbate asta nesfârșit. Trecem prin zgomot și ne uităm la ce spune cercetarea despre aportul optim de proteine, timing și surse alimentare.", readTime: "5 min", emoji: "🥩" },
    { category: "Stil de viață", title: "Cum să rămâi motivat când rezultatele par lente", excerpt: "Consecvența bate perfecțiunea de fiecare dată. Descoperă strategii psihologice — de la obiceiuri bazate pe identitate la jurnalizarea progresului — care îi mențin pe oameni pe drumul cel bun.", readTime: "4 min", emoji: "🧠" },
  ],
};

export default function LandingPage() {
  const { theme, toggleTheme, language, setLanguage, t } = useApp();
  const [, setLocation] = useLocation();
  const l = t.landing;
  const posts = language === "ro" ? BLOG_POSTS.ro : BLOG_POSTS.en;

  const FEATURES = [
    { icon: Apple, title: l.feature1Title, desc: l.feature1Desc },
    { icon: Activity, title: l.feature2Title, desc: l.feature2Desc },
    { icon: BarChart3, title: l.feature3Title, desc: l.feature3Desc },
    { icon: Target, title: l.feature4Title, desc: l.feature4Desc },
    { icon: Users, title: l.feature5Title, desc: l.feature5Desc },
    { icon: Shield, title: l.feature6Title, desc: l.feature6Desc },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-500" />
            <span className="text-xl font-bold">FitBuddy</span>
          </div>
          <div className="flex items-center gap-2">
            {/* Language toggle */}
            <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
              <button
                onClick={() => setLanguage("ro")}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${language === "ro" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                RO
              </button>
              <button
                onClick={() => setLanguage("en")}
                className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${language === "en" ? "bg-background shadow text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                EN
              </button>
            </div>
            {/* Dark mode */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setLocation("/sign-in")}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition-colors"
            >
              {l.login}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
          <Zap className="w-3.5 h-3.5" />
          {l.badge}
        </div>
        <h1 className="text-5xl sm:text-6xl font-black tracking-tight mb-6 leading-tight">
          {l.headline1}<br />
          <span className="text-emerald-500">{l.headline2}</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-xl mx-auto mb-10">
          {l.subheadline}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => setLocation("/sign-up")}
            className="px-8 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-lg transition-colors shadow-lg shadow-emerald-500/25"
          >
            {l.cta}
          </button>
          <a
            href="#features"
            className="px-8 py-4 rounded-xl border border-border hover:bg-secondary text-foreground font-semibold text-lg transition-colors flex items-center justify-center gap-2"
          >
            {l.seeFeatures} <ChevronRight className="w-4 h-4" />
          </a>
        </div>
        {/* Stats */}
        <div className="mt-16 grid grid-cols-3 gap-8 max-w-sm mx-auto">
          {[["10K+", l.statsUsers], ["1M+", l.statsFoods], ["98%", l.statsSuccess]].map(([num, label]) => (
            <div key={label}>
              <div className="text-2xl font-black text-emerald-500">{num}</div>
              <div className="text-xs text-muted-foreground mt-1">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-secondary/30 py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-bold mb-3">{l.featuresTitle}</h2>
            <p className="text-muted-foreground max-w-md mx-auto">{l.featuresSubtitle}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="bg-card rounded-2xl p-6 border border-border hover:shadow-lg transition-shadow">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-emerald-500" />
                  </div>
                  <h3 className="font-bold text-lg mb-2">{f.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Blog */}
      <section className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold mb-3">{l.blogTitle}</h2>
          <p className="text-muted-foreground max-w-md mx-auto">{l.blogSubtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {posts.map((post) => (
            <article
              key={post.title}
              className="bg-card border border-border rounded-2xl p-5 hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => setLocation("/sign-in")}
            >
              <div className="text-3xl mb-3">{post.emoji}</div>
              <div className="text-xs font-semibold text-emerald-500 uppercase tracking-wide mb-2">{post.category}</div>
              <h3 className="font-bold text-sm leading-snug mb-2 group-hover:text-emerald-500 transition-colors">{post.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-3">{post.excerpt}</p>
              <span className="text-xs text-muted-foreground">{post.readTime}</span>
            </article>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-emerald-500 py-16">
        <div className="max-w-xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-black text-white mb-4">{l.ctaTitle}</h2>
          <p className="text-emerald-100 mb-8">{l.ctaSubtitle}</p>
          <button
            onClick={() => setLocation("/sign-in")}
            className="px-8 py-4 rounded-xl bg-white text-emerald-600 font-bold text-lg hover:bg-emerald-50 transition-colors shadow-lg"
          >
            {l.ctaButton}
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Activity className="w-4 h-4 text-emerald-500" />
            <span className="text-sm font-semibold">FitBuddy</span>
          </div>
          <p className="text-xs text-muted-foreground">© 2026 FitBuddy. {l.footerTag}</p>
        </div>
      </footer>
    </div>
  );
}
