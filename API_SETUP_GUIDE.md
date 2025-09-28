# 🚀 Data Automation Setup Guide

## ✅ **Yes, we can definitely implement data automation!**

Your system is already set up with:
- **CoinGecko API** for crypto prices
- **Twelve Data API** for stock prices  
- **Socket.io** for live data updates
- **Automated polling** every 2-5 minutes
- **Price caching** system

## 🔑 **Step 1: Get API Keys**

### **CoinGecko API (Free)**
1. Go to [CoinGecko API](https://www.coingecko.com/en/api)
2. Sign up for a free account
3. Get your API key from the dashboard
4. Free tier: 10-50 calls/minute

### **Twelve Data API (Free)**
1. Go to [Twelve Data](https://twelvedata.com/)
2. Sign up for a free account
3. Get your API key from the dashboard
4. Free tier: 8 calls/minute

## ⚙️ **Step 2: Configure API Keys**

Edit the `.env` file in the backend directory:

```bash
cd /Users/apple/Documents/market-muse-main/backend
nano .env
```

Replace the placeholder values:

```env
# Database
MONGODB_URI=mongodb://localhost:27017/market-muse

# Server
PORT=4000

# API Keys - REPLACE THESE WITH YOUR ACTUAL KEYS
TWELVE_DATA_API_KEY=your_actual_twelve_data_api_key_here
COINGECKO_API_KEY=your_actual_coingecko_api_key_here

# CORS
ALLOWED_ORIGINS=http://localhost:8080,http://localhost:8081,https://mindful-nurturing-production.up.railway.app,https://pcinvests.it.com

# Rate Limiting
TWELVEDATA_LIMIT_PER_MIN=8
```

## 🔄 **Step 3: Restart the Backend**

After adding the API keys, restart the backend:

```bash
cd /Users/apple/Documents/market-muse-main/backend
npm run dev
```

## 📊 **How Data Automation Works**

### **Backend Automation:**
1. **Poller Service** runs every 2-5 minutes
2. **Fetches live prices** from CoinGecko & Twelve Data
3. **Updates database** with latest prices
4. **Sends live updates** via Socket.io to frontend

### **Frontend Live Updates:**
1. **Socket connection** to backend
2. **Real-time price updates** every 30 seconds
3. **Live data indicator** shows connection status
4. **Auto-refresh** reports when new data arrives

### **Price Sources:**
- **Crypto**: CoinGecko API (BTC, ETH, etc.)
- **Stocks**: Twelve Data API (AAPL, TSLA, etc.)
- **Caching**: 5-minute cache to avoid rate limits

## 🎯 **Features Implemented**

### ✅ **Live Data Integration:**
- Real-time price updates via WebSocket
- Automated price fetching every 2-5 minutes
- Live data indicator in UI
- Auto-refresh reports every 30 seconds

### ✅ **API Integration:**
- CoinGecko for crypto prices
- Twelve Data for stock prices
- Rate limiting and caching
- Error handling and fallbacks

### ✅ **Report Automation:**
- Live portfolio values
- Real-time P/L calculations
- Dynamic holdings data
- Live performance metrics

## 🚀 **Testing the Setup**

1. **Start Backend:**
   ```bash
   cd backend && npm run dev
   ```

2. **Start Frontend:**
   ```bash
   cd frontend && npm run dev
   ```

3. **Check Live Data:**
   - Look for "Live Data" indicator in reports
   - Watch prices update automatically
   - Check browser console for socket messages

## 🔧 **Troubleshooting**

### **If you see "❌ Missing Twelve Data API key!":**
- Make sure you've added the API key to `.env`
- Restart the backend after adding the key

### **If live data indicator shows "Offline":**
- Check if backend is running
- Verify socket connection in browser console
- Check CORS settings

### **If prices aren't updating:**
- Check API key limits
- Verify symbols are supported
- Check network connectivity

## 📈 **Expected Results**

Once set up, you should see:
- ✅ No more "Missing API key" errors
- ✅ Live data indicator showing "Live Data"
- ✅ Prices updating automatically
- ✅ Reports refreshing with live data
- ✅ Real-time P/L calculations

Your reports will now have **fully automated live data** just like professional trading platforms! 🎉
