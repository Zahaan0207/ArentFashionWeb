export const STORE_ORIGIN = {
  address: '180 Cao Lỗ, Phường Chánh Hưng, TP. Hồ Chí Minh',
  lat: 10.738,
  lng: 106.6778
};

export const SHIPPING_RATE_PER_KM = 10000;

export const normalizeSearchText = (text) =>
  String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

export const VIETNAM_BANKS = [
  { code: 'VCB', name: 'Vietcombank', fullName: 'Ngân hàng TMCP Ngoại thương Việt Nam' },
  { code: 'TCB', name: 'Techcombank', fullName: 'Ngân hàng TMCP Kỹ thương Việt Nam' },
  { code: 'MB', name: 'MB Bank', fullName: 'Ngân hàng TMCP Quân đội' },
  { code: 'BIDV', name: 'BIDV', fullName: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam' },
  { code: 'CTG', name: 'VietinBank', fullName: 'Ngân hàng TMCP Công thương Việt Nam' },
  { code: 'ACB', name: 'ACB', fullName: 'Ngân hàng TMCP Á Châu' },
  { code: 'AGR', name: 'Agribank', fullName: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam' },
  { code: 'VPB', name: 'VPBank', fullName: 'Ngân hàng TMCP Việt Nam Thịnh Vượng' },
  { code: 'TPB', name: 'TPBank', fullName: 'Ngân hàng TMCP Tiên Phong' },
  { code: 'STB', name: 'Sacombank', fullName: 'Ngân hàng TMCP Sài Gòn Thương Tín' },
  { code: 'VIB', name: 'VIB', fullName: 'Ngân hàng TMCP Quốc tế Việt Nam' },
  { code: 'HDB', name: 'HDBank', fullName: 'Ngân hàng TMCP Phát triển TP.HCM' },
  { code: 'SHB', name: 'SHB', fullName: 'Ngân hàng TMCP Sài Gòn - Hà Nội' },
  { code: 'MSB', name: 'MSB', fullName: 'Ngân hàng TMCP Hàng Hải Việt Nam' },
  { code: 'OCB', name: 'OCB', fullName: 'Ngân hàng TMCP Phương Đông' },
  { code: 'SEAB', name: 'SeABank', fullName: 'Ngân hàng TMCP Đông Nam Á' },
  { code: 'LPB', name: 'LPBank', fullName: 'Ngân hàng TMCP Lộc Phát Việt Nam' },
  { code: 'EIB', name: 'Eximbank', fullName: 'Ngân hàng TMCP Xuất Nhập khẩu Việt Nam' },
  { code: 'NAB', name: 'Nam A Bank', fullName: 'Ngân hàng TMCP Nam Á' },
  { code: 'ABB', name: 'ABBANK', fullName: 'Ngân hàng TMCP An Bình' },
  { code: 'BAB', name: 'Bac A Bank', fullName: 'Ngân hàng TMCP Bắc Á' },
  { code: 'SCB', name: 'SCB', fullName: 'Ngân hàng TMCP Sài Gòn' },
  { code: 'SHBVN', name: 'Shinhan Bank', fullName: 'Ngân hàng TNHH MTV Shinhan Việt Nam' },
  { code: 'WVN', name: 'Woori Bank', fullName: 'Ngân hàng TNHH MTV Woori Việt Nam' },
  { code: 'CAKE', name: 'Cake by VPBank', fullName: 'Ngân hàng số Cake by VPBank' },
  { code: 'TIMO', name: 'Timo', fullName: 'Ngân hàng số Timo by BVBank' },
  { code: 'MOMO', name: 'Ví MoMo', fullName: 'Ví điện tử MoMo' }
];

// ===== 1. API LẤY ĐỦ TOÀN BỘ TỈNH/THÀNH, QUẬN/HUYỆN, PHƯỜNG/XÃ VIỆT NAM =====
const PROVINCES_API_BASE = 'https://provinces.open-api.vn/api';

let provincesCache = null;

export const fetchAllVietnamProvinces = async () => {
  if (provincesCache) return provincesCache;
  const res = await fetch(`${PROVINCES_API_BASE}/p/`);
  if (!res.ok) throw new Error('Không thể tải danh sách Tỉnh/Thành phố');
  const data = await res.json();
  provincesCache = Array.isArray(data) ? data : [];
  return provincesCache;
};

export const fetchDistrictsByProvince = async (provinceCode) => {
  if (!provinceCode) return [];
  const res = await fetch(`${PROVINCES_API_BASE}/p/${provinceCode}?depth=2`);
  if (!res.ok) throw new Error('Không thể tải danh sách Quận/Huyện');
  const data = await res.json();
  return Array.isArray(data?.districts) ? data.districts : [];
};

export const fetchWardsByDistrict = async (districtCode) => {
  if (!districtCode) return [];
  const res = await fetch(`${PROVINCES_API_BASE}/d/${districtCode}?depth=2`);
  if (!res.ok) throw new Error('Không thể tải danh sách Phường/Xã');
  const data = await res.json();
  return Array.isArray(data?.wards) ? data.wards : [];
};

// Lấy tất cả phường/xã thuộc 1 tỉnh (dùng nếu bạn không muốn hiển thị ô Quận/Huyện)
export const fetchAllWardsByProvince = async (provinceCode) => {
  if (!provinceCode) return [];
  const res = await fetch(`${PROVINCES_API_BASE}/p/${provinceCode}?depth=3`);
  if (!res.ok) throw new Error('Không thể tải danh sách Phường/Xã');
  const data = await res.json();
  const districts = Array.isArray(data?.districts) ? data.districts : [];
  return districts.flatMap((d) =>
    (d.wards || []).map((w) => ({
      code: w.code,
      name: w.name,
      districtName: d.name,
      displayName: `${w.name} (${d.name})`
    }))
  );
};

// ===== 2. TÍNH KHOẢNG CÁCH & PHÍ SHIP BẰNG TỌA ĐỘ THẬT (OPENSTREETMAP NOMINATIM) =====
const haversineKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const geocodeCache = new Map();

export const geocodeVietnamAddress = async ({ street, ward, city }) => {
  const parts = [street, ward, city, 'Việt Nam'].map((p) => String(p || '').trim()).filter(Boolean);
  if (parts.length <= 1) return null;

  const query = parts.join(', ');
  const cacheKey = normalizeSearchText(query);
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=vn&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) return null;

  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) return null;

  const coords = {
    lat: Number(results[0].lat),
    lng: Number(results[0].lon),
    displayName: results[0].display_name
  };
  geocodeCache.set(cacheKey, coords);
  return coords;
};

