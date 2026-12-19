const express = require('express');
const router = express.Router();

const STORE_ORIGIN = '180 Cao Lỗ, Phường Chánh Hưng, TP. Hồ Chí Minh';
const SHIPPING_RATE_PER_KM = 10000;

// Gợi ý địa chỉ từ Google Places Autocomplete
router.get('/autocomplete', async (req, res) => {
  const input = String(req.query.input || '').trim();
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!input) {
    return res.json({ success: true, predictions: [] });
  }
  if (!apiKey) {
    return res.status(500).json({
      success: false,
      message: 'Chưa cấu hình GOOGLE_MAPS_API_KEY trên backend.'
    });
  }

  try {
    const url =
      `https://maps.googleapis.com/maps/api/place/autocomplete/json` +
      `?input=${encodeURIComponent(input)}` +
      `&components=country:vn` +
      `&language=vi` +
      `&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      return res.status(400).json({
        success: false,
        message: data.error_message || `Lỗi Google Places: ${data.status}`
      });
    }

    const predictions = (data.predictions || []).map((p) => ({
      placeId: p.place_id,
      description: p.description,
      mainText: p.structured_formatting?.main_text || p.description,
      secondaryText: p.structured_formatting?.secondary_text || ''
    }));

    return res.json({ success: true, predictions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// Tính khoảng cách đường bộ & phí ship từ Google Distance Matrix
router.post('/distance', async (req, res) => {
  const { destination } = req.body;
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!destination || !String(destination).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng cung cấp địa chỉ giao hàng.'
    });
  }
  if (!apiKey) {
    return res.status(500).json({
      success: false,
      message: 'Chưa cấu hình GOOGLE_MAPS_API_KEY trên backend.'
    });
  }

  try {
    const url =
      `https://maps.googleapis.com/maps/api/distancematrix/json` +
      `?origins=${encodeURIComponent(STORE_ORIGIN)}` +
      `&destinations=${encodeURIComponent(String(destination).trim())}` +
      `&mode=driving` +
      `&language=vi` +
      `&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    const element = data.rows?.[0]?.elements?.[0];
    if (data.status !== 'OK' || !element || element.status !== 'OK') {
      return res.status(400).json({
        success: false,
        message: data.error_message || 'Không tìm thấy lộ trình từ Google Maps.'
      });
    }

    const distanceMeters = element.distance.value;
    const distanceKm = Math.max(1, Math.round(distanceMeters / 1000));
    const fee = distanceKm * SHIPPING_RATE_PER_KM;

    return res.json({
      success: true,
      data: {
        origin: data.origin_addresses?.[0] || STORE_ORIGIN,
        destination: data.destination_addresses?.[0] || destination,
        distanceText: element.distance.text,
        durationText: element.duration?.text || '',
        distanceKm,
        fee
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;