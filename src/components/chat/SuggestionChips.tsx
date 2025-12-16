interface SuggestionChipsProps {
  onSelect: (suggestion: string) => void;
}

const suggestions = [
  "Translate 'Hello, how are you?' to Nepali",
  "Tell me about Dashain festival",
  "Best places to visit in Nepal",
  "Explain photosynthesis simply",
];

export const SuggestionChips = ({ onSelect }: SuggestionChipsProps) => {
  return (
    <div className="flex flex-wrap gap-2 justify-center px-4 pb-4">
      {suggestions.map((suggestion, index) => (
        <button
          key={index}
          onClick={() => onSelect(suggestion)}
          className="px-3 py-2 text-xs md:text-sm bg-card border border-border rounded-full hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 text-muted-foreground hover:text-foreground shadow-soft"
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
};
