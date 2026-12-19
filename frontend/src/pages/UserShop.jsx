import { useState, useEffect, useRef, useCallback } from 'react';
import API from '../api/axios';
import BackButton from '../components/BackButton';
import logoImg from '../../Pictures/logo.png';
import sampleDressImg from '../../Pictures/DDCAK.jpg';
import heroCardImg from '../assets/figma/hero-card.png';
import floralTlImg from '../assets/figma/floral-tl.png';
import floralBrImg from '../assets/figma/floral-br.png';
import floralDividerImg from '../assets/figma/floral-divider.png';
import catCrownImg from '../../Pictures/vương miện danh mục.png';
import catDressImg from '../../Pictures/trang phục danh mục.png';
import catJewelryImg from '../../Pictures/trang sức danh mục.png';
import catHairCombImg from '../../Pictures/cài tóc danh mục.png';
import catClutchImg from '../../Pictures/ví cầm tay.png';
import catShoesImg from '../../Pictures/giày danh mục.png';
import catFanImg from '../../Pictures/quạt danh mục.png';
import { CategoryPageView } from './categories';
import {
  VIETNAM_BANKS,
  VIETNAM_CITIES,
  WARDS_BY_CITY,
  COMMON_WARDS,
  STREETS_BY_CITY,
  COMMON_STREETS,
  normalizeSearchText,
  estimateShippingFromStore
} from '../data/vietnamOptions';

