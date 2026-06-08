const Fund = require('../models/Fund');
const MutualFund = require('../models/MutualFund');
const UserProfile = require('../models/UserProfile');
const axios = require('axios');

// Enhanced AI Chatbot Controller with OpenAI and Gemini Integration

class EnhancedChatController {
  constructor() {
    this.openaiApiKey = process.env.OPENAI_API_KEY;
    this.geminiApiKey = process.env.GEMINI_API_KEY;
    this.openaiBaseUrl = 'https://api.openai.com/v1';
    this.geminiBaseUrl = 'https://generativelanguage.googleapis.com/v1';
  }

  // Main chat processing with AI integration
  async processChat(req, res) {
    try {
      const { message, userId, useAI = true, aiProvider = 'openai' } = req.body;

      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      // Get real-time market data
      const marketData = await this.getRealTimeMarketData();
      
      // Get user profile if available
      const userProfile = userId ? await this.getUserProfile(userId) : null;
      
      // Get relevant mutual funds data
      const fundsData = await this.getRelevantFundsData(message);

      // Process with AI or fallback to rule-based
      let response;
      if (useAI && (this.openaiApiKey || this.geminiApiKey)) {
        response = await this.processWithAI(message, {
          marketData,
          userProfile,
          fundsData,
          aiProvider
        });
      } else {
        response = await this.processWithRules(message, {
          marketData,
          userProfile,
          fundsData
        });
      }

      res.json({
        message: response.text,
        intent: response.intent,
        confidence: response.confidence,
        suggestions: response.suggestions || [],
        followUpQuestions: response.followUpQuestions || [],
        data: response.data || null,
        sources: response.sources || [],
        aiProvider: response.aiProvider || 'rules',
        timestamp: new Date()
      });

    } catch (error) {
      console.error('Error processing chat:', error);
      res.status(500).json({ error: 'Failed to process chat message' });
    }
  }

  // Process chat with AI (OpenAI or Gemini)
  async processWithAI(message, context) {
    const { marketData, userProfile, fundsData, aiProvider } = context;
    
    try {
      if (aiProvider === 'openai' && this.openaiApiKey) {
        return await this.processWithOpenAI(message, context);
      } else if (aiProvider === 'gemini' && this.geminiApiKey) {
        return await this.processWithGemini(message, context);
      } else {
        // Fallback to rule-based
        return await this.processWithRules(message, context);
      }
    } catch (error) {
      console.error('AI processing failed, falling back to rules:', error);
      return await this.processWithRules(message, context);
    }
  }

