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
    return "नमस्ते! 🙏 म तपाईंलाई कसरी सहयोग गर्न सक्छु? (Hello! How can I help you today?)";
  }
  
  // Translation requests
  if (lowerInput.includes("translate") && lowerInput.includes("nepali")) {
    if (lowerInput.includes("hello") || lowerInput.includes("how are you")) {
      return "Here's the translation:\n\n\"Hello, how are you?\" in Nepali is:\n\n**नमस्ते, तपाईंलाई कस्तो छ?**\n(Namaste, tapāīṁlāī kasto cha?)\n\nWould you like me to translate anything else? 😊";
    }
    return "I'd be happy to help you translate! Please provide the specific text you'd like translated to Nepali.";
  }
  
  // Dashain festival
  if (lowerInput.includes("dashain")) {
    return "**Dashain (दशैं)** is Nepal's biggest and most celebrated festival! 🎉\n\n🗓️ **Duration**: 15 days (usually September-October)\n\n🙏 **Significance**: Celebrates the victory of goddess Durga over the demon Mahishasura, symbolizing the triumph of good over evil.\n\n✨ **Key Traditions**:\n• Receiving tika (red rice paste) and jamara (barley grass) from elders\n• Flying kites\n• Playing traditional swings (ping)\n• Animal sacrifices (in some communities)\n• Family reunions\n\nWould you like to know more about specific Dashain rituals?";
  }
  
  // Nepal travel
  if (lowerInput.includes("visit") && lowerInput.includes("nepal") || lowerInput.includes("places")) {
    return "**Best Places to Visit in Nepal** 🏔️🇳🇵\n\n1. **Kathmandu Valley** - Ancient temples, Durbar Squares, Swayambhunath (Monkey Temple)\n\n2. **Pokhara** - Stunning lakes, Annapurna views, paragliding paradise\n\n3. **Chitwan National Park** - Wildlife safari, rhinos, tigers\n\n4. **Lumbini** - Buddha's birthplace, UNESCO World Heritage Site\n\n5. **Everest Region** - Trekking, mountain views, Sherpa culture\n\n6. **Bhaktapur** - Best-preserved ancient city\n\n🌟 **Best time to visit**: October-November or March-April\n\nWant detailed info about any specific destination?";
  }
  
  // Science/education
  if (lowerInput.includes("photosynthesis")) {
    return "**Photosynthesis Explained Simply** 🌱☀️\n\nPhotosynthesis is how plants make their own food!\n\n**The Simple Recipe**:\n- **Ingredients**: Sunlight + Water + Carbon Dioxide\n- **Result**: Glucose (sugar) + Oxygen\n\n**How it works**:\n1. 🌿 Leaves absorb sunlight through chlorophyll (the green stuff)\n2. 💧 Roots absorb water from soil\n3. 🌬️ Leaves take in CO₂ from air\n4. ⚡ Energy from sunlight converts these into sugar\n5. 🫧 Oxygen is released as a byproduct (we breathe this!)\n\n**Fun fact**: This process is why we need plants - they produce the oxygen we breathe!\n\nNeed more details or have questions?";
  }
  
  // Default helpful response
  return "Thank you for your message! 😊\n\nI'm Nepali GPT, and I'm here to help you with:\n\n• **Translations** - Between any languages\n• **Nepal Info** - Culture, travel, traditions\n• **Education** - Explanations and tutoring\n• **Daily Help** - Planning and practical advice\n\nCould you please provide more details about what you'd like to know? I'll do my best to assist you! 🙏";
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
