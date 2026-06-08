const express = require("express");
const router = express.Router();
const axios = require("axios");

// Process chat message with OpenRouter AI
exports.processChat = async (req, res) => {
  const { message, userId } = req.body;

  // Check if OpenRouter API key is configured
  const openRouterApiKey = process.env.OPENROUTER_API_KEY;
  if (!openRouterApiKey || openRouterApiKey === 'your_openrouter_api_key_here' || openRouterApiKey === 'YOUR_OPENROUTER_API_KEY') {
    console.log('OpenRouter API key not configured, using fallback responses');
    const fallbackResponse = getFallbackResponse(message);
    
    return res.json({
      message: fallbackResponse,
      intent: "fallback",
      confidence: 0.7,
      suggestions: generateSuggestions(fallbackResponse),
      followUpQuestions: generateFollowUpQuestions(fallbackResponse),
      aiProvider: "rules"
    });
  }

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: "mistralai/mistral-7b-instruct",
        messages: [
          {
            role: "system",
            content: `You are a financial assistant specialized in mutual funds and investments in India. 
Provide simple, practical advice. Suggest funds, SIPs, and risk-based strategies. 
Always mention that this is not financial advice and users should consult with certified advisors.
Be specific about fund names, categories, and investment strategies when possible.`
          },
          {
            role: "user",
            content: message
          }
        ]
      },
      {
        headers: {
          "Authorization": `Bearer ${openRouterApiKey}`,
          "Content-Type": "application/json"
        }
      }
    );

    const reply = response.data.choices[0].message.content;

    res.json({
      message: reply,
      intent: "ai-response",
      confidence: 0.95,
      suggestions: generateSuggestions(reply),
      followUpQuestions: generateFollowUpQuestions(reply),
      aiProvider: "openrouter"
    });

  } catch (error) {
    console.error('Chat API Error:', error);
    
    const fallbackResponse = getFallbackResponse(message);
    
    res.json({
      message: fallbackResponse,
      intent: "fallback",
      confidence: 0.7,
      suggestions: generateSuggestions(fallbackResponse),
      followUpQuestions: generateFollowUpQuestions(fallbackResponse),
      aiProvider: "rules"
    });
  }
};

function getFallbackResponse(message) {
  const msg = message.toLowerCase();

  if (msg.includes("sip")) {
    return "For SIP, try investing ₹5000/month in a flexi-cap or index fund for long-term growth. Consider SBI Bluechip Fund or ICICI Prudential Bluechip Fund for consistent returns.";
  }

  if (msg.includes("low risk")) {
    return "For low risk, consider debt funds or hybrid funds like Balanced Advantage Funds. HDFC Balanced Advantage Fund and ICICI Prudential Balanced Fund are good options.";
  }

  if (msg.includes("best") || msg.includes("recommend")) {
    return "Top funds often include SBI Bluechip Fund, ICICI Prudential Bluechip Fund, and Mirae Asset Large Cap Fund. Always check your risk tolerance before investing.";
  }

  if (msg.includes("compare")) {
    return "When comparing funds, look at 1Y, 3Y, and 5Y returns, expense ratio, and fund manager experience. Large cap funds are generally safer than mid/small cap funds.";
  }

  if (msg.includes("tax")) {
    return "For tax saving, consider ELSS funds like Axis Long Term Equity Fund or Parag Parikh Tax Saver Fund. They offer 80C benefits with 3-year lock-in period.";
  }

  return "I can help with SIP recommendations, fund comparisons, tax-saving investments, and risk-based strategies. Try asking about specific funds or investment goals!";
}

function generateSuggestions(response) {
  const suggestions = [];
  const responseLower = response.toLowerCase();
  
  if (responseLower.includes('sip')) {
    suggestions.push('Calculate SIP returns', 'Best SIP funds', 'SIP vs Lumpsum');
  }
  
  if (responseLower.includes('fund')) {
    suggestions.push('Compare funds', 'Top performing funds', 'Fund categories');
  }
  
  if (responseLower.includes('risk')) {
    suggestions.push('Risk assessment', 'Low risk funds', 'Conservative portfolio');
  }
  
  if (responseLower.includes('tax')) {
    suggestions.push('ELSS funds', 'Tax planning', '80C investments');
  }
  
  return suggestions.slice(0, 3);
}

