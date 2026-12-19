import API from '../api/axios';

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

// Gợi ý địa chỉ trực tiếp từ Google Maps (Places Autocomplete) qua Backend
export const fetchGoogleAddressSuggestions = async (input) => {
  const clean = String(input || '').trim();
  if (clean.length < 2) return [];
  try {
    const res = await API.get('/api/shipping/autocomplete', {
      params: { input: clean }
    });
    return res.data?.success ? res.data.predictions || [] : [];
  } catch (err) {
    console.warn('Google Places Autocomplete lỗi:', err?.message);
    return [];
  }
};

// Tính khoảng cách đường bộ & phí ship trực tiếp từ Google Maps (Distance Matrix) qua Backend
export const calculateShippingGoogleMaps = async ({ city, ward, street, fullAddress }) => {
  const destination =
    fullAddress?.trim() ||
    [street, ward, city].map((s) => String(s || '').trim()).filter(Boolean).join(', ');

  if (!destination) {
    return { ready: false, distanceKm: 0, fee: 0, source: 'none' };
  }

  try {
    const res = await API.post('/api/shipping/distance', { destination });
    if (res.data?.success && res.data?.data) {
      return {
        ready: true,
        distanceKm: res.data.data.distanceKm,
        distanceText: res.data.data.distanceText,
        durationText: res.data.data.durationText,
        fee: res.data.data.fee,
        source: 'google_maps'
      };
    }
  } catch (err) {
    console.warn('Google Distance Matrix lỗi, dùng ước tính dự phòng:', err?.message);
  }

  return {
    ...estimateShippingFromStore({ city, ward, street }),
    source: 'fallback'
  };
};

