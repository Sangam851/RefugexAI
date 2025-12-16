import { Globe, BookOpen, MapPin, Heart, Sparkles } from "lucide-react";

const capabilities = [
  {
    icon: Globe,
    title: "Multilingual",
    description: "Speaks Nepali, English, Hindi & 50+ languages",
  },
  {
    icon: BookOpen,
    title: "Education",
    description: "Tutoring, explanations & practice questions",
  },
  {
    icon: MapPin,
    title: "Local Guide",
    description: "Nepal travel tips, culture & traditions",
  },
  {
    icon: Heart,
    title: "Daily Help",
    description: "Planning, reminders & practical advice",
  },
];

export const WelcomeHero = () => {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-8 md:py-16 text-center">
      <div className="relative mb-6">
        <div className="absolute -inset-4 rounded-full gradient-accent opacity-20 blur-xl animate-pulse-soft" />
        <div className="relative w-20 h-20 md:w-24 md:h-24 rounded-full gradient-primary flex items-center justify-center shadow-elevated">
          <Sparkles className="w-10 h-10 md:w-12 md:h-12 text-primary-foreground" />
        </div>
      </div>

      <h1 className="font-display text-3xl md:text-5xl font-bold mb-3">
        <span className="text-gradient">Nepali GPT</span>
      </h1>
      
      <p className="text-muted-foreground text-base md:text-lg max-w-md mb-2">
        नमस्ते! 🙏 Your friendly AI assistant
      </p>
      
      <p className="text-muted-foreground/80 text-sm max-w-lg mb-8">
        Ask me anything in any language. I'm here to help with translations, 
        education, travel, culture, and everyday questions.
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 w-full max-w-2xl">
        {capabilities.map((cap, index) => (
          <div
            key={cap.title}
            className="group p-3 md:p-4 rounded-xl bg-card border border-border hover:border-primary/30 transition-all duration-300 shadow-soft hover:shadow-elevated cursor-default"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="w-10 h-10 rounded-lg gradient-primary/10 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <cap.icon className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-semibold text-sm text-foreground mb-1">
              {cap.title}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {cap.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