function generateFollowUpQuestions(response) {
  const questions = [
    'What is your investment timeframe?',
    'How much can you invest monthly?',
    'What is your risk tolerance?',
    'Are you looking for tax benefits?',
    'Do you prefer SIP or lumpsum investment?'
  ];
  
  return questions.slice(0, 2);
}

// ... (rest of the code remains the same)

// Handle recommendation queries
async function handleRecommendationQuery(message, userId) {
  const lowerMessage = message.toLowerCase();
  
  // Extract investment amount
  const amountMatch = message.match(/(\d+)/g);
  const amount = amountMatch ? parseInt(amountMatch[0]) : null;

  // Extract risk tolerance
  let riskTolerance = 'Medium';
  if (lowerMessage.includes('low') || lowerMessage.includes('conservative') || lowerMessage.includes('safe')) {
    riskTolerance = 'Low';
  } else if (lowerMessage.includes('high') || lowerMessage.includes('aggressive')) {
    riskTolerance = 'High';
  }

  // Get user profile if available
  let userProfile = null;
  if (userId) {
    userProfile = await UserProfile.findOne({ userId });
  }

  // Build filter criteria
  const filter = { isActive: true };
  if (riskTolerance !== 'Medium') {
    filter.riskLevel = riskTolerance === 'Low' ? 'Low' : 'High';
  }

  // Get recommended funds
  const funds = await Fund.find(filter)
    .sort({ compositeScore: -1 })
    .limit(5)
    .select('fundName category riskLevel returns expenseRatio fundHouse');

  let responseText = '';
  if (amount) {
    responseText = `Based on your investment of ₹${amount.toLocaleString()} and ${riskTolerance.toLowerCase()} risk tolerance, here are my top recommendations:\n\n`;
  } else {
    responseText = `Here are some top mutual fund recommendations for ${riskTolerance.toLowerCase()} risk appetite:\n\n`;
  }

  const suggestions = [];
  funds.forEach((fund, index) => {
    responseText += `${index + 1}. **${fund.fundName}** (${fund.category})\n`;
    responseText += `   - 5-year returns: ${fund.returns.fiveYear}%\n`;
    responseText += `   - Expense ratio: ${fund.expenseRatio}%\n`;
    responseText += `   - Risk level: ${fund.riskLevel}\n\n`;
    
    suggestions.push({
      type: 'fund',
      text: `${fund.fundName} - ${fund.category}`,
      fundId: fund._id
    });
  });

  return {
    text: responseText,
    suggestions,
    followUpQuestions: [
      'Would you like to compare these funds?',
      'Do you want to calculate SIP returns?',
      'Need more details about any specific fund?'
    ],
    data: { funds, riskTolerance, amount }
  };
}

// Handle comparison queries
async function handleComparisonQuery(message) {
  const lowerMessage = message.toLowerCase();
  
  // Try to extract fund names from message
  const funds = await Fund.find({ isActive: true }).limit(10);
  
  let responseText = 'I can help you compare mutual funds. Here\'s a comparison of some popular options:\n\n';
  
  const topFunds = funds.slice(0, 3);
  const comparison = topFunds.map(fund => ({
    fundName: fund.fundName,
    category: fund.category,
    returns: fund.returns.fiveYear,
    expenseRatio: fund.expenseRatio,
    riskLevel: fund.riskLevel,
    sharpeRatio: fund.riskMetrics.sharpeRatio
  }));

  responseText += '| Fund | Category | Returns (5Y) | Expense | Risk | Sharpe |\n';
  responseText += '|------|----------|-------------|---------|------|--------|\n';
  
  comparison.forEach(fund => {
    responseText += `| ${fund.fundName} | ${fund.category} | ${fund.returns}% | ${fund.expenseRatio}% | ${fund.riskLevel} | ${fund.sharpeRatio} |\n`;
  });

  responseText += '\n**Key Insights:**\n';
  const bestReturns = comparison.reduce((max, fund) => fund.returns > max.returns ? fund : max);
  const lowestExpense = comparison.reduce((min, fund) => fund.expenseRatio < min.expenseRatio ? fund : min);
  const bestRiskAdjusted = comparison.reduce((max, fund) => fund.sharpeRatio > max.sharpeRatio ? fund : max);

  responseText += `- Best returns: ${bestReturns.fundName} (${bestReturns.returns}%)\n`;
  responseText += `- Lowest expense: ${lowestExpense.fundName} (${lowestExpense.expenseRatio}%)\n`;
  responseText += `- Best risk-adjusted: ${bestRiskAdjusted.fundName} (Sharpe: ${bestRiskAdjusted.sharpeRatio})\n`;

  return {
    text: responseText,
    suggestions: [
      { type: 'action', text: 'Detailed comparison', action: 'compare' },
      { type: 'action', text: 'SIP calculator', action: 'sip' }
    ],
    followUpQuestions: [
      'Would you like to see more detailed comparison?',
      'Should I recommend funds based on your risk profile?'
    ],
    data: { comparison }
  };
}

