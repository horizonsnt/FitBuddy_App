import { Activity, Apple, BarChart3, Target, Users, Zap, Shield, ChevronRight, Moon, Sun } from "lucide-react";
import { useApp } from "@/contexts/app-context";

interface LandingPageProps {
  onLogin: () => void;
}

const BLOG_POSTS = [
  {
    category: "Nutrition",
    title: "How Many Calories Should You Actually Eat Per Day?",
    excerpt: "Calorie needs vary widely based on age, weight, height, and activity level. Learn how to calculate your personal TDEE and set realistic goals that fuel your lifestyle without feeling deprived.",
    readTime: "5 min read",
    emoji: "🔥",
  },
  {
    category: "Fitness",
    title: "The Best Exercises for Weight Loss (Backed by Science)",
    excerpt: "Not all exercise is created equal when it comes to fat loss. We break down cardio vs strength training, HIIT vs steady state, and what the research actually says about burning fat efficiently.",
    readTime: "7 min read",
    emoji: "💪",
  },
  {
    category: "Nutrition",
    title: "Understanding Macronutrients: Protein, Carbs, and Fat",
    excerpt: "Macros are the foundation of any diet. Whether you're keto, high-carb, or somewhere in between, understanding what each macronutrient does in your body will transform how you eat.",
    readTime: "6 min read",
    emoji: "🥗",
  },
  {
    category: "Q&A",
    title: "Is It Better to Work Out in the Morning or Evening?",
    excerpt: "There's no one-size-fits-all answer, but science gives us some clues. We explore how workout timing affects performance, sleep, hormone levels, and long-term consistency.",
    readTime: "4 min read",
    emoji: "⏰",
  },
  {
    category: "Lifestyle",
    title: "10 Healthy Meal Prep Ideas for the Whole Week",
    excerpt: "Meal prepping is the single biggest factor in staying on track. These ten ideas take under two hours on Sunday and keep you fueled with balanced, delicious meals all week long.",
    readTime: "8 min read",
    emoji: "🥙",
  },
  {
    category: "Q&A",
    title: "Why Am I Not Losing Weight Even Though I'm Eating Less?",
    excerpt: "Hitting a plateau can be incredibly frustrating. We look at the most common culprits — metabolic adaptation, underestimating portions, stress hormones — and what you can do about each one.",
    readTime: "6 min read",
    emoji: "📉",
  },
  {
    category: "Fitness",
    title: "How Much Protein Do You Really Need to Build Muscle?",
    excerpt: "The gym community debates this endlessly. We cut through the noise and look at what the peer-reviewed research says about optimal protein intake for muscle growth, timing, and food sources.",
    readTime: "5 min read",
    emoji: "🥩",
  },
  {
    category: "Lifestyle",
    title: "How to Stay Motivated When the Results Feel Slow",
    excerpt: "Consistency beats perfection every time. Discover psychological strategies — from identity-based habits to progress journaling — that keep people coming back even when progress stalls.",
    readTime: "4 min read",
    emoji: "🧠",
  },
];

const FEATURES = [
  { icon: Apple, title: "Smart Food Diary", desc: "Log every meal with our massive food database. Search, scan barcodes, and track macros with one tap." },
  { icon: Activity, title: "Exercise Tracking", desc: "Log any workout — cardio, strength, sports — and see exactly how many calories you burned." },
  { icon: BarChart3, title: "Progress Charts", desc: "Beautiful weight trend and calorie adherence charts that show your journey at a glance." },
  { icon: Target, title: "Personalized Goals", desc: "Set your own calorie and macro targets based on your weight goal and activity level." },
  { icon: Users, title: "Friend Challenges", desc: "Add friends, share progress, and keep each other accountable with a built-in social layer." },
  { icon: Shield, title: "Private & Secure", desc: "Your data belongs to you. Each account is completely private — only you see your diary." },
];

export default function LandingPage({ onLogin }: LandingPageProps) {
  const { theme, toggleTheme } = useApp();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-6 h-6 text-emerald-500" />
            <span className="text-xl font-bold">FitBuddy</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={onLogin}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition-colors"
            >
              Log in
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-24 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
          <Zap className="w-3.5 h-3.5" />
          Your fitness journey starts here
        </div>
        <h1 className="text-5xl sm:text-6xl font-black tracking-tight mb-6 leading-tight">
          Track food. Log workouts.<br />
          <span className="text-emerald-500">Hit your goals.</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-xl mx-auto mb-10">
          FitBuddy makes nutrition and fitness tracking effortless. Log meals, monitor macros, and watch your body transform — one day at a time.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={onLogin}
            className="px-8 py-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-lg transition-colors shadow-lg shadow-emerald-500/25"
          >
            Get started — it's free
          </button>
          <a
            href="#features"
            className="px-8 py-4 rounded-xl border border-border hover:bg-secondary text-foreground font-semibold text-lg transition-colors flex items-center justify-center gap-2"
          >
            See features <ChevronRight className="w-4 h-4" />
          </a>
        </div>
        {/* Stats */}
        <div className="mt-16 grid grid-cols-3 gap-8 max-w-sm mx-auto">
          {[["10K+", "Active users"], ["1M+", "Foods tracked"], ["98%", "Goal success"]].map(([num, label]) => (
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
            <h2 className="text-3xl font-bold mb-3">Everything you need to succeed</h2>
            <p className="text-muted-foreground max-w-md mx-auto">One app for nutrition, fitness, and accountability — no subscriptions, no paywalls.</p>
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
          <h2 className="text-3xl font-bold mb-3">From the FitBuddy Blog</h2>
          <p className="text-muted-foreground max-w-md mx-auto">Evidence-based answers to the fitness questions everyone is Googling.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {BLOG_POSTS.map((post) => (
            <article
              key={post.title}
              className="bg-card border border-border rounded-2xl p-5 hover:shadow-md transition-shadow cursor-pointer group"
              onClick={onLogin}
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
          <h2 className="text-3xl font-black text-white mb-4">Ready to transform your health?</h2>
          <p className="text-emerald-100 mb-8">Join thousands of people who use FitBuddy to eat better and move more every day.</p>
          <button
            onClick={onLogin}
            className="px-8 py-4 rounded-xl bg-white text-emerald-600 font-bold text-lg hover:bg-emerald-50 transition-colors shadow-lg"
          >
            Start tracking for free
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
          <p className="text-xs text-muted-foreground">© 2026 FitBuddy. Your data, your goals, your journey.</p>
        </div>
      </footer>
    </div>
  );
}
