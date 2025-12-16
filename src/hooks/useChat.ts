import { useState, useCallback } from "react";

export interface Message {
  id: string;
  content: string;
  isUser: boolean;
  timestamp: string;
}

// Simulated AI responses based on input patterns
const generateResponse = (input: string): string => {
  const lowerInput = input.toLowerCase();
  
  // Nepali greetings
  if (lowerInput.includes("namaste") || lowerInput.includes("नमस्ते")) {
    return "नमस्ते। कसरी सहयोग गर्न सक्छु?";
  }
  
  // Translation requests
  if (lowerInput.includes("translate") && lowerInput.includes("nepali")) {
    if (lowerInput.includes("hello") || lowerInput.includes("how are you")) {
      return "\"Hello, how are you?\" → **नमस्ते, तपाईंलाई कस्तो छ?** (Namaste, tapāīṁlāī kasto cha?)";
    }
    return "Please provide the text you'd like translated to Nepali.";
  }
  
  // Dashain festival
  if (lowerInput.includes("dashain")) {
    return "**Dashain (दशैं)** — Nepal's largest festival.\n\n• **Duration**: 15 days (September-October)\n• **Meaning**: Victory of goddess Durga over Mahishasura — good over evil\n\n**Key traditions**:\n- Receiving tika and jamara from elders\n- Flying kites\n- Family reunions\n- Traditional swings (ping)\n\nNeed details on specific rituals?";
  }
  
  // Nepal travel
  if (lowerInput.includes("visit") && lowerInput.includes("nepal") || lowerInput.includes("places")) {
    return "**Top destinations in Nepal**:\n\n1. **Kathmandu Valley** — Temples, Durbar Squares, Swayambhunath\n2. **Pokhara** — Lakes, Annapurna views, paragliding\n3. **Chitwan** — Wildlife safari, rhinos, tigers\n4. **Lumbini** — Buddha's birthplace (UNESCO site)\n5. **Everest Region** — Trekking, Sherpa culture\n6. **Bhaktapur** — Best-preserved medieval city\n\n**Best time**: October-November or March-April";
  }
  
  // Science/education
  if (lowerInput.includes("photosynthesis")) {
    return "**Photosynthesis** — How plants produce food.\n\n**Equation**: Sunlight + Water + CO₂ → Glucose + Oxygen\n\n**Process**:\n1. Chlorophyll in leaves absorbs sunlight\n2. Roots absorb water from soil\n3. Leaves take in CO₂ from air\n4. Light energy converts these into glucose\n5. Oxygen released as byproduct\n\nThis is why plants are essential — they produce the oxygen we breathe.";
  }
  
  // Default response - professional and direct
  return "Please provide more details about what you need help with. I can assist with translations, Nepal-related information, education topics, and general questions.";
};

export const useChat = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  const sendMessage = useCallback((content: string) => {
    const userMessage: Message = {
      id: Date.now().toString(),
      content,
      isUser: true,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);

    // Simulate AI response delay
    setTimeout(() => {
      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: generateResponse(content),
        isUser: false,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      
      setMessages((prev) => [...prev, aiResponse]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000);
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isTyping,
    sendMessage,
    clearChat,
  };
};
