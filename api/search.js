import axios from 'axios';

const TL_CONFIG = {
  clientId: 'api_connection_c265a_bb3d1bfb15',
  clientSecret: 'XoeaiSexeqLvYrnlIutfRxBFGxsx2Bxt',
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

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const token = await getToken();
    const { checkin, checkout, adults } = req.query;
    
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
    
    res.status(200).json(response.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
}