// --- DỮ LIỆU DỰ PHÒNG (dùng khi chưa có GOOGLE_MAPS_API_KEY hoặc mất mạng) ---
export const VIETNAM_CITIES = [
  { name: 'TP. Hồ Chí Minh', aliases: 'tphcm, hcm, sai gon, saigon' },
  { name: 'Hà Nội', aliases: 'hn, ha noi, thu do' },
  { name: 'Đà Nẵng', aliases: 'dn, da nang' },
  { name: 'Cần Thơ', aliases: 'ct, can tho' },
  { name: 'Hải Phòng', aliases: 'hp, hai phong' },
  { name: 'Bình Dương', aliases: 'bd, thu dau mot, di an, thuan an' },
  { name: 'Đồng Nai', aliases: 'bien hoa, long thanh, dong nai' },
  { name: 'Bà Rịa - Vũng Tàu', aliases: 'brvt, vung tau, ba ria' },
  { name: 'Khánh Hòa', aliases: 'nha trang, cam ranh, khanh hoa' },
  { name: 'Lâm Đồng', aliases: 'da lat, bao loc, lam dong' },
  { name: 'Thừa Thiên Huế', aliases: 'hue, thua thien hue' },
  { name: 'An Giang', aliases: 'long xuyen, chau doc, an giang' },
  { name: 'Bắc Giang', aliases: 'bac giang' },
  { name: 'Bắc Kạn', aliases: 'bac kan' },
  { name: 'Bạc Liêu', aliases: 'bac lieu' },
  { name: 'Bắc Ninh', aliases: 'tu son, bac ninh' },
  { name: 'Bến Tre', aliases: 'ben tre' },
  { name: 'Bình Định', aliases: 'quy nhon, binh dinh' },
  { name: 'Bình Phước', aliases: 'dong xoai, binh phuoc' },
  { name: 'Bình Thuận', aliases: 'phan thiet, binh thuan' },
  { name: 'Cà Mau', aliases: 'ca mau' },
  { name: 'Cao Bằng', aliases: 'cao bang' },
  { name: 'Đắk Lắk', aliases: 'buon ma thuot, dak lak' },
  { name: 'Đắk Nông', aliases: 'gia nghia, dak nong' },
  { name: 'Điện Biên', aliases: 'dien bien phu, dien bien' },
  { name: 'Đồng Tháp', aliases: 'cao lanh, sa dec, dong thap' },
  { name: 'Gia Lai', aliases: 'pleiku, gia lai' },
  { name: 'Hà Giang', aliases: 'ha giang' },
  { name: 'Hà Nam', aliases: 'phu ly, ha nam' },
  { name: 'Hà Tĩnh', aliases: 'ha tinh' },
  { name: 'Hải Dương', aliases: 'hai duong' },
  { name: 'Hậu Giang', aliases: 'vi thanh, hau giang' },
  { name: 'Hòa Bình', aliases: 'hoa binh' },
  { name: 'Hưng Yên', aliases: 'hung yen' },
  { name: 'Kiên Giang', aliases: 'rach gia, phu quoc, kien giang' },
  { name: 'Kon Tum', aliases: 'kon tum' },
  { name: 'Lai Châu', aliases: 'lai chau' },
  { name: 'Lạng Sơn', aliases: 'lang son' },
  { name: 'Lào Cai', aliases: 'sapa, lao cai' },
  { name: 'Long An', aliases: 'tan an, ben luc, duc hoa, long an' },
  { name: 'Nam Định', aliases: 'nam dinh' },
  { name: 'Nghệ An', aliases: 'vinh, nghe an' },
  { name: 'Ninh Bình', aliases: 'ninh binh, tam diep' },
  { name: 'Ninh Thuận', aliases: 'phan rang, ninh thuan' },
  { name: 'Phú Thọ', aliases: 'viet tri, phu tho' },
  { name: 'Phú Yên', aliases: 'tuy hoa, phu yen' },
  { name: 'Quảng Bình', aliases: 'dong hoi, quang binh' },
  { name: 'Quảng Nam', aliases: 'tam ky, hoi an, quang nam' },
  { name: 'Quảng Ngãi', aliases: 'quang ngai' },
  { name: 'Quảng Ninh', aliases: 'ha long, cam pha, mong cai, quang ninh' },
  { name: 'Quảng Trị', aliases: 'dong ha, quang tri' },
  { name: 'Sóc Trăng', aliases: 'soc trang' },
  { name: 'Sơn La', aliases: 'son la' },
  { name: 'Tây Ninh', aliases: 'tay ninh, trang bang' },
  { name: 'Thái Bình', aliases: 'thai binh' },
  { name: 'Thái Nguyên', aliases: 'thai nguyen' },
  { name: 'Thanh Hóa', aliases: 'thanh hoa, sam son' },
  { name: 'Tiền Giang', aliases: 'my tho, tien giang' },
  { name: 'Trà Vinh', aliases: 'tra vinh' },
  { name: 'Tuyên Quang', aliases: 'tuyen quang' },
  { name: 'Vĩnh Long', aliases: 'vinh long' },
  { name: 'Vĩnh Phúc', aliases: 'vinh yen, phuc yen, vinh phuc' },
  { name: 'Yên Bái', aliases: 'yen bai' }
];

export const WARDS_BY_CITY = {
  'tp. ho chi minh': [
    'Phường Bến Nghé',
    'Phường Bến Thành',
    'Phường Cầu Kho',
    'Phường Cầu Ông Lãnh',
    'Phường Cô Giang',
    'Phường Đa Kao',
    'Phường Nguyễn Cư Trinh',
    'Phường Nguyễn Thái Bình',
    'Phường Phạm Ngũ Lão',
    'Phường Tân Định',
    'Phường Võ Thị Sáu',
    'Phường Chánh Hưng',
    'Phường Hưng Phú',
    'Phường Bình Đông',
    'Phường Xóm Củi',
    'Phường Phú Định',
    'Phường Rạch Ông',
    'Phường Bình Hưng',
    'Phường Tân Phong',
    'Phường Tân Phú',
    'Phường Tân Quy',
    'Phường Tân Kiểng',
    'Phường Tân Thuận Đông',
    'Phường Tân Thuận Tây',
    'Phường Phú Mỹ',
    'Phường Phú Thuận',
    'Phường Thảo Điền',
    'Phường An Phú',
    'Phường An Khánh',
    'Phường Bình Thọ',
    'Phường Linh Chiểu',
    'Phường Linh Trung',
    'Phường Hiệp Bình Chánh',
    'Phường Bảy Hiền',
    'Phường Tân Sơn Nhì',
    'Phường Phú Thọ Hòa',
    'Phường Hạnh Thông',
    'Phường An Hội Đông',
    'Phường Gia Định',
    'Phường Bình Thạnh',
    'Phường Thạnh Mỹ Tây',
    'Phường Diên Hồng',
    'Phường Vườn Lài',
    'Phường Hòa Hưng',
    'Phường Bình Tiên',
    'Phường Bình Tây',
    'Phường An Lạc',
    'Phường Bình Trị Đông',
    'Xã Bình Hưng',
    'Xã Nhà Bè',
    'Xã Hóc Môn',
    'Xã Củ Chi'
  ],
  'ha noi': [
    'Phường Hàng Bài',
    'Phường Tràng Tiền',
    'Phường Hoàn Kiếm',
    'Phường Cửa Nam',
    'Phường Ba Đình',
    'Phường Ngọc Hà',
    'Phường Giảng Võ',
    'Phường Điện Biên',
    'Phường Đống Đa',
    'Phường Láng Hạ',
    'Phường Ô Chợ Dừa',
    'Phường Văn Miếu - Quốc Tử Giám',
    'Phường Hai Bà Trưng',
    'Phường Bạch Mai',
    'Phường Vĩnh Tuy',
    'Phường Cầu Giấy',
    'Phường Dịch Vọng',
    'Phường Trung Hòa',
    'Phường Nghĩa Đô',
    'Phường Yên Hòa',
    'Phường Thanh Xuân',
    'Phường Khương Đình',
    'Phường Phương Liệt',
    'Phường Tây Hồ',
    'Phường Phú Thượng',
    'Phường Từ Liêm',
    'Phường Mỹ Đình 1',
    'Phường Mỹ Đình 2',
    'Phường Hà Đông',
    'Phường Mỗ Lao',
    'Phường Long Biên',
    'Phường Bồ Đề',
    'Phường Hoàng Mai',
    'Phường Định Công',
    'Xã Đông Anh',
    'Xã Gia Lâm',
    'Xã Thanh Trì'
  ],
  'da nang': [
    'Phường Hải Châu',
    'Phường Thạch Thang',
    'Phường Hòa Cường',
    'Phường Thanh Khê',
    'Phường An Khê',
    'Phường An Hải',
    'Phường Sơn Trà',
    'Phường Ngũ Hành Sơn',
    'Phường Mỹ An',
    'Phường Cẩm Lệ',
    'Phường Hòa Xuân',
    'Phường Liên Chiểu',
    'Phường Hòa Khánh',
    'Xã Hòa Vang'
  ],
  'can tho': [
    'Phường Ninh Kiều',
    'Phường Cái Khế',
    'Phường Tân An',
    'Phường An Bình',
    'Phường Bình Thủy',
    'Phường Cái Răng',
    'Phường Ô Môn',
    'Phường Thốt Nốt'
  ],
  'hai phong': [
    'Phường Hồng Bàng',
    'Phường Ngô Quyền',
    'Phường Lê Chân',
    'Phường Hải An',
    'Phường Kiến An',
    'Phường Đồ Sơn',
    'Phường Dương Kinh'
  ],
  'binh duong': [
    'Phường Phú Cường',
    'Phường Chánh Nghĩa',
    'Phường Hiệp Thành',
    'Phường Phú Lợi',
    'Phường Dĩ An',
    'Phường Đông Hòa',
    'Phường Lái Thiêu',
    'Phường Thuận Giao',
    'Phường An Phú'
  ],
  'dong nai': [
    'Phường Trấn Biên',
    'Phường Tam Hiệp',
    'Phường Tân Phong',
    'Phường Long Bình',
    'Phường Hố Nai',
    'Phường Trảng Dài',
    'Xã Long Thành'
  ]
};

export const COMMON_WARDS = [
  'Phường 1',
  'Phường 2',
  'Phường 3',
  'Phường 4',
  'Phường 5',
  'Phường 6',
  'Phường 7',
  'Phường 8',
  'Phường 9',
  'Phường 10',
  'Phường Tân Hưng',
  'Phường Tân Phú',
  'Phường Bình An',
  'Phường Trung Tâm',
  'Xã Tân Phú',
  'Xã Bình An',
  'Thị trấn Long Thành'
];

export const STREETS_BY_CITY = {
  'tp. ho chi minh': [
    'Đường Cao Lỗ',
    'Đường Phạm Thế Hiển',
    'Đường Tạ Quang Bửu',
    'Đường Dương Bá Trạc',
    'Đường Hưng Phú',
    'Đường Ba Đình',
    'Đường Âu Dương Lân',
    'Đường Nguyễn Thị Tần',
    'Đường Dạ Nam',
    'Đường Bùi Minh Trực',
    'Đường Quốc lộ 50',
    'Đường Nguyễn Huệ',
    'Đường Lê Lợi',
    'Đường Đồng Khởi',
    'Đường Hai Bà Trưng',
    'Đường Pasteur',
    'Đường Nam Kỳ Khởi Nghĩa',
    'Đường Lê Thánh Tôn',
    'Đường Nguyễn Thị Minh Khai',
    'Đường Võ Văn Tần',
    'Đường Cách Mạng Tháng 8',
    'Đường Điện Biên Phủ',
    'Đường Trần Hưng Đạo',
    'Đường Nguyễn Trãi',
    'Đường Hùng Vương',
    'Đường An Dương Vương',
    'Đường Ba Tháng Hai',
    'Đường Lý Thường Kiệt',
    'Đường Sư Vạn Hạnh',
    'Đường Tô Hiến Thành',
    'Đường Lê Văn Sỹ',
    'Đường Hoàng Văn Thụ',
    'Đường Cộng Hòa',
    'Đường Trường Chinh',
    'Đường Phan Xích Long',
    'Đường Xô Viết Nghệ Tĩnh',
    'Đường Phạm Văn Đồng',
    'Đường Kha Vạn Cân',
    'Đường Thảo Điền',
    'Đường Nguyễn Văn Linh',
    'Đường Nguyễn Hữu Thọ',
    'Đường Huỳnh Tấn Phát',
    'Đường Nguyễn Thị Thập',
    'Đường Lạc Long Quân',
    'Đường Âu Cơ',
    'Đường Quang Trung',
    'Đường Phan Văn Trị',
    'Đường Tên Lửa',
    'Đường Kinh Dương Vương'
  ],
  'ha noi': [
    'Đường Tràng Tiền',
    'Đường Hàng Bài',
    'Đường Phố Huế',
    'Đường Bà Triệu',
    'Đường Lý Thường Kiệt',
    'Đường Hai Bà Trưng',
    'Đường Trần Hưng Đạo',
    'Đường Kim Mã',
    'Đường Nguyễn Chí Thanh',
    'Đường Láng Hạ',
    'Đường Thái Hà',
    'Đường Chùa Bộc',
    'Đường Tây Sơn',
    'Đường Nguyễn Trãi',
    'Đường Lê Văn Lương',
    'Đường Trần Duy Hưng',
    'Đường Xuân Thủy',
    'Đường Cầu Giấy',
    'Đường Hoàng Quốc Việt',
    'Đường Phạm Hùng',
    'Đường Giải Phóng',
    'Đường Minh Khai',
    'Đường Bạch Mai',
    'Đường Xã Đàn',
    'Đường Láng',
    'Đường Võ Chí Công',
    'Đường Nguyễn Văn Cừ'
  ],
  'da nang': [
    'Đường Bạch Đằng',
    'Đường Trần Phú',
    'Đường Lê Duẩn',
    'Đường Nguyễn Văn Linh',
    'Đường Hùng Vương',
    'Đường Phan Châu Trinh',
    'Đường Võ Nguyên Giáp',
    'Đường Phạm Văn Đồng',
    'Đường Điện Biên Phủ',
    'Đường Ngô Quyền',
    'Đường Tôn Đức Thắng',
    'Đường 2 Tháng 9'
  ]
};

export const COMMON_STREETS = [
  'Đường Trần Hưng Đạo',
  'Đường Nguyễn Huệ',
  'Đường Lê Lợi',
  'Đường Hùng Vương',
  'Đường Nguyễn Trãi',
  'Đường Lý Thường Kiệt',
  'Đường Hai Bà Trưng',
  'Đường Quang Trung',
  'Đường Phan Chu Trinh',
  'Đường Điện Biên Phủ',
  'Đường Cách Mạng Tháng 8',
  'Đường Nguyễn Văn Linh'
];

const STREET_COORDS = {
  'cao lo': { lat: 10.738, lng: 106.6778, city: 'tp. ho chi minh' },
  'ta quang buu': { lat: 10.7398, lng: 106.6732, city: 'tp. ho chi minh' },
  'pham the hien': { lat: 10.7425, lng: 106.6745, city: 'tp. ho chi minh' },
  'duong ba trac': { lat: 10.7448, lng: 106.6852, city: 'tp. ho chi minh' },
  'hung phu': { lat: 10.7465, lng: 106.6675, city: 'tp. ho chi minh' },
  'ba dinh': { lat: 10.7485, lng: 106.6678, city: 'tp. ho chi minh' },
  'au duong lan': { lat: 10.745, lng: 106.6818, city: 'tp. ho chi minh' },
  'nguyen thi tan': { lat: 10.7475, lng: 106.6795, city: 'tp. ho chi minh' },
  'da nam': { lat: 10.7472, lng: 106.6768, city: 'tp. ho chi minh' },
  'bui minh truc': { lat: 10.7395, lng: 106.6625, city: 'tp. ho chi minh' },
  'quoc lo 50': { lat: 10.7335, lng: 106.659, city: 'tp. ho chi minh' },
  'nguyen van linh': { lat: 10.7285, lng: 106.7055, city: 'tp. ho chi minh' },
  'nguyen huu tho': { lat: 10.725, lng: 106.7015, city: 'tp. ho chi minh' },
  'nguyen thi thap': { lat: 10.7405, lng: 106.712, city: 'tp. ho chi minh' },
  'huynh tan phat': { lat: 10.7365, lng: 106.731, city: 'tp. ho chi minh' },
  'nguyen hue': { lat: 10.7745, lng: 106.7035, city: 'tp. ho chi minh' },
  'le loi': { lat: 10.7735, lng: 106.7, city: 'tp. ho chi minh' },
  'dong khoi': { lat: 10.7768, lng: 106.7025, city: 'tp. ho chi minh' },
  'hai ba trung': { lat: 10.783, lng: 106.6975, city: 'tp. ho chi minh' },
  'pasteur': { lat: 10.78, lng: 106.696, city: 'tp. ho chi minh' },
  'nam ky khoi nghia': { lat: 10.7825, lng: 106.6915, city: 'tp. ho chi minh' },
  'le thanh ton': { lat: 10.776, lng: 106.7005, city: 'tp. ho chi minh' },
  'nguyen thi minh khai': { lat: 10.7765, lng: 106.692, city: 'tp. ho chi minh' },
  'vo van tan': { lat: 10.7755, lng: 106.6885, city: 'tp. ho chi minh' },
  'cach mang thang 8': { lat: 10.7795, lng: 106.6815, city: 'tp. ho chi minh' },
  'dien bien phu': { lat: 10.789, lng: 106.6965, city: 'tp. ho chi minh' },
  'tran hung dao': { lat: 10.758, lng: 106.6835, city: 'tp. ho chi minh' },
  'nguyen trai': { lat: 10.7565, lng: 106.678, city: 'tp. ho chi minh' },
  'hung vuong': { lat: 10.7575, lng: 106.6685, city: 'tp. ho chi minh' },
  'an duong vuong': { lat: 10.759, lng: 106.6765, city: 'tp. ho chi minh' },
  'ba thang hai': { lat: 10.7685, lng: 106.6665, city: 'tp. ho chi minh' },
  'ly thuong kiet': { lat: 10.77, lng: 106.657, city: 'tp. ho chi minh' },
  'su van hanh': { lat: 10.772, lng: 106.6685, city: 'tp. ho chi minh' },
  'to hien thanh': { lat: 10.775, lng: 106.6635, city: 'tp. ho chi minh' },
  'le van sy': { lat: 10.7915, lng: 106.6745, city: 'tp. ho chi minh' },
  'hoang van thu': { lat: 10.7995, lng: 106.665, city: 'tp. ho chi minh' },
  'cong hoa': { lat: 10.8025, lng: 106.647, city: 'tp. ho chi minh' },
  'truong chinh': { lat: 10.8075, lng: 106.6345, city: 'tp. ho chi minh' },
  'phan xich long': { lat: 10.7975, lng: 106.6895, city: 'tp. ho chi minh' },
  'xo viet nghe tinh': { lat: 10.802, lng: 106.712, city: 'tp. ho chi minh' },
  'pham van dong': { lat: 10.8245, lng: 106.713, city: 'tp. ho chi minh' },
  'kha van can': { lat: 10.8485, lng: 106.758, city: 'tp. ho chi minh' },
  'thao dien': { lat: 10.804, lng: 106.735, city: 'tp. ho chi minh' },
  'lac long quan': { lat: 10.7765, lng: 106.6455, city: 'tp. ho chi minh' },
  'au co': { lat: 10.7855, lng: 106.643, city: 'tp. ho chi minh' },
  'quang trung': { lat: 10.8355, lng: 106.6625, city: 'tp. ho chi minh' },
  'phan van tri': { lat: 10.8275, lng: 106.685, city: 'tp. ho chi minh' },
  'ten lua': { lat: 10.7445, lng: 106.6125, city: 'tp. ho chi minh' },
  'kinh duong vuong': { lat: 10.741, lng: 106.6205, city: 'tp. ho chi minh' },
  'trang tien': { lat: 21.0245, lng: 105.855, city: 'ha noi' },
  'pho hue': { lat: 21.0135, lng: 105.8515, city: 'ha noi' },
  'kim ma': { lat: 21.0315, lng: 105.8185, city: 'ha noi' },
  'cau giay': { lat: 21.0335, lng: 105.798, city: 'ha noi' },
  'xuan thuy': { lat: 21.0365, lng: 105.786, city: 'ha noi' },
  'bach dang': { lat: 16.068, lng: 108.2245, city: 'da nang' },
  'vo nguyen giap': { lat: 16.058, lng: 108.247, city: 'da nang' }
};

const WARD_COORDS = {
  'chanh hung': { lat: 10.7385, lng: 106.678 },
  'hung phu': { lat: 10.7465, lng: 106.6685 },
  'binh dong': { lat: 10.736, lng: 106.655 },
  'xom cui': { lat: 10.749, lng: 106.664 },
  'phu dinh': { lat: 10.728, lng: 106.632 },
  'rach ong': { lat: 10.7435, lng: 106.685 },
  'ben nghe': { lat: 10.777, lng: 106.704 },
  'ben thanh': { lat: 10.772, lng: 106.698 },
  'da kao': { lat: 10.789, lng: 106.698 },
  'tan dinh': { lat: 10.791, lng: 106.691 },
  'vo thi sau': { lat: 10.782, lng: 106.688 },
  'tan phong': { lat: 10.73, lng: 106.709 },
  'tan phu': { lat: 10.73, lng: 106.726 },
  'tan quy': { lat: 10.741, lng: 106.712 },
  'phu my': { lat: 10.713, lng: 106.737 },
  'thao dien': { lat: 10.804, lng: 106.735 },
  'an phu': { lat: 10.799, lng: 106.752 },
  'linh trung': { lat: 10.865, lng: 106.774 },
  'gia dinh': { lat: 10.802, lng: 106.699 },
  'binh thanh': { lat: 10.81, lng: 106.709 },
  'an lac': { lat: 10.738, lng: 106.612 },
  'binh hung': { lat: 10.726, lng: 106.678 },
  'nha be': { lat: 10.695, lng: 106.735 },
  'hoc mon': { lat: 10.885, lng: 106.593 },
  'cu chi': { lat: 10.973, lng: 106.494 }
};

const CITY_COORDS = {
  'tp. ho chi minh': { lat: 10.7769, lng: 106.7009 },
  'binh duong': { lat: 10.9805, lng: 106.6519 },
  'dong nai': { lat: 10.9465, lng: 106.8235 },
  'long an': { lat: 10.5359, lng: 106.4055 },
  'ba ria - vung tau': { lat: 10.4114, lng: 107.1362 },
  'tay ninh': { lat: 11.31, lng: 106.0983 },
  'tien giang': { lat: 10.3601, lng: 106.36 },
  'ben tre': { lat: 10.2434, lng: 106.3756 },
  'can tho': { lat: 10.0452, lng: 105.7469 },
  'lam dong': { lat: 11.9404, lng: 108.4583 },
  'khanh hoa': { lat: 12.2388, lng: 109.1967 },
  'da nang': { lat: 16.0544, lng: 108.2022 },
  'thua thien hue': { lat: 16.4637, lng: 107.5909 },
  'hai phong': { lat: 20.8449, lng: 106.6881 },
  'ha noi': { lat: 21.0285, lng: 105.8542 }
};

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

const stripAddressPrefixes = (val) =>
  normalizeSearchText(val)
    .replace(/^(duong|pho|phuong|xa|thi tran|quan|huyen|tp\.?|tinh)\s+/g, '')
    .trim();

export const estimateShippingFromStore = ({ city, ward, street }) => {
  const normStreet = stripAddressPrefixes(street);
  const normWard = stripAddressPrefixes(ward);
  const normCity = normalizeSearchText(city);

  if (!normStreet && !normWard && !normCity) {
    return { ready: false, distanceKm: 0, fee: 0 };
  }

  let matchedCityKey = Object.keys(CITY_COORDS).find(
    (k) => normCity && (normCity.includes(k) || k.includes(normCity))
  );

  if (!matchedCityKey && normCity) {
    const cityObj = VIETNAM_CITIES.find(
      (c) =>
        normalizeSearchText(c.name) === normCity ||
        c.aliases.split(',').some((a) => normalizeSearchText(a) === normCity)
    );
    if (cityObj) {
      const k = normalizeSearchText(cityObj.name);
      if (CITY_COORDS[k]) matchedCityKey = k;
    }
  }

  let coords = null;

  if (normStreet) {
    const streetKey = Object.keys(STREET_COORDS).find((k) => {
      const entry = STREET_COORDS[k];
      if (matchedCityKey && entry.city !== matchedCityKey) return false;
      return normStreet.includes(k) || k.includes(normStreet);
    });
    if (streetKey) coords = STREET_COORDS[streetKey];
  }

  if (!coords && normWard && (!matchedCityKey || matchedCityKey === 'tp. ho chi minh')) {
    const wardKey = Object.keys(WARD_COORDS).find(
      (k) => normWard.includes(k) || k.includes(normWard)
    );
    if (wardKey) coords = WARD_COORDS[wardKey];
  }

  if (!coords && matchedCityKey) {
    coords = CITY_COORDS[matchedCityKey];
  }

  let roadKm;
  if (coords) {
    const straightKm = haversineKm(STORE_ORIGIN.lat, STORE_ORIGIN.lng, coords.lat, coords.lng);
    roadKm = straightKm * 1.28;
  } else {
    const basis = normStreet || normWard || normCity;
    const hash = Array.from(basis).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    roadKm = normCity && !normCity.includes('ho chi minh') && !normCity.includes('hcm')
      ? 18 + (hash % 20)
      : 3 + (hash % 8);
  }

  const roundedKm = Math.max(1, Math.round(roadKm));
  return {
    ready: Boolean(normStreet),
    distanceKm: roundedKm,
    fee: roundedKm * SHIPPING_RATE_PER_KM
  };
};