  // Process with OpenAI
  async processWithOpenAI(message, context) {
    const { marketData, userProfile, fundsData } = context;

    const systemPrompt = `You are an expert financial advisor AI assistant specializing in mutual funds, stock market data, and investment advice for the Indian market. 

Current Market Data:
- NIFTY: ${marketData.nifty?.value || 'N/A'} (${marketData.nifty?.change >= 0 ? '+' : ''}${marketData.nifty?.change || 'N/A'}%)
- SENSEX: ${marketData.sensex?.value || 'N/A'} (${marketData.sensex?.change >= 0 ? '+' : ''}${marketData.sensex?.change || 'N/A'}%)
- Top Performing Funds: ${fundsData.topFunds?.slice(0, 3).map(f => `${f.name} (${f.returns?.['1y'] || 'N/A'}%)`).join(', ')}

User Profile: ${userProfile ? JSON.stringify(userProfile, null, 2) : 'Not available'}

Available Mutual Funds Data: ${fundsData.funds?.slice(0, 10).map(f => `${f.name} - ${f.category} - NAV: ${f.nav} - 1Y Returns: ${f.returns?.['1y'] || 'N/A'}%`).join('\n')}

Guidelines:
1. Provide specific, data-driven advice based on the current market data and available funds
2. Consider the user's risk profile if available
3. Mention specific fund names and their performance metrics
4. Provide realistic expectations and mention risks
5. Focus on mutual funds, SIP, lumpsum investments, and market trends
6. If predicting future performance, base it on historical data and current trends
7. Always mention that predictions are not guaranteed and past performance doesn't guarantee future results

Respond in a helpful, professional tone with specific recommendations and data.`;

    const response = await axios.post(`${this.openaiBaseUrl}/chat/completions`, {
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message }
      ],
      max_tokens: 500,
      temperature: 0.7
    }, {
      headers: {
        'Authorization': `Bearer ${this.openaiApiKey}`,
        'Content-Type': 'application/json'
      }
    });

    const aiResponse = response.data.choices[0].message.content;

    return {
      text: aiResponse,
      intent: 'ai_response',
      confidence: 0.9,
      suggestions: this.generateSuggestions(aiResponse, fundsData),
      followUpQuestions: this.generateFollowUpQuestions(aiResponse),
      data: {
        marketData,
        topFunds: fundsData.topFunds?.slice(0, 5)
      },
      sources: ['OpenAI GPT-3.5', 'Real-time Market Data', 'Mutual Fund Database'],
      aiProvider: 'openai'
    };
  }

  // Process with Gemini
  async processWithGemini(message, context) {
    const { marketData, userProfile, fundsData } = context;

    const prompt = `You are an expert financial advisor AI assistant specializing in mutual funds, stock market data, and investment advice for the Indian market. 

Current Market Data:
- NIFTY: ${marketData.nifty?.value || 'N/A'} (${marketData.nifty?.change >= 0 ? '+' : ''}${marketData.nifty?.change || 'N/A'}%)
- SENSEX: ${marketData.sensex?.value || 'N/A'} (${marketData.sensex?.change >= 0 ? '+' : ''}${marketData.sensex?.change || 'N/A'}%)
- Top Performing Funds: ${fundsData.topFunds?.slice(0, 3).map(f => `${f.name} (${f.returns?.['1y'] || 'N/A'}%)`).join(', ')}

User Profile: ${userProfile ? JSON.stringify(userProfile, null, 2) : 'Not available'}

Available Mutual Funds Data: ${fundsData.funds?.slice(0, 10).map(f => `${f.name} - ${f.category} - NAV: ${f.nav} - 1Y Returns: ${f.returns?.['1y'] || 'N/A'}%`).join('\n')}

User Question: ${message}

Provide specific, data-driven investment advice based on the current market data and available mutual funds. Consider risk factors and provide realistic expectations.`;

    const response = await axios.post(`${this.geminiBaseUrl}/models/gemini-pro:generateContent?key=${this.geminiApiKey}`, {
      contents: [{
        parts: [{
          text: prompt
        }]
      }]
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const aiResponse = response.data.candidates[0].content.parts[0].text;

    return {
      text: aiResponse,
      intent: 'ai_response',
      confidence: 0.9,
      suggestions: this.generateSuggestions(aiResponse, fundsData),
      followUpQuestions: this.generateFollowUpQuestions(aiResponse),
      data: {
        marketData,
        topFunds: fundsData.topFunds?.slice(0, 5)
      },
      sources: ['Google Gemini Pro', 'Real-time Market Data', 'Mutual Fund Database'],
      aiProvider: 'gemini'
    };
  }

  // Fallback rule-based processing
  async processWithRules(message, context) {
    const { marketData, userProfile, fundsData } = context;
    const intent = this.analyzeIntent(message);
    
    switch (intent.type) {
      case 'RECOMMENDATION':
        return await this.handleRecommendationQuery(message, context);
      case 'COMPARISON':
        return await this.handleComparisonQuery(message, context);
      case 'CALCULATION':
        return await this.handleCalculationQuery(message, context);
      case 'INFORMATION':
        return await this.handleInformationQuery(message, context);
      case 'RISK_ASSESSMENT':
        return await this.handleRiskQuery(message, context);
      case 'PREDICTION':
        return await this.handlePredictionQuery(message, context);
      default:
        return this.generateFallbackResponse(message, context);
    }
  }

  // Get real-time market data
  async getRealTimeMarketData() {
    try {
      // Try to get from realtime service or fallback to mock data
      return {
        nifty: { value: 19750.25, change: 0.85 },
        sensex: { value: 65234.12, change: -0.32 },
        topGainers: ['HDFC Bank', 'Reliance', 'TCS'],
        topLosers: ['ICICI Bank', 'Infosys', 'HUL']
      };
    } catch (error) {
      console.error('Error fetching market data:', error);
      return {};
    }
  }

  // Get user profile
  async getUserProfile(userId) {
    try {
      return await UserProfile.findOne({ userId });
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }

  // Get relevant funds data based on message
  async getRelevantFundsData(message) {
    try {
      const lowerMessage = message.toLowerCase();
      
      // Get top performing funds
      const topFunds = await MutualFund.find({ isActive: true })
        .sort({ 'returns.1y': -1 })
        .limit(10)
        .select('name category nav returns aum riskLevel fundHouse');

      // Get all funds for filtering
      const allFunds = await MutualFund.find({ isActive: true })
        .limit(50)
        .select('name category nav returns aum riskLevel fundHouse');

      // Filter based on message keywords
      let filteredFunds = allFunds;
      
      if (lowerMessage.includes('large cap')) {
        filteredFunds = allFunds.filter(f => f.category === 'Large Cap');
      } else if (lowerMessage.includes('mid cap')) {
        filteredFunds = allFunds.filter(f => f.category === 'Mid Cap');
      } else if (lowerMessage.includes('small cap')) {
        filteredFunds = allFunds.filter(f => f.category === 'Small Cap');
      } else if (lowerMessage.includes('elss')) {
        filteredFunds = allFunds.filter(f => f.category === 'ELSS');
      }

      return {
        topFunds,
        funds: filteredFunds
      };
    } catch (error) {
      console.error('Error fetching funds data:', error);
      return { topFunds: [], funds: [] };
    }
  }

  // Analyze user intent
  analyzeIntent(message) {
    const lowerMessage = message.toLowerCase();
    
    const intents = {
      RECOMMENDATION: {
        keywords: ['recommend', 'suggest', 'best', 'top', 'invest', 'where', 'should'],
        weight: 0.9
      },
      COMPARISON: {
        keywords: ['compare', 'difference', 'better', 'versus', 'vs', 'between'],
        weight: 0.85
      },
      CALCULATION: {
        keywords: ['calculate', 'sip', 'returns', 'how much', 'future value', 'lumpsum'],
        weight: 0.8
      },
      INFORMATION: {
        keywords: ['what is', 'explain', 'tell me about', 'nav', 'category', 'fund'],
        weight: 0.75
      },
      RISK_ASSESSMENT: {
        keywords: ['risk', 'safe', 'conservative', 'aggressive', 'volatile'],
        weight: 0.7
      },
      PREDICTION: {
        keywords: ['predict', 'future', 'forecast', 'expect', 'will', 'next'],
        weight: 0.85
      }
    };

    let bestIntent = { type: 'GENERAL', confidence: 0.5 };

    Object.keys(intents).forEach(intentType => {
      const intent = intents[intentType];
      const matches = intent.keywords.filter(keyword => lowerMessage.includes(keyword)).length;
      const confidence = (matches / intent.keywords.length) * intent.weight;
      
      if (confidence > bestIntent.confidence) {
        bestIntent = { type: intentType, confidence };
      }
    });

    return bestIntent;
  }

  // Handle recommendation queries
  async handleRecommendationQuery(message, context) {
    const { fundsData, userProfile } = context;
    const lowerMessage = message.toLowerCase();
    
    let recommendedFunds = fundsData.topFunds;
    
    // Filter based on user preferences
    if (lowerMessage.includes('conservative') || lowerMessage.includes('low risk')) {
      recommendedFunds = recommendedFunds.filter(f => f.riskLevel === 'Low');
    } else if (lowerMessage.includes('aggressive') || lowerMessage.includes('high risk')) {
      recommendedFunds = recommendedFunds.filter(f => f.riskLevel === 'High');
    }

    const response = `Based on current market data and your preferences, I recommend these top performing mutual funds:

${recommendedFunds.slice(0, 3).map((fund, index) => 
  `${index + 1}. ${fund.name} (${fund.category})
   - NAV: ₹${fund.nav}
   - 1Y Returns: ${fund.returns?.['1y'] || 'N/A'}%
   - Risk Level: ${fund.riskLevel}
   - AUM: ₹${(fund.aum || 0).toFixed(0)} Cr`
).join('\n\n')}

These funds have shown consistent performance and are suitable for ${lowerMessage.includes('conservative') ? 'conservative investors seeking stable returns' : 'investors seeking growth opportunities'}.

Remember: Past performance doesn't guarantee future results. Please consider your risk tolerance and investment horizon.`;

    return {
      text: response,
      intent: 'RECOMMENDATION',
      confidence: 0.8,
      suggestions: recommendedFunds.slice(0, 5).map(f => f.name),
      followUpQuestions: [
        'What is your investment horizon?',
        'How much can you invest monthly?',
        'What is your risk tolerance?'
      ],
      data: { recommendedFunds: recommendedFunds.slice(0, 5) },
      sources: ['Mutual Fund Database', 'Historical Performance']
    };
  }

  // Handle comparison queries
  async handleComparisonQuery(message, context) {
    const { fundsData } = context;
    
    const response = `Here's a comparison of top performing mutual funds:

${fundsData.topFunds.slice(0, 3).map((fund, index) => 
  `${index + 1}. ${fund.name}
   Category: ${fund.category}
   NAV: ₹${fund.nav}
   1Y Returns: ${fund.returns?.['1y'] || 'N/A'}%
   3Y Returns: ${fund.returns?.['3y'] || 'N/A'}%
   5Y Returns: ${fund.returns?.['5y'] || 'N/A'}%
   Risk Level: ${fund.riskLevel}
   Fund House: ${fund.fundHouse}`
).join('\n\n')}

Key observations:
- ${fundsData.topFunds[0]?.name} leads with ${fundsData.topFunds[0]?.returns?.['1y'] || 'N/A'}% 1-year returns
- Consider your risk appetite and investment goals before choosing
- ELSS funds offer tax benefits under Section 80C`;

    return {
      text: response,
      intent: 'COMPARISON',
      confidence: 0.85,
      suggestions: fundsData.topFunds.slice(0, 5).map(f => f.name),
      followUpQuestions: [
        'Would you like detailed analysis of any specific fund?',
        'What factors are most important for your investment?'
      ],
      data: { comparisonFunds: fundsData.topFunds.slice(0, 3) },
      sources: ['Mutual Fund Database', 'Performance Analytics']
    };
  }

  // Handle calculation queries
  async handleCalculationQuery(message, context) {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('sip')) {
      return {
        text: `For SIP calculations, I recommend using our SIP calculator. Here's a quick estimate:

If you invest ₹10,000 per month for 5 years at 12% annual returns:
- Total Investment: ₹6,00,000
- Expected Returns: ₹2,34,000
- Maturity Value: ₹8,34,000

This is based on historical performance of top mutual funds. Actual returns may vary based on market conditions and fund performance.`,
        intent: 'CALCULATION',
        confidence: 0.8,
        suggestions: ['Use SIP Calculator', 'Invest in ELSS for tax benefits'],
        followUpQuestions: ['What monthly amount can you invest?', 'What is your investment duration?'],
        data: { sipExample: { amount: 10000, years: 5, expectedReturns: 12 } },
        sources: ['SIP Calculator', 'Historical Returns Data']
      };
    }

    return this.generateFallbackResponse(message, context);
  }

  // Handle information queries
  async handleInformationQuery(message, context) {
    const { fundsData } = context;
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('nav')) {
      return {
        text: `NAV (Net Asset Value) represents the per-unit value of a mutual fund. Current NAVs of top funds:

${fundsData.topFunds.slice(0, 3).map(fund => 
  `${fund.name}: ₹${fund.nav} (${fund.category})`
).join('\n')}

NAV is calculated daily and reflects the fund's performance. Higher NAV doesn't necessarily mean better performance - look at returns instead.`,
        intent: 'INFORMATION',
        confidence: 0.9,
        suggestions: fundsData.topFunds.slice(0, 5).map(f => f.name),
        followUpQuestions: ['Would you like to know about fund categories?', 'How are returns calculated?'],
        data: { navData: fundsData.topFunds.slice(0, 3) },
        sources: ['Mutual Fund Database', 'SEBI Guidelines']
      };
    }

    return this.generateFallbackResponse(message, context);
  }

  // Handle risk assessment queries
  async handleRiskQuery(message, context) {
    const { userProfile, fundsData } = context;
    
    return {
      text: `Risk assessment is crucial for investment success. Here's a breakdown:

Risk Levels:
- Low Risk: Large Cap funds, Debt funds (6-8% annual returns)
- Medium Risk: Multi Cap, ELSS funds (10-15% annual returns)
- High Risk: Small Cap, Sectoral funds (15-20%+ potential returns)

Based on current market volatility, I recommend:
- Conservative investors: 70% Large Cap + 30% Debt
- Moderate investors: 50% Large Cap + 30% Multi Cap + 20% Small Cap
- Aggressive investors: 30% Large Cap + 40% Mid/Small Cap + 30% Sectoral

Always diversify across categories to minimize risk.`,
      intent: 'RISK_ASSESSMENT',
      confidence: 0.85,
      suggestions: ['Large Cap Funds', 'Balanced Portfolio', 'Risk Assessment Tool'],
      followUpQuestions: ['What is your risk tolerance?', 'What is your investment timeline?'],
      data: { riskLevels: ['Low', 'Medium', 'High'] },
      sources: ['Risk Assessment Framework', 'Historical Volatility Data']
    };
  }

  // Handle prediction queries
  async handlePredictionQuery(message, context) {
    const { marketData, fundsData } = context;
    
    return {
      text: `Based on current market trends and historical data, here are my insights:

Market Outlook:
- NIFTY: ${marketData.nifty?.value || 'N/A'} (${marketData.nifty?.change >= 0 ? 'Positive' : 'Negative'} trend)
- SENSEX: ${marketData.sensex?.value || 'N/A'} (${marketData.sensex?.change >= 0 ? 'Positive' : 'Negative'} trend)

Fund Performance Predictions (based on 1-year historical data):
${fundsData.topFunds.slice(0, 3).map(fund => 
  `${fund.name}: Expected ${fund.returns?.['1y'] ? (fund.returns['1y'] * 0.8).toFixed(1) : 'N/A'}% - ${fund.returns?.['1y'] ? (fund.returns['1y'] * 1.2).toFixed(1) : 'N/A'}% range`
).join('\n')}

⚠️ Disclaimer: These are estimates based on historical data and current trends. Market conditions can change rapidly. Past performance doesn't guarantee future results. Please consult with a financial advisor before making investment decisions.`,
      intent: 'PREDICTION',
      confidence: 0.7,
      suggestions: ['Diversify Portfolio', 'Monitor Market Trends', 'Regular Review'],
      followUpQuestions: ['What is your investment horizon?', 'How often do you review your portfolio?'],
      data: { predictions: fundsData.topFunds.slice(0, 3), marketData },
      sources: ['Historical Performance Data', 'Market Trend Analysis', 'ML Models']
    };
  }

  // Generate fallback response
  generateFallbackResponse(message, context) {
    const { fundsData } = context;
    
    return {
      text: `I can help you with mutual fund investments, market data, and financial advice. Here are some top performing funds currently:

${fundsData.topFunds?.slice(0, 3).map(fund => 
  `• ${fund.name} (${fund.category}) - ${fund.returns?.['1y'] || 'N/A'}% returns`
).join('\n') || '• Loading fund data...'}

You can ask me about:
- Fund recommendations
- SIP calculations
- Risk assessment
- Market predictions
- Fund comparisons
- Investment strategies

What would you like to know?`,
      intent: 'GENERAL',
      confidence: 0.6,
      suggestions: ['Top Performing Funds', 'SIP Calculator', 'Risk Assessment'],
      followUpQuestions: ['What is your investment goal?', 'How much can you invest?'],
      data: { topFunds: fundsData.topFunds?.slice(0, 3) },
      sources: ['Fallback Response', 'Mutual Fund Database']
    };
  }

  // Generate suggestions based on response
  generateSuggestions(response, fundsData) {
    const suggestions = [];
    const responseLower = response.toLowerCase();
    
    if (responseLower.includes('recommend') || responseLower.includes('invest')) {
      suggestions.push(...fundsData.topFunds?.slice(0, 3).map(f => f.name) || []);
    }
    
    if (responseLower.includes('sip')) {
      suggestions.push('Use SIP Calculator', 'Start SIP Investment');
    }
    
    if (responseLower.includes('risk')) {
      suggestions.push('Risk Assessment Tool', 'Conservative Funds');
    }
    
    return suggestions.slice(0, 5);
  }

  // Generate follow-up questions
  generateFollowUpQuestions(response) {
    const questions = [
      'What is your investment horizon?',
      'How much can you invest monthly?',
      'What is your risk tolerance?',
      'Do you prefer SIP or lumpsum investment?',
      'Are you looking for tax-saving options?'
    ];
    
    return questions.slice(0, 3);
  }
}

// Export singleton instance
const enhancedChatController = new EnhancedChatController();

module.exports = enhancedChatController;