const DRESS_CATEGORIES = ['Tất cả', 'Trang phục'];
const ACCESSORY_CATEGORIES = ['Vương miện', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const JEWELRY_MATCHES = ['trang sức', 'dây chuyền', 'bông tai', 'lắc'];
const CATEGORY_TABS = ['Tất cả', 'Vương miện', 'Trang phục', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const SIZE_OPTIONS = ['S', 'M', 'L'];
const SHOE_SIZE_OPTIONS = ['35', '36', '37', '38', '39'];
const PHONE_REGEX = /^0\d{9}$/;
const MIN_REDEEM_POINTS = 1000;
const LOYALTY_NOTE_REGEX = /\[Dùng\s+(\d+)\s+điểm tín nhiệm:/i;

const parseSpentPointsFromNote = (note) => {
  const match = String(note || '').match(LOYALTY_NOTE_REGEX);
  return match ? Number(match[1]) || 0 : 0;
};

const formatPointsAsDiscountLabel = (points) => {
  const safe = Math.max(0, Math.floor(Number(points) || 0));
  if (safe < 1000) {
    return `0.${String(safe).padStart(3, '0')}đ`;
  }
  return `${safe.toLocaleString('vi-VN')}đ`;
};

// Thông tin chuyển khoản VietQR Techcombank
const BANK_INFO = {
  bankCode: 'TCB',
  bankName: 'Techcombank',
  accountNo: '19075302706019',
  accountNoDisplay: '1907 5302 7060 19',
  accountName: 'ĐINH GIA HÂN',
  accountNameUnsigned: 'DINH GIA HAN'
};

const buildVietQrUrl = (amount, addInfo) => {
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
  const encodedInfo = encodeURIComponent(addInfo || 'Arent Fashion thanh toan');
  const encodedName = encodeURIComponent(BANK_INFO.accountNameUnsigned);
  return `https://img.vietqr.io/image/${BANK_INFO.bankCode}-${BANK_INFO.accountNo}-compact2.png?amount=${safeAmount}&addInfo=${encodedInfo}&accountName=${encodedName}`;
};

const formatDateShort = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const ORDER_TAB_LIST = [
  { key: 'all', label: 'Tất cả' },
  { key: 'ChoXacNhan', label: 'Chờ xác nhận' },
  { key: 'DangGiao', label: 'Đang giao' },
  { key: 'HoanThanh', label: 'Đã hoàn tất' },
  { key: 'DaHuy', label: 'Đã hủy' }
];

const getOrderStatusMeta = (status) => {
  switch (status) {
    case 'ChoXacNhan':
      return { label: 'Chờ xác nhận', color: '#B7791F' };
    case 'DaXacNhan':
      return { label: 'Chờ lấy hàng', color: '#2B6CB0' };
    case 'DangGiao':
      return { label: 'Đang giao', color: '#6B46C1' };
    case 'HoanThanh':
      return { label: 'Đã hoàn tất', color: '#48A868' };
    case 'DaHuy':
      return { label: 'Đã hủy', color: '#E05252' };
    default:
      return { label: status || 'Đang xử lý', color: '#5C4341' };
  }
};

function UserShop({ user, onLogout, onUserUpdate }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [activeView, setActiveView] = useState('home'); // 'home' | 'category' | 'profile' | 'orders'
  const [sortBy, setSortBy] = useState('default');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');

  const [openDropdown, setOpenDropdown] = useState(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [cartItems, setCartItems] = useState([]);

  // Trang chi tiết sản phẩm + gallery 3 ảnh
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isImageZoomed, setIsImageZoomed] = useState(false);
  const [selectedSize, setSelectedSize] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showBuyNowModal, setShowBuyNowModal] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState(user?.fullName || user?.username || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [addrCity, setAddrCity] = useState('');
  const [addrWard, setAddrWard] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrHouseNo, setAddrHouseNo] = useState('');
  const [activeAddrSuggest, setActiveAddrSuggest] = useState(null); // 'city' | 'ward' | 'street' | null
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [useLoyaltyDiscount, setUseLoyaltyDiscount] = useState(false);

  // Modal thông báo Chờ xác nhận đơn
  const [orderNotice, setOrderNotice] = useState(null);

  // State Profile (Thông tin tài khoản)
  const [profileUsername, setProfileUsername] = useState(user?.username || '');
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [editingProfileFields, setEditingProfileFields] = useState({
    username: false,
    fullName: false,
    phone: false,
    address: false
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const profileInputRefs = useRef({});

  // State Đổi mật khẩu
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

  // State Đơn đã đặt
  const [myOrders, setMyOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [activeOrderTab, setActiveOrderTab] = useState('all'); // 'all' | 'ChoXacNhan' | 'DangGiao' | 'HoanThanh' | 'DaHuy'
  const [selectedCancelOrder, setSelectedCancelOrder] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);

  // State Yêu cầu hoàn tiền (cho đơn chuyển khoản đã hủy)
  const [refundOrder, setRefundOrder] = useState(null);
  const [refundBankName, setRefundBankName] = useState('');
  const [showBankSuggestions, setShowBankSuggestions] = useState(false);
  const [refundAccountNo, setRefundAccountNo] = useState('');
  const [refundAccountOwner, setRefundAccountOwner] = useState('');
  const [refundRequestedIds, setRefundRequestedIds] = useState([]);
  const [submittingRefund, setSubmittingRefund] = useState(false);

  const featuredRef = useRef(null);
  const footerRef = useRef(null);

  const fetchProducts = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await API.get('/api/sanpham');
      if (res.data.success) {
        const sortedData = [...res.data.data].sort((a, b) => Number(a.ma_sp) - Number(b.ma_sp));
        setProducts(sortedData);
      }
    } catch (err) {
      setLoadError('Lỗi tải danh sách sản phẩm: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchMyOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await API.get('/api/donhang');
      if (res.data.success) {
        const all = Array.isArray(res.data.data) ? res.data.data : [];
        const mine = user?.id
          ? all.filter(
              (o) =>
                Number(o.ma_kh) === Number(user.id) ||
                (user.username &&
                  String(o.user_khach_hang || '').toLowerCase() === String(user.username).toLowerCase())
            )
          : all;
        mine.sort((a, b) => Number(b.ma_dh) - Number(a.ma_dh));
        setMyOrders(mine);
      }
    } catch (err) {
      console.error('Lỗi tải đơn đã đặt:', err);
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    fetchMyOrders();
  }, [fetchMyOrders]);

  const completedOrders = myOrders.filter((o) => o.trang_thai_dh === 'HoanThanh');
  const completedTotalAmount = completedOrders.reduce(
    (sum, o) => sum + Number(o.tong_thanh_toan || 0),
    0
  );
  const totalEarnedPoints = Math.floor(completedTotalAmount / 1000);
  const totalSpentPoints = myOrders
    .filter((o) => o.trang_thai_dh !== 'DaHuy')
    .reduce((sum, o) => sum + parseSpentPointsFromNote(o.ghi_chu), 0);
  const availableLoyaltyPoints = Math.max(0, totalEarnedPoints - totalSpentPoints);
  const canRedeemLoyalty = availableLoyaltyPoints >= MIN_REDEEM_POINTS;

  const filteredProducts = products.filter((item) => {
    const keyword = searchTerm.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      item.ten_sp?.toLowerCase().includes(keyword) ||
      item.ma_sku?.toLowerCase().includes(keyword) ||
      item.ten_danh_muc?.toLowerCase().includes(keyword) ||
      item.mo_ta_chi_tiet?.toLowerCase().includes(keyword);

    const catName = String(item.ten_danh_muc || '').trim().toLowerCase();
    const selectedLower = selectedCategory.trim().toLowerCase();
    const matchCategory =
      selectedCategory === 'Tất cả'
        ? true
        : selectedLower === 'trang sức'
          ? JEWELRY_MATCHES.includes(catName)
          : catName === selectedLower;

    return matchKeyword && matchCategory;
  });

  const displayedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'price-asc') return Number(a.gia_ban) - Number(b.gia_ban);
    if (sortBy === 'price-desc') return Number(b.gia_ban) - Number(a.gia_ban);
    return Number(a.ma_sp) - Number(b.ma_sp);
  });

  const filteredOrders = myOrders.filter((o) => {
    if (activeOrderTab === 'all') return true;
    if (activeOrderTab === 'ChoXacNhan') return o.trang_thai_dh === 'ChoXacNhan' || o.trang_thai_dh === 'DaXacNhan';
    if (activeOrderTab === 'DangGiao') return o.trang_thai_dh === 'DangGiao';
    if (activeOrderTab === 'HoanThanh') return o.trang_thai_dh === 'HoanThanh';
    if (activeOrderTab === 'DaHuy') return o.trang_thai_dh === 'DaHuy';
    return true;
  });

  const handleGoHome = () => {
    setSelectedProduct(null);
    setActiveView('home');
    setSelectedCategory('Tất cả');
    setSortBy('default');
    setOpenDropdown(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat) => {
    setSelectedProduct(null);
    setSelectedCategory(cat);
    setActiveView('category');
    setSortBy('default');
    setOpenDropdown(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProfile = () => {
    setSelectedProduct(null);
    setActiveView('profile');
    setOpenDropdown(null);
    setProfileUsername(user?.username || '');
    setProfileName(user?.fullName || '');
    setProfilePhone(user?.phone || '');
    setProfileAddress(user?.address || '');
    setEditingProfileFields({
      username: false,
      fullName: false,
      phone: false,
      address: false
    });
    setProfileMsg('');
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordMsg({ type: '', text: '' });
    fetchMyOrders();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnableProfileEdit = (fieldKey) => {
    setProfileMsg('');
    setEditingProfileFields((prev) => ({ ...prev, [fieldKey]: true }));
    setTimeout(() => {
      const inputEl = profileInputRefs.current[fieldKey];
      if (inputEl) {
        inputEl.focus();
        const len = inputEl.value?.length || 0;
        inputEl.setSelectionRange?.(len, len);
      }
    }, 0);
  };

  const handleOpenOrders = (tabKey = 'all') => {
    setSelectedProduct(null);
    setActiveOrderTab(tabKey);
    setActiveView('orders');
    setOpenDropdown(null);
    fetchMyOrders();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isAnyProfileEditing = Object.values(editingProfileFields).some(Boolean);

  const handleSaveProfileInfo = async (e) => {
    e.preventDefault();
    if (!isAnyProfileEditing) {
      return setProfileMsg('Vui lòng bấm biểu tượng cây bút để chỉnh sửa thông tin trước khi lưu!');
    }
    const cleanUsername = profileUsername.trim();
    const cleanName = profileName.trim();
    const cleanPhone = profilePhone.trim();
    const cleanAddress = profileAddress.trim();

    if (!cleanUsername || !cleanName) {
      return setProfileMsg('Tên đăng nhập và Họ và tên không được để trống!');
    }
    if (cleanPhone && !PHONE_REGEX.test(cleanPhone)) {
      return setProfileMsg('Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!');
    }

    setSavingProfile(true);
    setProfileMsg('');
    try {
      let updatedUser = {
        ...user,
        username: cleanUsername,
        fullName: cleanName,
        phone: cleanPhone,
        address: cleanAddress
      };

      if (user?.id) {
        const res = await API.put('/api/auth/profile', {
          userId: user.id,
          username: cleanUsername,
          fullName: cleanName,
          phone: cleanPhone,
          address: cleanAddress
        });
        if (res.data?.user) {
          updatedUser = res.data.user;
        }
      }

      if (onUserUpdate) {
        onUserUpdate(updatedUser);
      }
      setCustomerName(updatedUser.fullName || updatedUser.username || '');
      setCustomerPhone(updatedUser.phone || '');
      setShippingAddress(updatedUser.address || '');
      setEditingProfileFields({
        username: false,
        fullName: false,
        phone: false,
        address: false
      });
      setProfileMsg('Đã lưu thông tin tài khoản!');
    } catch (err) {
      setProfileMsg(err.response?.data?.message || 'Không thể lưu thông tin tài khoản!');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMsg({ type: '', text: '' });

    if (!oldPassword || !newPassword || !confirmNewPassword) {
      return setPasswordMsg({ type: 'error', text: 'Vui lòng nhập đầy đủ các ô mật khẩu!' });
    }
    if (newPassword !== confirmNewPassword) {
      return setPasswordMsg({ type: 'error', text: 'Mật khẩu mới nhập lại chưa khớp!' });
    }

    setChangingPassword(true);
    try {
      const res = await API.put('/api/auth/change-password', {
        userId: user?.id,
        oldPassword,
        newPassword
      });
      if (res.data.success) {
        setPasswordMsg({ type: 'success', text: 'Đổi mật khẩu thành công!' });
        setOldPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      }
    } catch (err) {
      setPasswordMsg({
        type: 'error',
        text: err.response?.data?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại!'
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleCancelOrder = async (order) => {
    if (order.trang_thai_dh !== 'ChoXacNhan') {
      return alert('Chỉ được hủy đơn hàng đang ở trạng thái "Chờ xác nhận"!');
    }
    const isTransfer = String(order.phuong_thuc_tt || '').toLowerCase() === 'chuyển khoản';
    const confirmText = isTransfer
      ? `Bạn có chắc muốn hủy đơn hàng #${order.ma_dh}? Vì đơn này thanh toán chuyển khoản, sau khi hủy bạn có thể bấm "Yêu cầu hoàn tiền".`
      : `Bạn có chắc muốn hủy đơn hàng #${order.ma_dh}?`;
    if (!window.confirm(confirmText)) return;

    setCancellingOrderId(order.ma_dh);
    try {
      await API.put(`/api/donhang/${order.ma_dh}/status`, {
        trang_thai_dh: 'DaHuy'
      });
      await Promise.all([fetchMyOrders(), fetchProducts()]);
      setActiveOrderTab('DaHuy');
      if (isTransfer) {
        setRefundOrder({ ...order, trang_thai_dh: 'DaHuy' });
        setRefundBankName('');
        setShowBankSuggestions(false);
        setRefundAccountNo('');
        setRefundAccountOwner(user?.fullName || '');
      }
    } catch (err) {
      alert('Không thể hủy đơn hàng: ' + (err.response?.data?.message || err.message));
    } finally {
      setCancellingOrderId(null);
    }
  };

  const handleOpenRefundModal = (order) => {
    setRefundOrder(order);
    setRefundBankName('');
    setShowBankSuggestions(false);
    setRefundAccountNo('');
    setRefundAccountOwner(user?.fullName || '');
  };

  const handleSubmitRefundRequest = async (e) => {
    e.preventDefault();
    if (!refundOrder || submittingRefund) return;
    if (!refundBankName.trim() || !refundAccountNo.trim() || !refundAccountOwner.trim()) {
      return alert('Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản!');
    }
    setSubmittingRefund(true);
    try {
      await API.post(`/api/donhang/${refundOrder.ma_dh}/refund-request`, {
        ten_ngan_hang: refundBankName.trim(),
        so_tai_khoan: refundAccountNo.trim(),
        chu_tai_khoan: refundAccountOwner.trim()
      });
      setRefundRequestedIds((prev) =>
        prev.includes(refundOrder.ma_dh) ? prev : [...prev, refundOrder.ma_dh]
      );
      await fetchMyOrders();
      alert(
        `Đã gửi yêu cầu hoàn tiền cho đơn #${refundOrder.ma_dh} (${Number(refundOrder.tong_thanh_toan).toLocaleString('vi-VN')} VND) về ${refundBankName.trim()} - STK ${refundAccountNo.trim()} (${refundAccountOwner.trim()}). Cửa hàng sẽ sớm xử lý!`
      );
      setRefundOrder(null);
    } catch (err) {
      alert('Không thể gửi yêu cầu hoàn tiền: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingRefund(false);
    }
  };

  const isShoeProduct = (item) =>
    String(item?.ten_danh_muc || '').trim().toLowerCase() === 'giày';

  const needsSizeSelection = (item) => {
    const cat = String(item?.ten_danh_muc || '').trim().toLowerCase();
    return cat === 'trang phục' || cat === 'giày';
  };

  const openProductDetail = (item) => {
    setSelectedProduct(item);
    setActiveImageIndex(0);
    setIsImageZoomed(false);
    setSelectedSize(isShoeProduct(item) ? '35' : needsSizeSelection(item) ? 'S' : '');
    setQuantity(1);
    setShowSizeGuide(false);
    setShowBuyNowModal(false);
    setPaymentMethod('COD');
    setUseLoyaltyDiscount(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBuyAgainFromOrder = (order) => {
    const firstItem = (order.chi_tiet || [])[0];
    if (!firstItem) return;
    const foundProduct = products.find((p) => Number(p.ma_sp) === Number(firstItem.ma_sp));
    if (foundProduct) {
      openProductDetail(foundProduct);
    } else {
      handleGoHome();
    }
  };

  const getProductGallery = (item) => {
    if (!item) return [];
    const primary = item.hinh_anh || sampleDressImg;
    return [
      primary,
      item.hinh_anh_2 || primary,
      item.hinh_anh_3 || primary
    ];
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cartItems.reduce((sum, item) => sum + Number(item.gia_ban) * item.quantity, 0);

  const handleAddToCart = (item, qty = 1, size = '') => {
    setCartItems((prev) => {
      const existing = prev.find((c) => c.ma_sp === item.ma_sp && (c.size || '') === size);
      if (existing) {
        return prev.map((c) =>
          c.ma_sp === item.ma_sp && (c.size || '') === size
            ? { ...c, quantity: c.quantity + qty }
            : c
        );
      }
      return [...prev, { ...item, size, quantity: qty }];
    });
  };

  const handleUpdateCartQty = (maSp, size, delta) => {
    setCartItems((prev) =>
      prev
        .map((c) =>
          c.ma_sp === maSp && (c.size || '') === (size || '')
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const composedShippingAddress = [
    addrHouseNo.trim(),
    addrStreet.trim(),
    addrWard.trim(),
    addrCity.trim()
  ]
    .filter(Boolean)
    .join(', ');

  const validateOrderForm = () => {
    if (!customerName.trim() || !customerPhone.trim()) {
      alert('Vui lòng nhập đầy đủ Họ và tên người nhận và Số điện thoại!');
      return false;
    }
    if (!addrCity.trim() || !addrWard.trim() || !addrStreet.trim() || !addrHouseNo.trim()) {
      alert('Vui lòng nhập đầy đủ Tỉnh/Thành phố, Phường/Xã, Đường và Số nhà!');
      return false;
    }
    if (!PHONE_REGEX.test(customerPhone.trim())) {
      alert('Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!');
      return false;
    }
    return true;
  };

  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct || submittingOrder) return;
    if (!validateOrderForm()) return;

    const noteWithSize = [
      selectedSize ? `Size: ${selectedSize}` : '',
      orderNote.trim()
    ]
      .filter(Boolean)
      .join(' - ');

    setSubmittingOrder(true);
    try {
      const res = await API.post('/api/donhang', {
        userId: user?.id,
        userEmail: user?.username,
        nguoi_nhan: customerName.trim(),
        sdt_nhan: customerPhone.trim(),
        dia_chi_giao: composedShippingAddress,
        phuong_thuc_tt: paymentMethod,
        phi_van_chuyen: shippingFee,
        ghi_chu: noteWithSize || null,
        useLoyaltyPoints: useLoyaltyDiscount && canRedeemLoyalty,
        items: [
          {
            ma_sp: selectedProduct.ma_sp,
            so_luong: quantity
          }
        ]
      });

      if (res.data.success) {
        const orderTotal = res.data.data?.tong_thanh_toan ?? buyNowFinalTotal;
        const usedDiscount = Number(res.data.data?.giam_gia_diem || 0);
        const sizeLabel = selectedSize ? ` (Size ${selectedSize})` : '';
        setOrderNotice({
          maDh: res.data.data?.ma_dh,
          summary: `${quantity}x "${selectedProduct.ten_sp}"${sizeLabel}`,
          total: orderTotal,
          discount: usedDiscount,
          shippingFee,
          distanceKm: shippingEstimate.distanceKm,
          paymentMethod,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: composedShippingAddress
        });
        setShowBuyNowModal(false);
        setQuantity(1);
        setOrderNote('');
        setPaymentMethod('COD');
        setUseLoyaltyDiscount(false);
        fetchProducts();
        fetchMyOrders();
      }
    } catch (err) {
      alert('Đặt hàng thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleCartCheckout = async (e) => {
    e.preventDefault();
    if (cartItems.length === 0 || submittingOrder) return;
    if (!validateOrderForm()) return;

    const sizeSummary = cartItems
      .map((c) => (c.size ? `${c.ten_sp} (Size ${c.size})` : c.ten_sp))
      .join(', ');
    const fullNote = [sizeSummary, orderNote.trim()].filter(Boolean).join(' | ');

    setSubmittingOrder(true);
    try {
      const res = await API.post('/api/donhang', {
        userId: user?.id,
        userEmail: user?.username,
        nguoi_nhan: customerName.trim(),
        sdt_nhan: customerPhone.trim(),
        dia_chi_giao: composedShippingAddress,
        phuong_thuc_tt: paymentMethod,
        phi_van_chuyen: shippingFee,
        ghi_chu: fullNote,
        useLoyaltyPoints: useLoyaltyDiscount && canRedeemLoyalty,
        items: cartItems.map((item) => ({
          ma_sp: item.ma_sp,
          so_luong: item.quantity
        }))
      });

      if (res.data.success) {
        const orderTotal = res.data.data?.tong_thanh_toan ?? cartFinalTotal;
        const usedDiscount = Number(res.data.data?.giam_gia_diem || 0);
        setOrderNotice({
          maDh: res.data.data?.ma_dh,
          summary: `${totalCartCount} sản phẩm (${sizeSummary})`,
          total: orderTotal,
          discount: usedDiscount,
          shippingFee,
          distanceKm: shippingEstimate.distanceKm,
          paymentMethod,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: composedShippingAddress
        });
        setCartItems([]);
        setShowCartModal(false);
        setOrderNote('');
        setPaymentMethod('COD');
        setUseLoyaltyDiscount(false);
        fetchProducts();
        fetchMyOrders();
      }
    } catch (err) {
      alert('Đặt hàng thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingOrder(false);
    }
  };

  const renderPaymentSection = (amount, transferContent) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '2px' }}>
      <label style={{ fontSize: '13px', fontWeight: '700', color: '#634846' }}>
        Phương thức thanh toán *
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <button
          type="button"
          onClick={() => setPaymentMethod('COD')}
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            border: paymentMethod === 'COD' ? '2px solid #AF8383' : '1px solid #DFC9C5',
            backgroundColor: paymentMethod === 'COD' ? '#F6E8DA' : '#FFFFFF',
            color: '#4B3635',
            fontSize: '13px',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          Thanh toán COD
        </button>

        <button
          type="button"
          onClick={() => setPaymentMethod('Chuyển khoản')}
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            border: paymentMethod === 'Chuyển khoản' ? '2px solid #AF8383' : '1px solid #DFC9C5',
            backgroundColor: paymentMethod === 'Chuyển khoản' ? '#F6E8DA' : '#FFFFFF',
            color: '#4B3635',
            fontSize: '13px',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          Chuyển khoản QR
        </button>
      </div>

      {paymentMethod === 'Chuyển khoản' && (
        <div
          style={{
            backgroundColor: '#FFF8F6',
            border: '1.5px dashed #AF8383',
            borderRadius: '12px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: '700', color: '#733A3E' }}>
            Quét mã VietQR để chuyển khoản đúng số tiền
          </div>

          <img
            src={buildVietQrUrl(amount, transferContent)}
            alt="Mã QR chuyển khoản Techcombank"
            style={{
              width: '210px',
              maxWidth: '100%',
              height: 'auto',
              borderRadius: '10px',
              border: '1px solid #E6D5D2',
              backgroundColor: '#FFFFFF'
            }}
          />

          <div style={{ fontSize: '12.5px', color: '#4B3635', lineHeight: 1.55 }}>
            <div>Ngân hàng: <strong>{BANK_INFO.bankName}</strong></div>
            <div>Chủ TK: <strong>{BANK_INFO.accountName}</strong></div>
            <div>Số TK: <strong>{BANK_INFO.accountNoDisplay}</strong></div>
            <div>
              Số tiền:{' '}
              <strong style={{ color: '#DB5898' }}>
                {Number(amount).toLocaleString('vi-VN')} VND
              </strong>
            </div>
            <div>Nội dung: <strong>{transferContent}</strong></div>
          </div>
        </div>
      )}
    </div>
  );

  const navLinkStyle = {
    background: 'none',
    border: 'none',
    color: '#FFFFFF',
    fontSize: '15.5px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 4px',
    whiteSpace: 'nowrap'
  };

  const dropdownBoxStyle = {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    left: 0,
    minWidth: '195px',
    backgroundColor: '#FFFDFC',
    border: '1px solid #DFC9C5',
    borderRadius: '10px',
    boxShadow: '0 8px 20px rgba(75, 54, 53, 0.16)',
    padding: '6px',
    zIndex: 60,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  };

  const gallery = getProductGallery(selectedProduct);
  const mainImageSrc = gallery[activeImageIndex] || gallery[0];
  const thumbnailIndices = [0, 1, 2].filter((idx) => idx !== activeImageIndex);

  const shippingEstimate = estimateShippingFromStore({
    city: addrCity,
    ward: addrWard,
    street: addrStreet
  });
  const shippingFee = shippingEstimate.fee;

  const buyNowTotal = selectedProduct ? Number(selectedProduct.gia_ban) * quantity : 0;
  const buyNowBeforeDiscount = buyNowTotal + shippingFee;
  const buyNowDiscount =
    useLoyaltyDiscount && canRedeemLoyalty ? Math.min(availableLoyaltyPoints, buyNowBeforeDiscount) : 0;
  const buyNowFinalTotal = Math.max(0, buyNowBeforeDiscount - buyNowDiscount);

  const cartBeforeDiscount = totalCartAmount + shippingFee;
  const cartDiscount =
    useLoyaltyDiscount && canRedeemLoyalty ? Math.min(availableLoyaltyPoints, cartBeforeDiscount) : 0;
  const cartFinalTotal = Math.max(0, cartBeforeDiscount - cartDiscount);

  const normalizedBankQuery = normalizeSearchText(refundBankName);
  const bankSuggestions = normalizedBankQuery
    ? VIETNAM_BANKS.filter(
        (b) =>
          normalizeSearchText(b.name).includes(normalizedBankQuery) ||
          normalizeSearchText(b.code).includes(normalizedBankQuery) ||
          normalizeSearchText(b.fullName).includes(normalizedBankQuery)
      ).slice(0, 7)
    : [];

  const normCityInput = normalizeSearchText(addrCity);
  const matchedCityKey =
    Object.keys(WARDS_BY_CITY).find(
      (k) => normCityInput && (normCityInput.includes(k) || k.includes(normCityInput))
    ) || '';

  const citySuggestions = (normCityInput
    ? VIETNAM_CITIES.filter(
        (c) =>
          normalizeSearchText(c.name).includes(normCityInput) ||
          normalizeSearchText(c.aliases).includes(normCityInput)
      )
    : VIETNAM_CITIES
  )
    .slice(0, 8)
    .map((c) => c.name);

  const wardPool = matchedCityKey
    ? WARDS_BY_CITY[matchedCityKey]
    : Array.from(new Set([...Object.values(WARDS_BY_CITY).flat(), ...COMMON_WARDS]));
  const normWardInput = normalizeSearchText(addrWard);
  const wardSuggestions = (normWardInput
    ? wardPool.filter((w) => normalizeSearchText(w).includes(normWardInput))
    : wardPool
  ).slice(0, 8);

  const streetPool =
    matchedCityKey && STREETS_BY_CITY[matchedCityKey]
      ? STREETS_BY_CITY[matchedCityKey]
      : Array.from(new Set([...Object.values(STREETS_BY_CITY).flat(), ...COMMON_STREETS]));
  const normStreetInput = normalizeSearchText(addrStreet);
  const streetSuggestions = (normStreetInput
    ? streetPool.filter((s) => normalizeSearchText(s).includes(normStreetInput))
    : streetPool
  ).slice(0, 8);

  const renderAddressSuggestMenu = (items, onPick) => (
    <div
      style={{
        position: 'absolute',
        top: 'calc(100% + 4px)',
        left: 0,
        right: 0,
        backgroundColor: '#FFFDFC',
        border: '1.5px solid #DFC9C5',
        borderRadius: '10px',
        boxShadow: '0 8px 20px rgba(75, 54, 53, 0.16)',
        maxHeight: '180px',
        overflowY: 'auto',
        zIndex: 25,
        padding: '4px'
      }}
    >
      {items.map((label) => (
        <button
          key={label}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onPick(label);
            setActiveAddrSuggest(null);
          }}
          style={{
            width: '100%',
            textAlign: 'left',
            background: 'none',
            border: 'none',
            borderRadius: '6px',
            padding: '7px 10px',
            fontSize: '13px',
            fontWeight: '600',
            color: '#4B3635',
            cursor: 'pointer'
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );

  const renderShippingAddressFields = () => {
    const fieldStyle = {
      width: '100%',
      padding: '9px 11px',
      border: '1px solid #DFC9C5',
      borderRadius: '8px',
      fontSize: '13.5px',
      boxSizing: 'border-box'
    };
    const subLabelStyle = {
      display: 'block',
      marginBottom: '4px',
      fontSize: '12px',
      fontWeight: '700',
      color: '#735754'
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
          Địa chỉ giao hàng *
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          <div style={{ position: 'relative' }}>
            <label style={subLabelStyle}>Tỉnh/Thành phố *</label>
            <input
              type="text"
              autoComplete="off"
              value={addrCity}
              onFocus={() => setActiveAddrSuggest('city')}
              onBlur={() => setActiveAddrSuggest((cur) => (cur === 'city' ? null : cur))}
              onChange={(e) => {
                setAddrCity(e.target.value);
                setActiveAddrSuggest('city');
              }}
              placeholder="Thành phố / Tỉnh"
              style={fieldStyle}
            />
            {activeAddrSuggest === 'city' &&
              citySuggestions.length > 0 &&
              renderAddressSuggestMenu(citySuggestions, (val) => setAddrCity(val))}
          </div>

          <div style={{ position: 'relative' }}>
            <label style={subLabelStyle}>Phường/Xã *</label>
            <input
              type="text"
              autoComplete="off"
              value={addrWard}
              onFocus={() => setActiveAddrSuggest('ward')}
              onBlur={() => setActiveAddrSuggest((cur) => (cur === 'ward' ? null : cur))}
              onChange={(e) => {
                setAddrWard(e.target.value);
                setActiveAddrSuggest('ward');
              }}
              placeholder="Phường / Xã"
              style={fieldStyle}
            />
            {activeAddrSuggest === 'ward' &&
              wardSuggestions.length > 0 &&
              renderAddressSuggestMenu(wardSuggestions, (val) => setAddrWard(val))}
          </div>

          <div style={{ position: 'relative' }}>
            <label style={subLabelStyle}>Đường *</label>
            <input
              type="text"
              autoComplete="off"
              value={addrStreet}
              onFocus={() => setActiveAddrSuggest('street')}
              onBlur={() => setActiveAddrSuggest((cur) => (cur === 'street' ? null : cur))}
              onChange={(e) => {
                setAddrStreet(e.target.value);
                setActiveAddrSuggest('street');
              }}
              placeholder="Tên đường"
              style={fieldStyle}
            />
            {activeAddrSuggest === 'street' &&
              streetSuggestions.length > 0 &&
              renderAddressSuggestMenu(streetSuggestions, (val) => setAddrStreet(val))}
          </div>

          <div>
            <label style={subLabelStyle}>Số nhà *</label>
            <input
              type="text"
              autoComplete="off"
              value={addrHouseNo}
              onChange={(e) => setAddrHouseNo(e.target.value)}
              placeholder="Số nhà / Tòa nhà"
              style={fieldStyle}
            />
          </div>
        </div>

        <div
          style={{
            fontSize: '12px',
            color: '#735754',
            backgroundColor: '#FFF8F6',
            border: '1px solid #EAD8D5',
            borderRadius: '8px',
            padding: '7px 10px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px'
          }}
        >
          <span>Từ tiệm: <strong>180 Cao Lỗ</strong> (10.000đ/km)</span>
          {shippingFee > 0 ? (
            <strong style={{ color: '#7D4441' }}>
              ~{shippingEstimate.distanceKm} km → +{shippingFee.toLocaleString('vi-VN')} VND
            </strong>
          ) : (
            <span style={{ fontStyle: 'italic' }}>Nhập Đường / Khu vực để ước tính phí</span>
          )}
        </div>
      </div>
    );
  };

  const renderOrderSummaryBox = (itemsTotal, discountAmount, finalAmount) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '6px', borderTop: '1px solid #F1E3E0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: '#634846' }}>
        <span>Tiền hàng:</span>
        <span>{itemsTotal.toLocaleString('vi-VN')} VND</span>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: '#7D4441', fontWeight: '600' }}>
        <span>Phí vận chuyển{shippingFee > 0 ? ` (~${shippingEstimate.distanceKm} km)` : ''}:</span>
        <span>{shippingFee > 0 ? `+${shippingFee.toLocaleString('vi-VN')} VND` : '0 VND'}</span>
      </div>
      {discountAmount > 0 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: '#2F855A', fontWeight: '700' }}>
          <span>Giảm giá:</span>
          <span>-{discountAmount.toLocaleString('vi-VN')} VND</span>
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
        <span style={{ fontSize: '13.5px', fontWeight: '700', color: '#634846' }}>Tổng thanh toán:</span>
        <span style={{ fontSize: '17px', fontWeight: '800', color: '#DB5898' }}>{finalAmount.toLocaleString('vi-VN')}VND</span>
      </div>
    </div>
  );

  const buyNowTransferContent = `Arent ${selectedProduct?.ma_sku || ''} ${customerPhone || customerName || ''}`.trim();
  const cartTransferContent = `Arent GioHang ${customerPhone || customerName || ''}`.trim();

  const renderLoyaltyDiscountBox = (subtotalAmount) => {
    const potentialDiscount = Math.min(availableLoyaltyPoints, subtotalAmount);
    return (
      <div
        style={{
          backgroundColor: '#FFF7F6',
          border: '1.5px solid #E5CECB',
          borderRadius: '12px',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#733A3E', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <img
              src={logoImg}
              alt=""
              style={{
                width: '24px',
                height: 'auto',
                objectFit: 'contain',
                filter: 'drop-shadow(0 1px 2px rgba(95, 55, 55, 0.55))'
              }}
            />
            <span>Mã giảm giá</span>
          </span>
          <span style={{ fontSize: '12px', fontWeight: '700', color: '#9E5860' }}>
            Hiện có: {availableLoyaltyPoints.toLocaleString('vi-VN')} điểm ({formatPointsAsDiscountLabel(availableLoyaltyPoints)})
          </span>
        </div>

        {canRedeemLoyalty ? (
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              cursor: 'pointer',
              fontSize: '13px',
              color: '#4B3635',
              fontWeight: '600'
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="checkbox"
                checked={useLoyaltyDiscount}
                onChange={(e) => setUseLoyaltyDiscount(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#AF8383', cursor: 'pointer' }}
              />
              <span>Áp dụng mã giảm giá cho đơn này</span>
            </span>
            <strong style={{ color: '#2F855A' }}>-{potentialDiscount.toLocaleString('vi-VN')} đ</strong>
          </label>
        ) : (
          <div style={{ fontSize: '12px', color: '#735754' }}>
            Cần tối thiểu <strong>1.000 điểm (1.000đ)</strong> mới áp dụng được giảm giá (còn thiếu{' '}
            <strong>{(MIN_REDEEM_POINTS - availableLoyaltyPoints).toLocaleString('vi-VN')} điểm</strong>).
          </div>
        )}
      </div>
    );
  };

  const renderProductSection = () => {
    if (loading) {
      return <p style={{ textAlign: 'center', color: '#735754', fontSize: '16px' }}>Đang tải bộ sưu tập...</p>;
    }
    if (loadError) {
      return (
        <div style={{ backgroundColor: '#FFFDFC', padding: '32px', border: '1px solid #DFC9C5', borderRadius: '16px', textAlign: 'center', color: '#A94442' }}>
          <p style={{ margin: '0 0 12px 0' }}>{loadError}</p>
          <button
            type="button"
            onClick={fetchProducts}
            style={{ backgroundColor: '#AF8383', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '8px 20px', cursor: 'pointer', fontWeight: '600' }}
          >
            Thử lại
          </button>
        </div>
      );
    }
    if (displayedProducts.length === 0) {
      return (
        <div style={{ backgroundColor: '#FFFDFC', padding: '44px 24px', border: '1px solid #E5CECB', borderRadius: '18px', textAlign: 'center', color: '#735754' }}>
          <p style={{ margin: '0 0 14px 0', fontSize: '16px' }}>
            Chưa có sản phẩm phù hợp với "{selectedCategory !== 'Tất cả' ? selectedCategory : searchTerm}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('Tất cả');
              setSearchTerm('');
            }}
            style={{ backgroundColor: '#AF8383', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '9px 22px', cursor: 'pointer', fontWeight: '600' }}
          >
            Xem tất cả mẫu
          </button>
        </div>
      );
    }

    return (
      <section className="arent-product-grid">
        {displayedProducts.map((item) => {
          const isInactive = Number(item.trang_thai) === 0;

          return (
            <article key={item.ma_sp} className="arent-product-card" onClick={() => openProductDetail(item)}>
              <div>
                <div style={{ padding: '12px 12px 0 12px' }}>
                  <div style={{ width: '100%', aspectRatio: '3 / 4', overflow: 'hidden', borderRadius: '12px', backgroundColor: '#FAF5F0', position: 'relative' }}>
                    <img
                      className="arent-product-img"
                      src={item.hinh_anh || sampleDressImg}
                      alt={item.ten_sp}
                      onError={(e) => {
                        if (e.currentTarget.src !== sampleDressImg) e.currentTarget.src = sampleDressImg;
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    {item.ten_danh_muc && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '10px',
                          backgroundColor: 'rgba(255, 250, 246, 0.9)',
                          color: '#6F3A3D',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: '700',
                          backdropFilter: 'blur(4px)',
                          boxShadow: '0 2px 6px rgba(75, 54, 53, 0.12)'
                        }}
                      >
                        {item.ten_danh_muc}
                      </span>
                    )}
                    {isInactive && (
                      <span
                        style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          backgroundColor: 'rgba(197, 48, 48, 0.92)',
                          color: '#FFFFFF',
                          padding: '4px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: '700'
                        }}
                      >
                        Ngừng bán
                      </span>
                    )}
                  </div>
                </div>

                <h3
                  style={{
                    margin: '16px 18px 12px 18px',
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontSize: '17px',
                    fontWeight: '600',
                    textAlign: 'center',
                    color: '#4B3635',
                    lineHeight: 1.4,
                    minHeight: '46px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {item.ten_sp}
                </h3>
              </div>

              <div
                style={{
                  margin: '0 16px 16px 16px',
                  paddingTop: '12px',
                  borderTop: '1px solid #F3E5E3',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px'
                }}
              >
                <span style={{ fontSize: '17px', fontWeight: '800', color: '#C84B82' }}>
                  {Number(item.gia_ban).toLocaleString('vi-VN')} VND
                </span>
                <span className="arent-product-cta">{isInactive ? 'Xem mẫu' : 'Mua ngay'}</span>
              </div>
            </article>
          );
        })}
      </section>
    );
  };

  return (
    <div
      style={{ minHeight: '100vh', backgroundColor: '#FFF2F2', color: '#4B3635', display: 'flex', flexDirection: 'column' }}
      onClick={() => {
        if (openDropdown) setOpenDropdown(null);
      }}
    >
      {/* NAVBAR */}
      <header style={{ backgroundColor: '#AF8383', minHeight: '68px', width: '100%', position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 2px 10px rgba(75, 54, 53, 0.14)' }}>
        <div style={{ maxWidth: '1320px', margin: '0 auto', padding: '8px 28px', minHeight: '68px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px', boxSizing: 'border-box', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              handleGoHome();
            }}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', flexShrink: 0 }}
            title="Trang chủ Arent Fashion"
          >
            <img src={logoImg} alt="Arent Fashion Crown" style={{ height: '46px', width: 'auto', objectFit: 'contain', display: 'block' }} />
          </button>

          <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '32px', flex: '1 1 auto', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button type="button" style={navLinkStyle} onClick={() => setOpenDropdown(openDropdown === 'home' ? null : 'home')}>
                <span>Trang chủ</span>
                <span style={{ fontSize: '11px', lineHeight: 1 }}>▼</span>
              </button>
              {openDropdown === 'home' && (
                <div style={dropdownBoxStyle}>
                  <button type="button" onClick={() => handleSelectCategory('Tất cả')} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#4B3635' }}>
                    Tất cả sản phẩm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleGoHome();
                      setTimeout(() => featuredRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
                    }}
                    style={{ background: 'none', border: 'none', textAlign: 'left', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#4B3635' }}
                  >
                    Mục nổi bật
                  </button>
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button type="button" style={navLinkStyle} onClick={() => setOpenDropdown(openDropdown === 'dress' ? null : 'dress')}>
                <span>Trang phục</span>
                <span style={{ fontSize: '11px', lineHeight: 1 }}>▼</span>
              </button>
              {openDropdown === 'dress' && (
                <div style={dropdownBoxStyle}>
                  {DRESS_CATEGORIES.map((cat) => (
                    <button key={cat} type="button" onClick={() => handleSelectCategory(cat)} style={{ background: selectedCategory === cat ? '#F6EAE8' : 'none', border: 'none', textAlign: 'left', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#4B3635' }}>
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button type="button" style={navLinkStyle} onClick={() => setOpenDropdown(openDropdown === 'accessory' ? null : 'accessory')}>
                <span>Phụ kiện</span>
                <span style={{ fontSize: '11px', lineHeight: 1 }}>▼</span>
              </button>
              {openDropdown === 'accessory' && (
                <div style={dropdownBoxStyle}>
                  {ACCESSORY_CATEGORIES.map((cat) => (
                    <button key={cat} type="button" onClick={() => handleSelectCategory(cat)} style={{ background: selectedCategory === cat ? '#F6EAE8' : 'none', border: 'none', textAlign: 'left', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#4B3635' }}>
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" style={navLinkStyle} onClick={() => footerRef.current?.scrollIntoView({ behavior: 'smooth' })}>
              Liên hệ
            </button>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
            <div style={{ backgroundColor: '#EBEBEB', borderRadius: '999px', height: '38px', width: 'min(280px, 46vw)', display: 'flex', alignItems: 'center', padding: '0 14px', gap: '8px', boxSizing: 'border-box' }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#4B3635" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                className="arent-nav-search"
                value={searchTerm}
                onChange={(e) => {
                  if (selectedProduct) setSelectedProduct(null);
                  setSearchTerm(e.target.value);
                }}
                placeholder="Tình yêu muốn kiếm gì ?"
                style={{ border: 'none', background: 'transparent', width: '100%', fontSize: '13px', color: '#2F2F2F', outline: 'none' }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod('COD');
                setUseLoyaltyDiscount(false);
                setShowCartModal(true);
              }}
              style={{ background: 'none', border: 'none', padding: '6px', cursor: 'pointer', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Giỏ hàng"
            >
              <svg width="23" height="23" viewBox="0 0 24 24" fill="#FFFFFF">
                <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zM7.16 14.26l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 3.5H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 14.37 5.48 16 7 16h12v-2H7.42c-.14 0-.25-.11-.26-.24z" />
              </svg>
              {totalCartCount > 0 && (
                <span style={{ position: 'absolute', top: '-1px', right: '-3px', backgroundColor: '#DB5898', color: '#FFFFFF', fontSize: '10px', fontWeight: '700', borderRadius: '999px', minWidth: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>
                  {totalCartCount}
                </span>
              )}
            </button>

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'account' ? null : 'account')}
                style={{ background: 'none', border: 'none', padding: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title={user?.username ? `Tài khoản: ${user.username}` : 'Tài khoản'}
              >
                <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </button>

              {openDropdown === 'account' && (
                <div style={{ ...dropdownBoxStyle, left: 'auto', right: 0, minWidth: '210px' }}>
                  <div style={{ padding: '8px 12px', fontSize: '13px', color: '#735754', borderBottom: '1px solid #F1E3E0' }}>
                    Xin chào, <strong style={{ color: '#4B3635' }}>{user?.fullName || user?.username || 'Khách'}</strong>
                  </div>

                  <button type="button" onClick={handleOpenProfile} style={{ background: activeView === 'profile' ? '#F6EAE8' : 'none', border: 'none', textAlign: 'left', padding: '9px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#4B3635' }}>
                    Thông tin tài khoản
                  </button>

                  {onLogout && (
                    <button type="button" onClick={onLogout} style={{ background: 'none', border: 'none', borderTop: '1px solid #F1E3E0', textAlign: 'left', padding: '9px 12px', borderRadius: '0 0 6px 6px', cursor: 'pointer', fontSize: '14px', fontWeight: '700', color: '#A94442' }}>
                      Đăng xuất
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* TRANG CHI TIẾT SẢN PHẨM (3 ẢNH BÊN TRÁI) */}
      {selectedProduct ? (
        <main style={{ width: '100%', maxWidth: '1320px', margin: '0 auto', padding: '24px 28px 72px 28px', boxSizing: 'border-box', flex: 1 }}>
          <div style={{ marginBottom: '22px' }}>
            <BackButton
              onClick={() => setSelectedProduct(null)}
              title={activeView === 'category' ? `Quay lại ${selectedCategory}` : 'Quay lại danh sách sản phẩm'}
            />
          </div>

          <div style={{ display: 'flex', gap: '48px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flex: '1 1 520px', maxWidth: '580px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', width: '115px', flexShrink: 0 }}>
                {thumbnailIndices.map((imgIdx) => (
                  <button
                    key={imgIdx}
                    type="button"
                    onClick={() => setActiveImageIndex(imgIdx)}
                    title={`Bấm để phóng to ảnh ${imgIdx + 1}`}
                    style={{
                      padding: 0,
                      border: '2px solid transparent',
                      borderRadius: '4px',
                      overflow: 'hidden',
                      backgroundColor: '#FAF5F0',
                      cursor: 'pointer',
                      width: '115px',
                      aspectRatio: '3 / 4',
                      boxShadow: '0 2px 8px rgba(75, 54, 53, 0.1)',
                      transition: 'transform 0.15s ease, border-color 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#AF8383';
                      e.currentTarget.style.transform = 'scale(1.02)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'transparent';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    <img
                      src={gallery[imgIdx]}
                      alt={`${selectedProduct.ten_sp} - Ảnh ${imgIdx + 1}`}
                      onError={(e) => {
                        if (e.currentTarget.src !== sampleDressImg) e.currentTarget.src = sampleDressImg;
                      }}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </button>
                ))}
              </div>

              <div
                onClick={() => setIsImageZoomed(true)}
                title="Bấm để phóng to hình ảnh"
                style={{
                  flex: 1,
                  aspectRatio: '3 / 4',
                  backgroundColor: '#FAF5F0',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  boxShadow: '0 6px 18px rgba(75, 54, 53, 0.12)',
                  position: 'relative',
                  cursor: 'zoom-in'
                }}
              >
                <img
                  src={mainImageSrc}
                  alt={`${selectedProduct.ten_sp} - Ảnh ${activeImageIndex + 1}`}
                  onError={(e) => {
                    if (e.currentTarget.src !== sampleDressImg) e.currentTarget.src = sampleDressImg;
                  }}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.25s ease' }}
                />
              </div>
            </div>

            <div style={{ flex: '1 1 360px', maxWidth: '460px', paddingTop: '6px' }}>
              <h1 style={{ margin: '0 0 12px 0', fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 'clamp(28px, 3.2vw, 38px)', fontWeight: '700', color: '#2B1E1D', textTransform: 'uppercase', letterSpacing: '0.8px', lineHeight: 1.2 }}>
                {selectedProduct.ten_sp}
              </h1>

              <p style={{ margin: '0 0 22px 0', fontSize: '14.5px', color: '#5C4341', lineHeight: 1.55 }}>
                {selectedProduct.mo_ta_chi_tiet || 'Thiết kế ôm sát tôn dáng, đính kết thủ công sang trọng.'}
              </p>

              <div style={{ fontSize: '15px', color: '#2B1E1D', marginBottom: '12px' }}>
                <strong>Mã Số:</strong> {selectedProduct.ma_sku}
              </div>

              <div style={{ fontSize: '16px', color: '#2B1E1D', marginBottom: '22px' }}>
                <strong>Giá:</strong>{' '}
                <span style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '20px', fontWeight: '700' }}>
                  {Number(selectedProduct.gia_ban).toLocaleString('vi-VN')} VND
                </span>
              </div>

              {needsSizeSelection(selectedProduct) && (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '15px', fontWeight: '600', color: '#2B1E1D' }}>Chọn size:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      {(isShoeProduct(selectedProduct) ? SHOE_SIZE_OPTIONS : SIZE_OPTIONS).map((sz) => {
                        const isSelected = selectedSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSize(sz)}
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', position: 'relative', width: '34px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            title={`Size ${sz}`}
                          >
                            <svg width="32" height="30" viewBox="0 0 24 24">
                              <path
                                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                fill={isSelected ? '#D8A7A7' : 'none'}
                                stroke="#3B2827"
                                strokeWidth="1.6"
                              />
                            </svg>
                            <span style={{ position: 'absolute', fontSize: sz.length > 1 ? '10px' : '11px', fontWeight: '700', color: '#2B1E1D', marginTop: '-2px' }}>
                              {sz}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ marginBottom: '20px' }}>
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(!showSizeGuide)}
                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: '#3B2827', fontWeight: '600' }}
                    >
                      <span style={{ display: 'inline-block', padding: '1px 6px', border: '1px solid #5C4341', borderRadius: '3px', fontSize: '11px' }}>📏</span>
                      <span>Hướng dẫn chọn size</span>
                    </button>

                    {showSizeGuide && (
                      <div style={{ marginTop: '10px', padding: '10px 14px', backgroundColor: '#FFFDFC', border: '1px solid #DFC9C5', borderRadius: '10px', fontSize: '12.5px', color: '#5C4341', lineHeight: 1.6 }}>
                        {isShoeProduct(selectedProduct) ? (
                          <>
                            <div><strong>Size 35:</strong> Chiều dài chân 22.0 – 22.5 cm</div>
                            <div><strong>Size 36:</strong> Chiều dài chân 22.5 – 23.0 cm</div>
                            <div><strong>Size 37:</strong> Chiều dài chân 23.0 – 23.5 cm</div>
                            <div><strong>Size 38:</strong> Chiều dài chân 23.5 – 24.0 cm</div>
                            <div><strong>Size 39:</strong> Chiều dài chân 24.0 – 24.5 cm</div>
                          </>
                        ) : (
                          <>
                            <div><strong>Size S:</strong> Ngực 82–86 cm • Eo 62–66 cm • Mông 86–90 cm</div>
                            <div><strong>Size M:</strong> Ngực 86–90 cm • Eo 66–70 cm • Mông 90–94 cm</div>
                            <div><strong>Size L:</strong> Ngực 90–94 cm • Eo 70–74 cm • Mông 94–98 cm</div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '32px' }}>
                <span style={{ fontSize: '15px', fontWeight: '600', color: '#2B1E1D' }}>Số lượng:</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', backgroundColor: '#FFFFFF', border: '1px solid #DFC9C5', borderRadius: '999px', padding: '4px 14px', gap: '18px' }}>
                  <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} style={{ background: 'none', border: 'none', fontSize: '16px', fontWeight: '700', color: '#4B3635', cursor: 'pointer', padding: '2px 4px' }}>-</button>
                  <span style={{ fontSize: '14px', fontWeight: '700', minWidth: '16px', textAlign: 'center' }}>{quantity}</span>
                  <button type="button" onClick={() => setQuantity((q) => q + 1)} style={{ background: 'none', border: 'none', fontSize: '16px', fontWeight: '700', color: '#4B3635', cursor: 'pointer', padding: '2px 4px' }}>+</button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '340px' }}>
                <button
                  type="button"
                  disabled={Number(selectedProduct.trang_thai) === 0}
                  onClick={() => {
                    const finalSize = needsSizeSelection(selectedProduct) ? selectedSize : '';
                    handleAddToCart(selectedProduct, quantity, finalSize);
                    alert(`Đã thêm ${quantity}x "${selectedProduct.ten_sp}"${finalSize ? ` (Size ${finalSize})` : ''} vào giỏ hàng!`);
                  }}
                  style={{ width: '100%', padding: '13px 20px', backgroundColor: '#FFFFFF', color: '#2B1E1D', border: '1px solid #C8B4B0', borderRadius: '999px', fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '17px', fontWeight: '700', cursor: Number(selectedProduct.trang_thai) === 0 ? 'not-allowed' : 'pointer' }}
                >
                  Thêm vào giỏ hàng
                </button>

                <button
                  type="button"
                  disabled={Number(selectedProduct.trang_thai) === 0}
                  onClick={() => {
                    setPaymentMethod('COD');
                    setShowBuyNowModal(true);
                  }}
                  style={{ width: '100%', padding: '13px 20px', backgroundColor: Number(selectedProduct.trang_thai) === 0 ? '#D6C6C4' : '#D5C5BE', color: '#2B1E1D', border: 'none', borderRadius: '999px', fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '17px', fontWeight: '700', cursor: Number(selectedProduct.trang_thai) === 0 ? 'not-allowed' : 'pointer' }}
                >
                  {Number(selectedProduct.trang_thai) === 0 ? 'Ngừng bán' : 'Mua ngay'}
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : activeView === 'profile' ? (
        /* ==================== GIAO DIỆN PROFILE ==================== */
        <main style={{ width: '100%', maxWidth: '1060px', margin: '0 auto', padding: '24px 24px 72px 24px', boxSizing: 'border-box', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
            <BackButton onClick={handleGoHome} title="Quay lại Trang chủ" />

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: '46px' }}>
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <h1 style={{ margin: 0, fontSize: '30px', fontWeight: '800', letterSpacing: '1.5px', color: '#C79392' }}>PROFILE</h1>
            </div>
          </div>

          <div style={{ backgroundColor: '#F6E8DA', border: '3px solid #AF8888', borderRadius: '30px', padding: '32px 34px', boxShadow: '0 8px 22px rgba(95, 68, 65, 0.16)', display: 'flex', gap: '34px', flexWrap: 'wrap', alignItems: 'stretch' }}>
            <form onSubmit={handleSaveProfileInfo} style={{ flex: '1 1 310px', display: 'flex', flexDirection: 'column', gap: '16px', paddingRight: '26px', borderRight: '1.5px solid #B99795' }}>
              {[
                { key: 'username', label: 'Tên đăng nhập', value: profileUsername, onChange: (e) => setProfileUsername(e.target.value) },
                { key: 'fullName', label: 'Họ và tên', value: profileName, onChange: (e) => setProfileName(e.target.value) },
                { key: 'phone', label: 'Số điện thoại', value: profilePhone, onChange: (e) => setProfilePhone(e.target.value.replace(/\D/g, '').slice(0, 10)) },
                { key: 'address', label: 'Địa chỉ', value: profileAddress, onChange: (e) => setProfileAddress(e.target.value) }
              ].map((field) => {
                const isEditing = editingProfileFields[field.key];
                return (
                  <div
                    key={field.key}
                    style={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '999px',
                      padding: '10px 14px 10px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      border: isEditing ? '1.5px solid #AF8383' : '1.5px solid transparent',
                      boxShadow: isEditing
                        ? '0 0 0 3px rgba(175, 131, 131, 0.16)'
                        : '0 2px 6px rgba(95, 68, 65, 0.06)',
                      transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
                    }}
                  >
                    <input
                      ref={(el) => {
                        profileInputRefs.current[field.key] = el;
                      }}
                      type="text"
                      className="arent-profile-input"
                      readOnly={!isEditing}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={field.label}
                      style={{
                        flex: 1,
                        border: 'none',
                        outline: 'none',
                        boxShadow: 'none',
                        backgroundColor: 'transparent',
                        fontSize: '14px',
                        color: isEditing ? '#2B1E1D' : '#6A5351',
                        fontWeight: '600',
                        cursor: isEditing ? 'text' : 'default'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleEnableProfileEdit(field.key)}
                      title={isEditing ? `Đang chỉnh sửa ${field.label}` : `Chỉnh sửa ${field.label}`}
                      aria-label={`Chỉnh sửa ${field.label}`}
                      style={{
                        background: isEditing ? '#F6E8DA' : 'none',
                        border: 'none',
                        borderRadius: '50%',
                        width: '28px',
                        height: '28px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: isEditing ? '#733A3E' : '#9E5860',
                        fontSize: '14px',
                        cursor: 'pointer',
                        flexShrink: 0
                      }}
                    >
                      ✎
                    </button>
                  </div>
                );
              })}

              {profileMsg && (
                <div style={{ fontSize: '12.5px', fontWeight: '700', color: profileMsg.includes('Đã lưu') ? '#2F855A' : '#C53030', textAlign: 'center' }}>
                  {profileMsg}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '6px' }}>
                <button
                  type="submit"
                  disabled={savingProfile}
                  style={{
                    minWidth: '150px',
                    padding: '10px 28px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: savingProfile ? '#D6C6C4' : isAnyProfileEditing ? '#AF8383' : '#C99594',
                    color: '#FFFFFF',
                    fontSize: '15px',
                    fontWeight: '700',
                    cursor: savingProfile ? 'not-allowed' : 'pointer',
                    opacity: isAnyProfileEditing ? 1 : 0.85
                  }}
                >
                  {savingProfile ? 'Đang lưu...' : 'Lưu'}
                </button>
              </div>
            </form>

            <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ backgroundColor: '#F4AAB6', borderRadius: '26px', padding: '18px 24px 22px 24px', color: '#1E1413' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: '700', paddingBottom: '12px', borderBottom: '1px solid rgba(30, 20, 19, 0.3)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>{user?.fullName || user?.username || 'Người dùng'}</span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: '600', marginTop: '12px' }}>Điểm tín nhiệm:</div>
                <div style={{ fontSize: '30px', fontWeight: '800', marginTop: '4px', letterSpacing: '0.5px' }}>
                  {availableLoyaltyPoints.toLocaleString('vi-VN')} ĐIỂM
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: '600', marginTop: '8px', color: '#3B2325', lineHeight: 1.5 }}>
                  <div>
                    Từ <strong>{completedOrders.length}</strong> đơn đã hoàn tất (tổng{' '}
                    <strong>{completedTotalAmount.toLocaleString('vi-VN')}đ</strong> ÷ 1.000)
                    {totalSpentPoints > 0 ? ` • Đã dùng ${totalSpentPoints.toLocaleString('vi-VN')} điểm` : ''}
                  </div>
                  <div style={{ marginTop: '2px' }}>
                    Quy đổi mã giảm giá:{' '}
                    <strong>{formatPointsAsDiscountLabel(availableLoyaltyPoints)}</strong>
                    {canRedeemLoyalty
                      ? ' — Đủ điều kiện giảm cho đơn tiếp theo!'
                      : ' — Tối thiểu 1.000đ (1.000 điểm) mới áp dụng được'}
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: '16px', fontWeight: '800', color: '#1E1413', marginBottom: '18px' }}>Chi tiết đơn hàng:</div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', textAlign: 'center' }}>
                  <button type="button" onClick={() => handleOpenOrders('ChoXacNhan')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#1E1413' }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="6" width="20" height="14" rx="2" />
                      <path d="M16 13h2" />
                      <path d="M2 10h20" />
                    </svg>
                    <span style={{ fontSize: '12.5px', fontWeight: '600' }}>Chờ xác nhận</span>
                  </button>

                  <button type="button" onClick={() => handleOpenOrders('ChoXacNhan')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#1E1413' }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                      <path d="m3.3 7 8.7 5 8.7-5" />
                      <path d="M12 22V12" />
                    </svg>
                    <span style={{ fontSize: '12.5px', fontWeight: '600' }}>Chờ lấy hàng</span>
                  </button>

                  <button type="button" onClick={() => handleOpenOrders('DangGiao')} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', color: '#1E1413' }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="1" y="3" width="15" height="13" />
                      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                      <circle cx="5.5" cy="18.5" r="2.5" />
                      <circle cx="18.5" cy="18.5" r="2.5" />
                    </svg>
                    <span style={{ fontSize: '12.5px', fontWeight: '600' }}>Chờ giao hàng</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleChangePassword} style={{ borderTop: '1px dashed #C7A8A5', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '14.5px', fontWeight: '800', color: '#733A3E' }}>Đổi mật khẩu</div>
                <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} placeholder="Mật khẩu hiện tại" style={{ width: '100%', padding: '9px 14px', borderRadius: '999px', border: '1px solid #DFC9C5', backgroundColor: '#FFFFFF', fontSize: '13px', boxSizing: 'border-box' }} />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Mật khẩu mới" style={{ width: '100%', padding: '9px 14px', borderRadius: '999px', border: '1px solid #DFC9C5', backgroundColor: '#FFFFFF', fontSize: '13px', boxSizing: 'border-box' }} />
                  <input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} placeholder="Nhập lại mật khẩu mới" style={{ width: '100%', padding: '9px 14px', borderRadius: '999px', border: '1px solid #DFC9C5', backgroundColor: '#FFFFFF', fontSize: '13px', boxSizing: 'border-box' }} />
                </div>
                {passwordMsg.text && (
                  <div style={{ fontSize: '12.5px', fontWeight: '700', color: passwordMsg.type === 'success' ? '#2F855A' : '#C53030' }}>
                    {passwordMsg.text}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" disabled={changingPassword} style={{ padding: '8px 22px', borderRadius: '999px', border: 'none', backgroundColor: changingPassword ? '#D6C6C4' : '#AF8383', color: '#FFFFFF', fontSize: '13px', fontWeight: '700', cursor: changingPassword ? 'not-allowed' : 'pointer' }}>
                    {changingPassword ? 'Đang lưu...' : 'Cập nhật mật khẩu'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </main>
      ) : activeView === 'orders' ? (
        /* ==================== GIAO DIỆN ĐƠN ĐÃ ĐẶT ==================== */
        <main style={{ width: '100%', maxWidth: '1060px', margin: '0 auto', padding: '24px 24px 72px 24px', boxSizing: 'border-box', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
            <BackButton onClick={handleOpenProfile} title="Quay lại Profile" />

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingLeft: '46px' }}>
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <line x1="8" y1="10" x2="16" y2="10" />
                <line x1="8" y1="14" x2="16" y2="14" />
                <line x1="8" y1="18" x2="12" y2="18" />
              </svg>
              <h1 style={{ margin: 0, fontSize: '30px', fontWeight: '800', letterSpacing: '1.2px', color: '#C79392' }}>ĐƠN ĐÃ ĐẶT</h1>
            </div>
          </div>

          <div style={{ backgroundColor: '#F6E8DA', border: '3px solid #AF8888', borderRadius: '30px', padding: '24px 32px 34px 32px', boxShadow: '0 8px 22px rgba(95, 68, 65, 0.16)' }}>
            {/* 5 Tab trạng thái: Tất cả | Chờ xác nhận | Đang giao | Đã hoàn tất | Đã hủy */}
            <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', gap: '12px', borderBottom: '1.5px solid #B99795', marginBottom: '26px', flexWrap: 'wrap' }}>
              {ORDER_TAB_LIST.map((tab) => {
                const isActive = activeOrderTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveOrderTab(tab.key)}
                    style={{
                      background: 'none',
                      border: 'none',
                      borderBottom: isActive ? '4px solid #6E4543' : '4px solid transparent',
                      padding: '8px 12px 10px 12px',
                      marginBottom: '-2px',
                      fontSize: '17px',
                      fontWeight: isActive ? '800' : '600',
                      color: isActive ? '#1E1413' : '#635351',
                      cursor: 'pointer'
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {loadingOrders ? (
              <p style={{ textAlign: 'center', color: '#735754' }}>Đang tải danh sách đơn đã đặt...</p>
            ) : filteredOrders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '48px 16px 36px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                <svg
                  width="96"
                  height="86"
                  viewBox="0 0 96 86"
                  fill="none"
                  stroke="#635954"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {/* Quai túi trên */}
                  <path d="M 35 20 C 37 10, 56 10, 59 19" />
                  {/* Thân túi bo tròn có khoảng hở bên phải giống mẫu */}
                  <path d="M 73 41 L 70 29 C 69 24, 65 21, 59 21 L 35 21 C 29 21, 25 24, 24 29 L 17 59 C 15.5 66, 20 71, 27 71 L 69 71 C 76 71, 80.5 66, 79 59 L 76.5 49" />
                  {/* Nắp túi & móc cài */}
                  <path d="M 20 47 Q 48 56 72 44" />
                  <path d="M 43 51 C 43 58, 53 58, 53 51" />
                  {/* Mắt và miệng cười */}
                  <ellipse cx="38.5" cy="34" rx="2.3" ry="3.1" fill="#635954" stroke="none" />
                  <ellipse cx="56.5" cy="34" rx="2.3" ry="3.1" fill="#635954" stroke="none" />
                  <path d="M 43 38 Q 47.5 43.5 52 38" />
                  {/* Hai chân túi nhỏ bên dưới */}
                  <line x1="33" y1="71.5" x2="33" y2="76.5" />
                  <line x1="63" y1="71.5" x2="63" y2="76.5" />
                </svg>

                <p style={{ margin: 0, fontSize: '19px', fontWeight: '700', color: '#5C524E' }}>
                  Chưa có đơn hàng nào !
                </p>

                <button
                  type="button"
                  onClick={handleGoHome}
                  style={{
                    marginTop: '8px',
                    padding: '9px 22px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: '#AF8383',
                    color: '#FFFFFF',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Tiếp tục mua sắm
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {filteredOrders.map((order) => {
                  const statusMeta = getOrderStatusMeta(order.trang_thai_dh);
                  const firstItem = (order.chi_tiet || [])[0];
                  const itemImg = firstItem?.hinh_anh || sampleDressImg;
                  const itemTitle = firstItem?.ten_sp || `Đơn hàng #${order.ma_dh}`;
                  const extraCount = Math.max(0, (order.chi_tiet || []).length - 1);

                  const isPending = order.trang_thai_dh === 'ChoXacNhan';
                  const isCompleted = order.trang_thai_dh === 'HoanThanh';
                  const isCancelled = order.trang_thai_dh === 'DaHuy';
                  const isTransfer = String(order.phuong_thuc_tt || '').toLowerCase() === 'chuyển khoản';
                  const refundStatus = order.refund_request?.status || null;
                  const isRefundDone = refundStatus === 'DaHoan';
                  const hasRequestedRefund =
                    refundStatus === 'ChoHoan' || isRefundDone || refundRequestedIds.includes(order.ma_dh);

                  return (
                    <div key={order.ma_dh} style={{ display: 'flex', gap: '22px', alignItems: 'stretch', flexWrap: 'wrap' }}>
                      <div style={{ width: '126px', height: '166px', borderRadius: '4px', overflow: 'hidden', border: '1px solid #B99795', backgroundColor: '#FAF5F0', flexShrink: 0 }}>
                        <img
                          src={itemImg}
                          alt={itemTitle}
                          onError={(e) => {
                            if (e.currentTarget.src !== sampleDressImg) e.currentTarget.src = sampleDressImg;
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      </div>

                      <div style={{ flex: '1 1 320px', backgroundColor: '#ECE0D1', borderRadius: '20px', padding: '18px 24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '166px', boxSizing: 'border-box' }}>
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                            <h3 style={{ margin: '8px 0 8px 0', fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: '21px', fontWeight: '800', color: '#1E1413', textTransform: 'uppercase' }}>
                              {itemTitle}
                              {extraCount > 0 ? ` (+${extraCount} SP)` : ''}
                            </h3>
                            <span style={{ fontSize: '13.5px', fontWeight: '700', color: statusMeta.color, whiteSpace: 'nowrap' }}>
                              {statusMeta.label}
                            </span>
                          </div>

                          <div style={{ fontSize: '13.5px', color: '#5C4D4B', lineHeight: 1.6 }}>
                            {order.ghi_chu && <div>{order.ghi_chu}</div>}
                            <div>
                              Ngày đặt: {formatDateShort(order.ngay_dat)} •{' '}
                              <strong>{Number(order.tong_thanh_toan).toLocaleString('vi-VN')} VND</strong> ({order.phuong_thuc_tt || 'COD'})
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                          {/* CHỈ đơn Chờ xác nhận mới có nút Hủy đơn */}
                          {isPending && (
                            <button
                              type="button"
                              disabled={cancellingOrderId === order.ma_dh}
                              onClick={() => handleCancelOrder(order)}
                              style={{
                                padding: '7px 18px',
                                borderRadius: '8px',
                                border: '1px solid #C95B5B',
                                backgroundColor: '#FFF5F5',
                                color: '#C53030',
                                fontSize: '13.5px',
                                fontWeight: '700',
                                cursor: cancellingOrderId === order.ma_dh ? 'wait' : 'pointer'
                              }}
                            >
                              {cancellingOrderId === order.ma_dh ? 'Đang hủy...' : 'Hủy đơn'}
                            </button>
                          )}

                          {/* Đơn Đã hủy: hiện Chi tiết hủy đơn + nút Yêu cầu hoàn tiền nếu là Chuyển khoản */}
                          {isCancelled && (
                            <>
                              {isTransfer && (
                                <button
                                  type="button"
                                  disabled={hasRequestedRefund}
                                  onClick={() => handleOpenRefundModal(order)}
                                  style={{
                                    padding: '7px 18px',
                                    borderRadius: '8px',
                                    border: isRefundDone
                                      ? '1px solid #81E6D9'
                                      : hasRequestedRefund
                                      ? '1px solid #F6E05E'
                                      : '1px solid #AF8383',
                                    backgroundColor: isRefundDone
                                      ? '#E6FFFA'
                                      : hasRequestedRefund
                                      ? '#FEFCBF'
                                      : '#F89AA8',
                                    color: isRefundDone
                                      ? '#2F855A'
                                      : hasRequestedRefund
                                      ? '#9A6700'
                                      : '#FFFFFF',
                                    fontSize: '13.5px',
                                    fontWeight: '700',
                                    cursor: hasRequestedRefund ? 'default' : 'pointer'
                                  }}
                                >
                                  {isRefundDone
                                    ? '✓ Đã hoàn tiền'
                                    : hasRequestedRefund
                                    ? 'Đã gửi yêu cầu hoàn tiền'
                                    : 'Yêu cầu hoàn tiền'}
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setSelectedCancelOrder(order)}
                                style={{ padding: '7px 18px', borderRadius: '8px', border: 'none', backgroundColor: '#E1CBB0', color: '#2B1E1D', fontSize: '13.5px', fontWeight: '700', cursor: 'pointer' }}
                              >
                                Chi tiết hủy đơn
                              </button>
                            </>
                          )}

                          {/* CHỈ đơn Đã hoàn tất hoặc Đã hủy mới có nút Mua lại */}
                          {(isCompleted || isCancelled) && (
                            <button
                              type="button"
                              onClick={() => handleBuyAgainFromOrder(order)}
                              style={{ padding: '7px 20px', borderRadius: '8px', border: 'none', backgroundColor: '#E1CBB0', color: '#2B1E1D', fontSize: '13.5px', fontWeight: '700', cursor: 'pointer' }}
                            >
                              Mua lại
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      ) : activeView === 'category' ? (
        <CategoryPageView
          key={selectedCategory}
          category={selectedCategory}
          products={displayedProducts}
          loading={loading}
          loadError={loadError}
          searchTerm={searchTerm}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onClearSearch={() => setSearchTerm('')}
          onRetry={fetchProducts}
          onGoHome={handleGoHome}
          onSelectCategory={handleSelectCategory}
          onSelectProduct={openProductDetail}
          categoryTabs={CATEGORY_TABS}
          fallbackImg={sampleDressImg}
        />
      ) : (
        <>
          {/* HERO SECTION */}
          <section style={{ width: '100%', maxWidth: '1400px', margin: '0 auto', padding: '10px 20px 34px 20px', boxSizing: 'border-box' }}>
            <div className="arent-hero-layout">
              <div onClick={() => handleSelectCategory('Tất cả')} style={{ flex: '0 0 auto', width: 'min(360px, 100%)', cursor: 'pointer' }}>
                <img src={heroCardImg} alt="Arent Dress Rental" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '18px' }} />
              </div>

              <div className="arent-hero-collage">
                <img src={floralTlImg} alt="" className="arent-floral-tl" />
                <img src={floralBrImg} alt="" className="arent-floral-br" />

                <button type="button" className="arent-category-item arent-cat-crown" onClick={() => handleSelectCategory('Vương miện')}>
                  <img src={catCrownImg} alt="Vương miện" style={{ width: 'clamp(118px, 12.5vw, 174px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">VƯƠNG MIỆN</span>
                </button>

                <button type="button" className="arent-category-item arent-cat-dress" onClick={() => handleSelectCategory('Trang phục')}>
                  <img src={catDressImg} alt="Trang phục" style={{ width: 'clamp(104px, 10.5vw, 144px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">TRANG PHỤC</span>
                </button>

                <button type="button" className="arent-category-item arent-cat-jewelry" onClick={() => handleSelectCategory('Trang sức')}>
                  <img src={catJewelryImg} alt="Trang sức" style={{ width: 'clamp(108px, 11vw, 152px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">TRANG SỨC</span>
                </button>

                <button type="button" className="arent-category-item arent-cat-hair" onClick={() => handleSelectCategory('Cài tóc')}>
                  <img src={catHairCombImg} alt="Cài tóc" style={{ width: 'clamp(120px, 12.5vw, 172px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">CÀI TÓC</span>
                </button>

                <button type="button" className="arent-category-item arent-cat-clutch" onClick={() => handleSelectCategory('Ví cầm tay')}>
                  <img src={catClutchImg} alt="Ví cầm tay" style={{ width: 'clamp(98px, 10vw, 138px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">VÍ CẦM TAY</span>
                </button>

                <button type="button" className="arent-category-item arent-cat-shoes" onClick={() => handleSelectCategory('Giày')}>
                  <img src={catShoesImg} alt="Giày" style={{ width: 'clamp(112px, 11.5vw, 154px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">GIÀY</span>
                </button>

                <button type="button" className="arent-category-item arent-cat-fan" onClick={() => handleSelectCategory('Phụ kiện')}>
                  <img src={catFanImg} alt="Phụ kiện" style={{ width: 'clamp(108px, 11vw, 148px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">PHỤ KIỆN</span>
                </button>
              </div>
            </div>
          </section>

          {/* DẢI HOA & TIÊU ĐỀ MỤC NỔI BẬT */}
          <main ref={featuredRef} style={{ width: '100%', maxWidth: '1320px', margin: '0 auto', padding: '44px 28px 96px 28px', boxSizing: 'border-box', flex: 1 }}>
            <div style={{ textAlign: 'center', marginBottom: '56px' }}>
              <img src={floralDividerImg} alt="" style={{ width: 'min(460px, 82%)', height: 'auto', display: 'block', margin: '0 auto 10px auto' }} />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '18px', maxWidth: '720px', margin: '0 auto' }}>
                <span aria-hidden="true" style={{ flex: 1, height: '1px', background: 'linear-gradient(90deg, transparent 0%, #C59B9B 100%)' }} />
                <span aria-hidden="true" style={{ color: '#AF8383', fontSize: '14px', lineHeight: 1 }}>✦</span>
                <h2 style={{ margin: 0, fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 'clamp(32px, 3.8vw, 46px)', fontWeight: '700', letterSpacing: '4px', color: '#6F3A3D', lineHeight: 1.1, textShadow: '0 2px 10px rgba(175, 131, 131, 0.22)', whiteSpace: 'nowrap' }}>
                  MỤC NỔI BẬT
                </h2>
                <span aria-hidden="true" style={{ color: '#AF8383', fontSize: '14px', lineHeight: 1 }}>✦</span>
                <span aria-hidden="true" style={{ flex: 1, height: '1px', background: 'linear-gradient(90deg, #C59B9B 0%, transparent 100%)' }} />
              </div>

              {(selectedCategory !== 'Tất cả' || searchTerm.trim() !== '') && (
                <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {selectedCategory !== 'Tất cả' && (
                    <button type="button" onClick={() => setSelectedCategory('Tất cả')} style={{ backgroundColor: '#AF8383', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '6px 14px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                      Danh mục: {selectedCategory} ✕
                    </button>
                  )}
                  {searchTerm.trim() !== '' && (
                    <button type="button" onClick={() => setSearchTerm('')} style={{ backgroundColor: '#D9D9D9', color: '#3B2827', border: 'none', borderRadius: '999px', padding: '6px 14px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                      Tìm: "{searchTerm}" ✕
                    </button>
                  )}
                </div>
              )}
            </div>

            {renderProductSection()}
          </main>
        </>
      )}

      {/* FOOTER */}
      <footer ref={footerRef} style={{ backgroundColor: '#D6C5BE', minHeight: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px 24px', color: '#5C4341', fontSize: '13px', fontWeight: '600' }}>
        <span>Arent Fashion • Cửa hàng thời trang & phụ kiện cao cấp</span>
      </footer>

      {/* MODAL YÊU CẦU HOÀN TIỀN */}
      {refundOrder && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 98 }} onClick={() => setRefundOrder(null)}>
          <div style={{ backgroundColor: '#FFFDFC', borderRadius: '18px', border: '2px solid #AF8383', maxWidth: '440px', width: '100%', padding: '24px 26px', boxShadow: '0 12px 32px rgba(0,0,0,0.2)' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 6px 0', color: '#733A3E', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Yêu cầu hoàn tiền đơn #{refundOrder.ma_dh}
            </h3>
            <p style={{ margin: '0 0 14px 0', fontSize: '13.5px', color: '#5C4341' }}>
              Số tiền hoàn dự kiến:{' '}
              <strong style={{ color: '#DB5898' }}>{Number(refundOrder.tong_thanh_toan).toLocaleString('vi-VN')} VND</strong>
            </p>

            <form onSubmit={handleSubmitRefundRequest} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ position: 'relative' }}>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>Tên ngân hàng *</label>
                <input
                  type="text"
                  autoComplete="off"
                  value={refundBankName}
                  onFocus={() => setShowBankSuggestions(true)}
                  onBlur={() => setShowBankSuggestions(false)}
                  onChange={(e) => {
                    setRefundBankName(e.target.value);
                    setShowBankSuggestions(true);
                  }}
                  placeholder="Techcombank, Vietcombank, MB..."
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13.5px', boxSizing: 'border-box' }}
                />

                {showBankSuggestions && bankSuggestions.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      right: 0,
                      backgroundColor: '#FFFDFC',
                      border: '1.5px solid #DFC9C5',
                      borderRadius: '10px',
                      boxShadow: '0 8px 20px rgba(75, 54, 53, 0.16)',
                      maxHeight: '210px',
                      overflowY: 'auto',
                      zIndex: 20,
                      padding: '4px'
                    }}
                  >
                    {bankSuggestions.map((bank) => (
                      <button
                        key={bank.code}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setRefundBankName(bank.name);
                          setShowBankSuggestions(false);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          background: 'none',
                          border: 'none',
                          borderRadius: '7px',
                          padding: '8px 10px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px'
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13.5px', fontWeight: '700', color: '#4B3635' }}>{bank.name}</div>
                          <div style={{ fontSize: '11.5px', color: '#8A6562', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {bank.fullName}
                          </div>
                        </div>
                        <span style={{ backgroundColor: '#F6ECEA', color: '#7D4441', borderRadius: '6px', padding: '2px 7px', fontSize: '11px', fontWeight: '700', flexShrink: 0 }}>
                          {bank.code}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>Số tài khoản nhận tiền *</label>
                <input type="text" value={refundAccountNo} onChange={(e) => setRefundAccountNo(e.target.value.replace(/\s+/g, ''))} placeholder="Nhập số tài khoản" style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13.5px', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '4px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>Tên chủ tài khoản *</label>
                <input type="text" value={refundAccountOwner} onChange={(e) => setRefundAccountOwner(e.target.value)} placeholder="Họ tên chủ tài khoản" style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13.5px', boxSizing: 'border-box' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setRefundOrder(null)} style={{ padding: '8px 18px', borderRadius: '999px', border: 'none', backgroundColor: '#D6C5BE', color: '#4B3635', fontWeight: '700', cursor: 'pointer' }}>
                  Hủy
                </button>
                <button type="submit" disabled={submittingRefund} style={{ padding: '8px 20px', borderRadius: '999px', border: 'none', backgroundColor: '#F89AA8', color: '#FFFFFF', fontWeight: '700', cursor: submittingRefund ? 'wait' : 'pointer', opacity: submittingRefund ? 0.7 : 1 }}>
                  {submittingRefund ? 'Đang gửi...' : 'Gửi yêu cầu hoàn tiền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CHI TIẾT HỦY ĐƠN */}
      {selectedCancelOrder && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 95 }} onClick={() => setSelectedCancelOrder(null)}>
          <div style={{ backgroundColor: '#FFFDFC', borderRadius: '18px', border: '2px solid #AF8383', maxWidth: '420px', width: '100%', padding: '24px 26px', boxShadow: '0 12px 32px rgba(0,0,0,0.2)' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 10px 0', color: '#C53030', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Chi tiết hủy đơn #{selectedCancelOrder.ma_dh}
            </h3>
            <div style={{ fontSize: '13.5px', color: '#4B3635', lineHeight: 1.65, marginBottom: '18px' }}>
              <div><strong>Trạng thái:</strong> Đã hủy</div>
              <div><strong>Ngày đặt:</strong> {formatDateShort(selectedCancelOrder.ngay_dat)}</div>
              <div><strong>Thanh toán:</strong> {selectedCancelOrder.phuong_thuc_tt || 'COD'}</div>
              <div><strong>Người nhận:</strong> {selectedCancelOrder.nguoi_nhan} ({selectedCancelOrder.sdt_nhan})</div>
              <div><strong>Địa chỉ:</strong> {selectedCancelOrder.dia_chi_giao}</div>
              <div><strong>Tổng tiền:</strong> {Number(selectedCancelOrder.tong_thanh_toan).toLocaleString('vi-VN')} VND</div>
              {selectedCancelOrder.ghi_chu && <div><strong>Ghi chú:</strong> {selectedCancelOrder.ghi_chu}</div>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => setSelectedCancelOrder(null)} style={{ padding: '8px 20px', borderRadius: '999px', border: 'none', backgroundColor: '#AF8383', color: '#FFFFFF', fontWeight: '700', cursor: 'pointer' }}>
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL XÁC NHẬN ĐẶT MUA NGAY */}
      {selectedProduct && showBuyNowModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 80 }} onClick={() => setShowBuyNowModal(false)}>
          <div style={{ backgroundColor: '#FFFDFC', borderRadius: '18px', border: '2px solid #AF8383', maxWidth: '480px', width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: '24px 28px', boxShadow: '0 12px 32px rgba(0,0,0,0.2)' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 6px 0', color: '#733A3E', fontSize: '21px', fontFamily: "'Playfair Display', Georgia, serif" }}>Xác nhận đặt mua</h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#4B3635' }}>
              <strong>{selectedProduct.ten_sp}</strong>
              {selectedSize ? <> • Size: <strong>{selectedSize}</strong></> : null} • SL: <strong>{quantity}</strong>
            </p>

            <form onSubmit={handlePurchaseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>Họ và tên người nhận *</label>
                <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Nhập họ tên" style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }} />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>Số điện thoại *</label>
                <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="090..." maxLength={10} inputMode="numeric" style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }} />
              </div>

              {renderShippingAddressFields()}

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>Ghi chú (tùy chọn)</label>
                <input type="text" value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="VD: Giao giờ hành chính, gọi trước khi giao..." style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }} />
              </div>

              {renderLoyaltyDiscountBox(buyNowBeforeDiscount)}

              {renderPaymentSection(buyNowFinalTotal, buyNowTransferContent)}

              {renderOrderSummaryBox(buyNowTotal, buyNowDiscount, buyNowFinalTotal)}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowBuyNowModal(false)} style={{ padding: '9px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}>Hủy</button>
                <button type="submit" disabled={submittingOrder} style={{ padding: '9px 22px', backgroundColor: submittingOrder ? '#D6C6C4' : '#CD9593', color: '#fff', border: 'none', borderRadius: '999px', cursor: submittingOrder ? 'not-allowed' : 'pointer', fontWeight: '700' }}>
                  {submittingOrder ? 'Đang đặt...' : paymentMethod === 'Chuyển khoản' ? 'Tôi đã chuyển khoản' : 'Xác nhận đặt mua'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GIỎ HÀNG */}
      {showCartModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 80 }} onClick={() => setShowCartModal(false)}>
          <div style={{ backgroundColor: '#FFFDFC', borderRadius: '18px', border: '2px solid #AF8383', maxWidth: '480px', width: '100%', maxHeight: '92vh', overflowY: 'auto', padding: '24px 28px', boxShadow: '0 12px 32px rgba(0,0,0,0.2)' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 14px 0', color: '#733A3E', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Giỏ hàng của bạn ({totalCartCount})
            </h3>
            {cartItems.length === 0 ? (
              <p style={{ color: '#735754', fontSize: '14px' }}>Chưa có sản phẩm nào trong giỏ hàng.</p>
            ) : (
              <form onSubmit={handleCartCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '220px', overflowY: 'auto' }}>
                  {cartItems.map((item) => (
                    <div key={`${item.ma_sp}-${item.size || ''}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', backgroundColor: '#FFF2F2', borderRadius: '10px', gap: '10px' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '700', fontSize: '14px' }}>
                          {item.ten_sp} {item.size ? <span style={{ fontSize: '12px', color: '#735754' }}>(Size {item.size})</span> : null}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#DB5898' }}>{Number(item.gia_ban).toLocaleString('vi-VN')}VND</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button type="button" onClick={() => handleUpdateCartQty(item.ma_sp, item.size || '', -1)} style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #AF8383', background: '#fff', cursor: 'pointer', fontWeight: '700' }}>-</button>
                        <span style={{ minWidth: '18px', textAlign: 'center', fontWeight: '700', fontSize: '13px' }}>{item.quantity}</span>
                        <button type="button" onClick={() => handleUpdateCartQty(item.ma_sp, item.size || '', 1)} style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #AF8383', background: '#fff', cursor: 'pointer', fontWeight: '700' }}>+</button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCartItems((prev) => prev.filter((c) => !(c.ma_sp === item.ma_sp && (c.size || '') === (item.size || ''))))}
                        style={{ background: 'none', border: 'none', color: '#A94442', fontWeight: '700', cursor: 'pointer', fontSize: '12px' }}
                      >
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>

                <input type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Họ và tên người nhận *" style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }} />
                <input type="tel" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="Số điện thoại *" maxLength={10} inputMode="numeric" style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }} />
                {renderShippingAddressFields()}
                <input type="text" value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="Ghi chú đơn hàng (tùy chọn)" style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }} />

                {renderLoyaltyDiscountBox(cartBeforeDiscount)}

                {renderPaymentSection(cartFinalTotal, cartTransferContent)}

                {renderOrderSummaryBox(totalCartAmount, cartDiscount, cartFinalTotal)}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                  <button type="button" onClick={() => setShowCartModal(false)} style={{ padding: '8px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}>Đóng</button>
                  <button type="submit" disabled={submittingOrder} style={{ padding: '8px 22px', backgroundColor: submittingOrder ? '#D6C6C4' : '#CD9593', color: '#fff', border: 'none', borderRadius: '999px', cursor: submittingOrder ? 'not-allowed' : 'pointer', fontWeight: '700' }}>
                    {submittingOrder ? 'Đang đặt...' : paymentMethod === 'Chuyển khoản' ? 'Tôi đã chuyển khoản' : 'Đặt mua tất cả'}
                  </button>
                </div>
              </form>
            )}
            {cartItems.length === 0 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowCartModal(false)} style={{ padding: '8px 20px', backgroundColor: '#AF8383', color: '#fff', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}>Đóng</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LIGHTBOX PHÓNG TO ẢNH SẢN PHẨM */}
      {selectedProduct && isImageZoomed && (
        <div
          onClick={() => setIsImageZoomed(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(20, 12, 12, 0.84)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            zIndex: 120,
            cursor: 'zoom-out'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              maxWidth: '92vw',
              maxHeight: '90vh',
              cursor: 'default'
            }}
          >
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveImageIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
                }
                title="Ảnh trước"
                style={{
                  position: 'absolute',
                  left: '12px',
                  zIndex: 2,
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'rgba(255, 253, 252, 0.9)',
                  color: '#4B3635',
                  fontSize: '22px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ‹
              </button>
            )}

            <img
              src={mainImageSrc}
              alt={`${selectedProduct.ten_sp} - Phóng to`}
              onClick={() => setIsImageZoomed(false)}
              onError={(e) => {
                if (e.currentTarget.src !== sampleDressImg) e.currentTarget.src = sampleDressImg;
              }}
              style={{
                maxWidth: '88vw',
                maxHeight: '86vh',
                objectFit: 'contain',
                borderRadius: '10px',
                boxShadow: '0 16px 48px rgba(0, 0, 0, 0.45)',
                cursor: 'zoom-out',
                backgroundColor: '#111'
              }}
            />

            {gallery.length > 1 && (
              <button
                type="button"
                onClick={() => setActiveImageIndex((prev) => (prev + 1) % gallery.length)}
                title="Ảnh tiếp theo"
                style={{
                  position: 'absolute',
                  right: '12px',
                  zIndex: 2,
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  border: 'none',
                  backgroundColor: 'rgba(255, 253, 252, 0.9)',
                  color: '#4B3635',
                  fontSize: '22px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                ›
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsImageZoomed(false)}
              title="Đóng"
              style={{
                position: 'absolute',
                top: '-14px',
                right: '-14px',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '2px solid #FFFFFF',
                backgroundColor: '#F89AA8',
                color: '#FFFFFF',
                fontSize: '16px',
                fontWeight: '800',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* MODAL THÔNG BÁO CHỜ XÁC NHẬN ĐƠN */}
      {orderNotice && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 100 }} onClick={() => setOrderNotice(null)}>
          <div style={{ backgroundColor: '#FFFDFC', borderRadius: '20px', border: '2px solid #AF8383', maxWidth: '460px', width: '100%', padding: '28px 28px 24px 28px', boxShadow: '0 14px 36px rgba(0,0,0,0.22)', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#FEFCBF', color: '#975A16', border: '1px solid #F6E05E', borderRadius: '999px', padding: '6px 16px', fontSize: '13px', fontWeight: '700', marginBottom: '12px' }}>
              <span>⏳</span>
              <span>Chờ xác nhận đơn</span>
            </div>

            <h3 style={{ margin: '0 0 8px 0', color: '#733A3E', fontSize: '23px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Đặt hàng thành công{orderNotice.maDh ? ` (#${orderNotice.maDh})` : ''}!
            </h3>

            <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#5C4341', lineHeight: 1.55 }}>
              {orderNotice.paymentMethod === 'Chuyển khoản'
                ? 'Đơn hàng của bạn đang ở trạng thái chờ xác nhận. Cửa hàng sẽ kiểm tra chuyển khoản và sớm liên hệ giao hàng cho bạn!'
                : 'Đơn hàng của bạn đang ở trạng thái chờ xác nhận. Cửa hàng sẽ sớm liên hệ và giao hàng cho bạn!'}
            </p>

            <div style={{ backgroundColor: '#FFF6F4', border: '1px solid #E6D5D2', borderRadius: '12px', padding: '14px 16px', textAlign: 'left', fontSize: '13.5px', color: '#4B3635', lineHeight: 1.65, marginBottom: '20px' }}>
              <div><strong>Sản phẩm:</strong> {orderNotice.summary}</div>
              {Number(orderNotice.shippingFee) > 0 && (
                <div>
                  <strong>Phí vận chuyển (~{orderNotice.distanceKm || 1} km):</strong>{' '}
                  +{Number(orderNotice.shippingFee).toLocaleString('vi-VN')} VND
                </div>
              )}
              {Number(orderNotice.discount) > 0 && (
                <div><strong>Giảm giá:</strong> <strong style={{ color: '#2F855A' }}>-{Number(orderNotice.discount).toLocaleString('vi-VN')} VND</strong></div>
              )}
              <div><strong>Tổng tiền:</strong> <strong style={{ color: '#DB5898' }}>{Number(orderNotice.total).toLocaleString('vi-VN')} VND</strong></div>
              <div><strong>Thanh toán:</strong> {orderNotice.paymentMethod}</div>
              <div><strong>Người nhận:</strong> {orderNotice.customerName} ({orderNotice.customerPhone})</div>
              <div><strong>Địa chỉ giao:</strong> {orderNotice.shippingAddress}</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setOrderNotice(null);
                  handleOpenOrders('ChoXacNhan');
                }}
                style={{ minWidth: '140px', padding: '10px 22px', backgroundColor: '#F6E8DA', color: '#733A3E', border: '1px solid #AF8383', borderRadius: '999px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}
              >
                Xem đơn đã đặt
              </button>
              <button
                type="button"
                onClick={() => setOrderNotice(null)}
                style={{ minWidth: '120px', padding: '10px 24px', backgroundColor: '#AF8383', color: '#FFFFFF', border: 'none', borderRadius: '999px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserShop;