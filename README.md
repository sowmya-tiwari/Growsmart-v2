# 🚀 Smart Mutual Fund Analyzer & Recommendation System

A comprehensive full-stack web application that helps users analyze mutual funds, get personalized investment recommendations, predict future returns using machine learning, and receive smart alerts on fund performance.

## ✨ Features

### 🎯 Core Features
✅ **Mutual Fund Analysis**: Real-time fund performance analysis with comprehensive metrics
✅ **AI-Powered Recommendations**: Personalized fund suggestions based on user profile
✅ **Advanced SIP Calculator**: With inflation adjustment and scenario comparison
✅ **ML Predictions**: Future NAV forecasting with confidence intervals
✅ **Smart Alerts**: Automated notifications for fund performance
✅ **AI Chatbot**: Intelligent assistant for investment guidance
✅ **Interactive Dashboard**: Real-time charts and insights
✅ **Portfolio Optimization**: Modern Portfolio Theory-based allocation
✅ **Real-time Data**: AMFI integration for live fund data
✅ **Market Indices**: Live market performance tracking
✅ **Sector Analysis**: Industry-wise performance comparison
✅ **Responsive Design**: Modern, mobile-friendly UI with Tailwind CSS

### 📈 Advanced Analytics
- **Performance Metrics**: CAGR, Volatility, Sharpe Ratio, Risk-Return Analysis
- **Risk Assessment**: Standard Deviation, Beta, Alpha calculations
- **Portfolio Allocation**: Smart asset allocation based on risk tolerance
- **Benchmark Comparison**: Performance comparison against category averages
- **Historical Analysis**: NAV history tracking and trend analysis

## 🛠 Tech Stack

### Frontend
- **React 19** with Vite
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Heroicons** for icons
- **Axios** for API calls

### Backend
- **Node.js** with Express
- **MongoDB** with Mongoose
- **ML-Regression** for predictions
- **Simple-Statistics** for calculations

### Database
- **MongoDB** for data storage
- **Mongoose** for object modeling

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- MongoDB 5.0+
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd smart-mutual-fund-analyzer
```

2. **Install Backend Dependencies**
```bash
cd backend
npm install
```

3. **Install Frontend Dependencies**
```bash
cd ../frontend
npm install
```

4. **Environment Setup**
```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and other configurations

# Frontend
cd ../frontend
cp .env.example .env
# Edit .env with your API URL
```

5. **Start MongoDB**
```bash
# Make sure MongoDB is running on your system
mongod
```

6. **Run the Application**
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend  
cd frontend
npm run dev
```

7. **Access the Application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Health Check: http://localhost:5000/health

## 📁 Project Structure

```
smart-mutual-fund-analyzer/
├── backend/
│   ├── controllers/          # API controllers
│   ├── models/              # Database models
│   ├── routes/              # API routes
│   ├── data/                # Sample data
│   ├── services/            # Business logic
│   ├── utils/               # Utility functions
│   ├── server.js            # Main server file
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   ├── App.jsx          # Main App component
│   │   └── main.jsx         # Entry point
│   ├── public/              # Static assets
│   └── package.json
└── README.md
```

## 📊 API Endpoints

### Funds
- `GET /api/funds` - Get all funds with filtering
- `GET /api/funds/:id` - Get fund by ID
- `GET /api/funds/top` - Get top performing funds
- `POST /api/funds/compare` - Compare multiple funds
- `GET /api/funds/search` - Search funds

### Recommendations
- `POST /api/recommendations` - Get personalized recommendations
- `POST /api/recommendations/profile` - Save user profile
- `GET /api/recommendations/profile/:userId` - Get user profile

### SIP Calculator
- `POST /api/sip/calculate` - Calculate SIP returns
- `POST /api/sip/lumpsum` - Calculate lumpsum returns
- `POST /api/sip/target` - Calculate required investment for target

### Predictions
- `POST /api/predictions/nav` - Predict future NAV
- `POST /api/predictions/returns` - Predict returns using multi-factor model
- `POST /api/predictions/batch` - Batch predictions

### Alerts
- `GET /api/alerts` - Get all alerts
- `POST /api/alerts/generate/all` - Generate all types of alerts
- `PUT /api/alerts/:id/read` - Mark alert as read

### Chat
- `POST /api/chat` - Process chat message with AI

## 🤖 AI Features

### ML Prediction Model
- **Linear Regression** for NAV prediction
- **Multi-factor analysis** for return predictions
- **Risk assessment** using historical volatility
- **Confidence intervals** for prediction accuracy

### AI Chatbot
- **Intent recognition** for user queries
- **Contextual responses** based on user profile
- **Financial guidance** and educational content
- **Investment recommendations** integration

### Smart Alerts
- **Underperformance detection** vs category averages
- **High expense ratio** identification
- **Better alternative** fund suggestions
- **NAV decline** monitoring

## 📈 Sample Data

The application includes a comprehensive sample dataset with 12 mutual funds covering:

- **Equity Funds**: HDFC Top 100, ICICI Prudential Bluechip, SBI Bluechip, Axis Bluechip, Mirae Asset Large Cap, Kotak Equity Opportunities
- **Hybrid Funds**: SBI Debt Hybrid, ICICI Prudential Balanced Advantage, HDFC Hybrid Equity  
- **Liquid Funds**: Axis Liquid, SBI Liquid, ICICI Prudential Liquid

Each fund includes:
- Historical NAV data (12 months)
- Performance metrics (1Y, 3Y, 5Y returns)
- Risk metrics (Sharpe ratio, Beta, Alpha, Standard Deviation)
- Fund details (AUM, expense ratio, benchmark)

## 🎨 UI Components

### Pages
- **Dashboard**: Overview with charts and key metrics
- **Fund List**: Browse and filter mutual funds
- **Fund Detail**: Detailed fund analysis with predictions
- **Recommendations**: Step-by-step personalized recommendations
- **SIP Calculator**: Advanced investment calculator
- **Compare**: Side-by-side fund comparison
- **Alerts**: Smart notifications and insights
- **Chatbot**: AI-powered investment assistant

### Visualizations
- **Line Charts**: NAV performance over time
- **Bar Charts**: Returns comparison
- **Pie Charts**: Portfolio allocation
- **Radar Charts**: Multi-factor fund analysis
- **Area Charts**: Investment growth projection

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
MONGODB_URI=mongodb://localhost:27017/smart-funds
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
OPENAI_API_KEY=your_openai_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
```

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 🚀 Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy to Vercel
```

### Backend (Render)
```bash
cd backend
# Deploy to Render with MongoDB Atlas
```

### Database (MongoDB Atlas)
- Set up MongoDB Atlas cluster
- Update connection string in environment variables
- Ensure IP whitelist is configured

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📊 Performance Metrics

The application tracks and displays:
- **Returns**: 1-year, 3-year, 5-year, since inception
- **Risk Metrics**: Standard deviation, Beta, Sharpe ratio, Alpha
- **Fund Health**: Expense ratio, AUM, composite score
- **Predictions**: Future NAV with confidence intervals

## 🔒 Security Features

- **Rate Limiting**: API endpoints protected with rate limiting
- **Input Validation**: Comprehensive input sanitization
- **CORS Configuration**: Secure cross-origin resource sharing
- **Helmet.js**: Security headers and protections

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Mutual fund data sourced from public AMFI listings
- Chart visualizations powered by Recharts
- UI components built with Tailwind CSS
- ML predictions using ml-regression library

## 📞 Support

For support, please contact:
- Create an issue in the GitHub repository
- Email: support@smartfundanalyzer.com

---

**Disclaimer**: This application is for educational and informational purposes only. Investment decisions should not be based solely on the information provided here. Please consult with a qualified financial advisor before making investment decisions.
