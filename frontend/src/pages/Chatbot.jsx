import React, { useState, useRef, useEffect } from "react";
import { SendIcon, UserIcon, BotIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";

const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMsg = {
      id: Date.now(),
      type: "user",
      text,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const chatHistory = messages.map((m) => ({
        role: m.type === "user" ? "user" : "assistant",
        content: m.text
      }));

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "deepseek/deepseek-chat", // ✅ Free model
          messages: [
            {
              role: "system",
              content: `
You are a helpful AI assistant.

IMPORTANT:
- Format answers using Markdown
- Use headings (###)
- Use bullet points (-)
- Use bold for important text
- Keep answers clean and structured
`
            },
            ...chatHistory,
            {
              role: "user",
              content: text
            }
          ]
        })
      });

      const data = await response.json();
      console.log("AI Response:", data);

      const botText =
        data?.choices?.[0]?.message?.content ||
        "⚠️ No response from AI";

      const botMsg = {
        id: Date.now() + 1,
        type: "bot",
        text: botText,
        timestamp: new Date(),
        aiProvider: "openrouter"
      };

      setMessages((prev) => [...prev, botMsg]);

    } catch (error) {
      console.error(error);

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          type: "bot",
          text: "❌ Error connecting to AI",
          timestamp: new Date(),
          isError: true
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const renderMessage = (msg) => {
    const isUser = msg.type === "user";

    return (
      <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"} mb-4`}>
        <div className={`flex max-w-3xl ${isUser ? "flex-row-reverse" : ""}`}>

          {/* Avatar */}
          <div className={`w-8 h-8 flex items-center justify-center rounded-full ${
            isUser ? "bg-blue-600" : "bg-green-600"
          }`}>
            {isUser ? <UserIcon size={18} color="white"/> : <BotIcon size={18} color="white"/>}
          </div>

          {/* Message */}
          <div className={`mx-2 px-4 py-3 rounded-lg ${
            isUser
              ? "bg-blue-600 text-white"
              : "bg-white border text-gray-900"
          }`}>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{msg.text}</ReactMarkdown>
            </div>

            <div className="text-xs text-gray-400 mt-2">
              {msg.timestamp.toLocaleTimeString()}
            </div>
          </div>

        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">

      {/* Header */}
      <div className="p-4 bg-white shadow flex justify-between">
        <div className="flex items-center gap-2">
          <BotIcon className="text-blue-600" />
          <h1 className="font-bold text-lg">Free AI Chatbot</h1>
        </div>
        <span className="text-sm text-gray-500">OpenRouter</span>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="text-center mt-20 text-gray-500">
            <BotIcon className="mx-auto mb-3 text-blue-600" size={40}/>
            <p className="text-lg font-semibold">Ask anything</p>
            <p className="text-sm">AI will answer beautifully ✨</p>
          </div>
        )}

        {messages.map(renderMessage)}

        {loading && (
          <p className="text-center text-gray-500">Thinking...</p>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 bg-white flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything..."
          className="flex-1 border px-4 py-2 rounded-lg"
        />
        <button
          className="bg-blue-600 text-white px-4 py-2 rounded-lg"
          disabled={loading}
        >
          {loading ? "..." : <SendIcon />}
        </button>
      </form>

    </div>
  );
};

export default Chatbot;