// Handle calculation queries
async function handleCalculationQuery(message) {
  const lowerMessage = message.toLowerCase();
  
  // Extract numbers from message
  const numbers = message.match(/(\d+)/g);
  const amount = numbers ? parseInt(numbers[0]) : 5000;
  const years = numbers && numbers.length > 1 ? parseInt(numbers[1]) : 10;
  
  // Calculate SIP returns with assumed 12% return rate
  const monthlyRate = 0.12 / 12;
  const months = years * 12;
  const futureValue = amount * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
  const totalInvestment = amount * months;
  const returns = futureValue - totalInvestment;

  let responseText = `Based on your SIP calculation:\n\n`;
  responseText += `**Monthly Investment:** ₹${amount.toLocaleString()}\n`;
  responseText += `**Investment Period:** ${years} years\n`;
  responseText += `**Expected Returns:** 12% per annum\n\n`;
  responseText += `**Results:**\n`;
  responseText += `- Total Investment: ₹${totalInvestment.toLocaleString()}\n`;
  responseText += `- Future Value: ₹${Math.round(futureValue).toLocaleString()}\n`;
  responseText += `- Total Returns: ₹${Math.round(returns).toLocaleString()}\n`;
  responseText += `- Wealth Gain: ${Math.round((returns / totalInvestment) * 100)}%\n\n`;
  responseText += `*Note: This is an estimate assuming 12% annual returns. Actual returns may vary.*`;

  return {
    text: responseText,
    suggestions: [
      { type: 'action', text: 'Try different amounts', action: 'sip' },
      { type: 'action', text: 'Lumpsum calculator', action: 'lumpsum' }
    ],
    followUpQuestions: [
      'Would you like to try with different return rates?',
      'Should I show you funds that historically achieved 12% returns?'
    ],
    data: { amount, years, futureValue, returns }
  };
}

// Handle information queries
async function handleInformationQuery(message) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('nav')) {
    return {
      text: 'NAV (Net Asset Value) is the price per unit of a mutual fund. It\'s calculated daily and represents the total assets minus liabilities divided by the number of outstanding units. NAV changes daily based on the fund\'s performance and market movements.',
      suggestions: [
        { type: 'info', text: 'How NAV is calculated' },
        { type: 'info', text: 'NAV vs returns' }
      ]
    };
  }
  
  if (lowerMessage.includes('sip')) {
    return {
      text: 'SIP (Systematic Investment Plan) is a method of investing a fixed amount regularly in mutual funds. It helps in rupee cost averaging and power of compounding. You can start with as low as ₹500 per month.',
      suggestions: [
        { type: 'action', text: 'Calculate SIP returns', action: 'sip' },
        { type: 'info', text: 'SIP benefits' }
      ]
    };
  }
  
  if (lowerMessage.includes('category')) {
    const categories = await Fund.distinct('category');
    const categoryInfo = {
      'Equity': 'Invest in stocks, high risk high return',
      'Debt': 'Invest in bonds, low risk moderate return',
      'Hybrid': 'Mix of equity and debt, balanced risk-return',
      'ELSS': 'Tax-saving equity funds, 3-year lock-in',
      'Liquid': 'Invest in short-term instruments, very low risk'
    };
    
    let responseText = 'Mutual Fund Categories:\n\n';
    categories.forEach(category => {
      responseText += `**${category}**: ${categoryInfo[category] || 'Diversified investment option'}\n`;
    });
    
    return {
      text: responseText,
      suggestions: categories.map(cat => ({ type: 'category', text: cat, category: cat }))
    };
  }
  
  return {
    text: 'I can help you understand mutual funds, NAV, SIP, categories, and more. What specific topic would you like to know about?',
    suggestions: [
      { type: 'info', text: 'What is NAV?' },
      { type: 'info', text: 'SIP benefits' },
      { type: 'info', text: 'Fund categories' }
    ]
  };
}