// Hàm chính (async): tìm tọa độ thật theo tên đường + phường + tỉnh rồi nhân 10.000đ/km
export const calculateShippingFromStore = async ({ city, ward, street }) => {
  const cleanStreet = String(street || '').trim();
  const cleanWard = String(ward || '').trim();
  const cleanCity = String(city || '').trim();

  if (!cleanStreet && !cleanWard && !cleanCity) {
    return { ready: false, distanceKm: 0, fee: 0, foundExact: false };
  }

  let coords = null;
  try {
    // Ưu tiên tìm theo tên đường + phường + tỉnh
    coords = await geocodeVietnamAddress({ street: cleanStreet, ward: cleanWard, city: cleanCity });
    // Nếu không ra thì lùi về tìm theo phường + tỉnh
    if (!coords && cleanWard) {
      coords = await geocodeVietnamAddress({ street: '', ward: cleanWard, city: cleanCity });
    }
    // Nếu vẫn không ra thì lùi về tìm theo tỉnh
    if (!coords && cleanCity) {
      coords = await geocodeVietnamAddress({ street: '', ward: '', city: cleanCity });
    }
  } catch {
    coords = null;
  }

  if (coords) {
    const straightKm = haversineKm(STORE_ORIGIN.lat, STORE_ORIGIN.lng, coords.lat, coords.lng);
    const roadKm = Math.max(1, Math.round(straightKm * 1.28));
    return {
      ready: Boolean(cleanStreet || cleanWard || cleanCity),
      distanceKm: roadKm,
      fee: roadKm * SHIPPING_RATE_PER_KM,
      foundExact: true,
      matchedAddress: coords.displayName
    };
  }

  // Fallback khi mất mạng hoặc API không tìm thấy
  return estimateShippingFromStore({ city: cleanCity, ward: cleanWard, street: cleanStreet });
};

// Fallback ước tính đồng bộ (không cần gọi mạng)
export const estimateShippingFromStore = ({ city, ward, street }) => {
  const normStreet = normalizeSearchText(street);
  const normWard = normalizeSearchText(ward);
  const normCity = normalizeSearchText(city);

  if (!normStreet && !normWard && !normCity) {
    return { ready: false, distanceKm: 0, fee: 0, foundExact: false };
  }

  const basis = normStreet || normWard || normCity;
  const hash = Array.from(basis).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const roadKm =
    normCity && !normCity.includes('ho chi minh') && !normCity.includes('hcm')
      ? 18 + (hash % 20)
      : 3 + (hash % 8);

  const roundedKm = Math.max(1, Math.round(roadKm));
  return {
    ready: Boolean(normStreet || normWard || normCity),
    distanceKm: roundedKm,
    fee: roundedKm * SHIPPING_RATE_PER_KM,
    foundExact: false
  };
};