const express = require('express');
const axios = require('axios');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

const TL_CONFIG = {
  clientId: 'api_connection_c265a_bb3d1bfb15',
  clientSecret: 'XoeaiSexeqLvYrnlIutfRxBFGxsx2Bxt',  // ← вставь сюда
  propertyId: '51481'
};

let tokenCache = { token: null, expires: 0 };

async function getToken() {
  if (tokenCache.token && Date.now() < tokenCache.expires) {
    return tokenCache.token;
  }

  const response = await axios.post(
    'https://partner.tlintegration.com/auth/token',
    `grant_type=client_credentials&client_id=${TL_CONFIG.clientId}&client_secret=${TL_CONFIG.clientSecret}`,
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );

  tokenCache.token = response.data.access_token;
  tokenCache.expires = Date.now() + (response.data.expires_in * 1000);
  return tokenCache.token;
}

app.get('/api/test', async (req, res) => {
  try {
    const token = await getToken();
    res.json({ success: true, token: token.substring(0, 20) + '...' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/hotel', async (req, res) => {
  try {
    const token = await getToken();
    const response = await axios.get(
      `https://partner.tlintegration.com/api/content/v1/properties/${TL_CONFIG.propertyId}`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    res.json({ success: true, name: response.data.name });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ПРАВИЛЬНЫЙ ПОИСК ЦЕН ИЗ ДОКУМЕНТАЦИИ
app.get('/api/search', async (req, res) => {
  try {
    const token = await getToken();
    const { checkin, checkout, adults } = req.query;
    
    console.log('Ищем цены:', { checkin, checkout, adults });
    
    const response = await axios.get(
      `https://partner.tlintegration.com/api/search/v1/properties/${TL_CONFIG.propertyId}/room-stays`,
      {
        params: {
          arrivalDate: checkin,
          departureDate: checkout,
          adults: parseInt(adults),
          includeExtraStays: false,
          includeExtraServices: false
        },
        headers: { 'Authorization': `Bearer ${token}` }
      }
    );
    
    res.json(response.data);
  } catch (error) {
    console.error('Ошибка поиска:', error.response?.data || error.message);
    res.status(500).json({ 
      error: error.response?.data || error.message 
    });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен`);
  console.log(`📝 Тест: http://localhost:3000/api/test`);
  console.log(`🏨 Отель: http://localhost:3000/api/hotel`);
  console.log(`🔍 Поиск: http://localhost:3000/api/search?checkin=2024-06-01&checkout=2024-06-03&adults=2`);
});