// Handle risk assessment queries
async function handleRiskQuery(message) {
  const lowerMessage = message.toLowerCase();
  
  let riskProfile = '';
  let recommendations = [];
  
  if (lowerMessage.includes('low') || lowerMessage.includes('conservative')) {
    riskProfile = 'Low Risk';
    recommendations = ['Debt Funds', 'Liquid Funds', 'Hybrid Conservative Funds'];
  } else if (lowerMessage.includes('high') || lowerMessage.includes('aggressive')) {
    riskProfile = 'High Risk';
    recommendations = ['Equity Funds', 'ELSS Funds', 'Small-cap Funds'];
  } else {
    riskProfile = 'Medium Risk';
    recommendations = ['Hybrid Funds', 'Large-cap Equity', 'Balanced Funds'];
  }
  
  let responseText = `For ${riskProfile} profile:\n\n`;
  responseText += `**Suitable Categories:**\n`;
  recommendations.forEach((rec, index) => {
    responseText += `${index + 1}. ${rec}\n`;
  });
  
  responseText += `\n**Key Considerations:**\n`;
  if (riskProfile === 'Low Risk') {
    responseText += `- Capital preservation is priority\n`;
    responseText += `- Expect 6-8% annual returns\n`;
    responseText += `- Suitable for short to medium term goals\n`;
  } else if (riskProfile === 'High Risk') {
    responseText += `- High growth potential\n`;
    responseText += `- Expect 12-15%+ annual returns\n`;
    responseText += `- Suitable for long term goals (5+ years)\n`;
  } else {
    responseText += `- Balanced approach\n`;
    responseText += `- Expect 8-12% annual returns\n`;
    responseText += `- Suitable for medium to long term goals\n`;
  }

  return {
    text: responseText,
    suggestions: recommendations.map(rec => ({ type: 'category', text: rec, category: rec })),
    followUpQuestions: [
      'Would you like specific fund recommendations?',
      'Should I calculate returns for your risk profile?'
    ]
  };
}

// Handle general queries
async function handleGeneralQuery(message) {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
    return {
      text: 'Hello! I\'m your mutual fund assistant. I can help you with:\n\n• Fund recommendations\n• SIP calculations\n• Fund comparisons\n• Risk assessment\n• Investment guidance\n\nHow can I assist you today?',
      suggestions: [
        { type: 'action', text: 'Get recommendations', action: 'recommend' },
        { type: 'action', text: 'Calculate SIP', action: 'sip' },
        { type: 'info', text: 'Learn about funds', action: 'info' }
      ]
    };
  }
  
  if (lowerMessage.includes('help')) {
    return {
      text: 'I can help you with mutual fund investments. Here\'s what I can do:\n\n**📊 Analysis:**\n• Compare funds\n• Analyze performance\n• Risk assessment\n\n**💡 Recommendations:**\n• Personalized fund suggestions\n• Portfolio allocation\n• Investment guidance\n\n**🧮 Calculations:**\n• SIP returns calculator\n• Lumpsum calculations\n• Target amount planning\n\n**📚 Information:**\n• Fund categories\n• Investment concepts\n• Market insights\n\nJust ask me anything!',
      suggestions: [
        { type: 'action', text: 'Recommend funds', action: 'recommend' },
        { type: 'action', text: 'Calculate returns', action: 'sip' },
        { type: 'info', text: 'Fund categories', action: 'categories' }
      ]
    };
  }
  
  return generateFallbackResponse(message);
}

// Generate fallback response
function generateFallbackResponse(message) {
  return {
    text: 'I\'m here to help with mutual fund investments. You can ask me about:\n\n• Fund recommendations\n• SIP calculations\n• Fund comparisons\n• Risk assessment\n• Investment guidance\n\nWhat would you like to know?',
    suggestions: [
      { type: 'action', text: 'Get recommendations', action: 'recommend' },
      { type: 'action', text: 'Calculate SIP', action: 'sip' },
      { type: 'info', text: 'Learn about funds', action: 'info' }
    ],
    followUpQuestions: [
      'What\'s your investment amount?',
      'What\'s your risk tolerance?',
      'What\'s your investment horizon?'
    ]
  };
}
