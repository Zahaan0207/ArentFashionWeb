import { useState, useEffect, useRef } from 'react';
import API from '../api/axios';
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

const DRESS_CATEGORIES = ['Tất cả', 'Trang phục'];
const ACCESSORY_CATEGORIES = ['Vương miện', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const JEWELRY_MATCHES = ['trang sức', 'dây chuyền', 'bông tai', 'lắc'];
const CATEGORY_TABS = ['Tất cả', 'Vương miện', 'Trang phục', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const SIZE_OPTIONS = ['S', 'M', 'L'];
const SHOE_SIZE_OPTIONS = ['35', '36', '37', '38', '39'];
const PHONE_REGEX = /^0\d{9}$/;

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

function UserShop({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [activeView, setActiveView] = useState('home'); // 'home' | 'category' | 'profile'
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'price-asc' | 'price-desc'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');

  const [openDropdown, setOpenDropdown] = useState(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [cartItems, setCartItems] = useState([]);

  // Trang chi tiết sản phẩm + gallery 3 ảnh
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showBuyNowModal, setShowBuyNowModal] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState(user?.fullName || user?.username || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [orderNote, setOrderNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD'); // 'COD' | 'Chuyển khoản'

  // Modal thông báo Chờ xác nhận đơn
  const [orderNotice, setOrderNotice] = useState(null);

  // State Đổi mật khẩu trong trang Thông tin tài khoản
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: '', text: '' });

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

  useEffect(() => {
    fetchProducts();
  }, []);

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
    setOldPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPasswordMsg({ type: '', text: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const isShoeProduct = (item) =>
    String(item?.ten_danh_muc || '').trim().toLowerCase() === 'giày';

  const needsSizeSelection = (item) => {
    const cat = String(item?.ten_danh_muc || '').trim().toLowerCase();
    return cat === 'trang phục' || cat === 'giày';
  };

  const openProductDetail = (item) => {
    setSelectedProduct(item);
    setActiveImageIndex(0);
    setSelectedSize(isShoeProduct(item) ? '35' : needsSizeSelection(item) ? 'S' : '');
    setQuantity(1);
    setShowSizeGuide(false);
    setShowBuyNowModal(false);
    setPaymentMethod('COD');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const validateOrderForm = () => {
    if (!customerName.trim() || !customerPhone.trim() || !shippingAddress.trim()) {
      alert('Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Địa chỉ giao hàng!');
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
        dia_chi_giao: shippingAddress.trim(),
        phuong_thuc_tt: paymentMethod,
        phi_van_chuyen: 0,
        ghi_chu: noteWithSize || null,
        items: [
          {
            ma_sp: selectedProduct.ma_sp,
            so_luong: quantity
          }
        ]
      });

      if (res.data.success) {
        const orderTotal = res.data.data?.tong_thanh_toan ?? Number(selectedProduct.gia_ban) * quantity;
        const sizeLabel = selectedSize ? ` (Size ${selectedSize})` : '';
        setOrderNotice({
          maDh: res.data.data?.ma_dh,
          summary: `${quantity}x "${selectedProduct.ten_sp}"${sizeLabel}`,
          total: orderTotal,
          paymentMethod,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: shippingAddress.trim()
        });
        setShowBuyNowModal(false);
        setQuantity(1);
        setOrderNote('');
        setPaymentMethod('COD');
        fetchProducts();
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
        dia_chi_giao: shippingAddress.trim(),
        phuong_thuc_tt: paymentMethod,
        phi_van_chuyen: 0,
        ghi_chu: fullNote,
        items: cartItems.map((item) => ({
          ma_sp: item.ma_sp,
          so_luong: item.quantity
        }))
      });

      if (res.data.success) {
        const orderTotal = res.data.data?.tong_thanh_toan ?? totalCartAmount;
        setOrderNotice({
          maDh: res.data.data?.ma_dh,
          summary: `${totalCartCount} sản phẩm (${sizeSummary})`,
          total: orderTotal,
          paymentMethod,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress: shippingAddress.trim()
        });
        setCartItems([]);
        setShowCartModal(false);
        setOrderNote('');
        setPaymentMethod('COD');
        fetchProducts();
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
          💵 Thanh toán COD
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
          🏦 Chuyển khoản QR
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
            <div>
              Ngân hàng: <strong>{BANK_INFO.bankName}</strong>
            </div>
            <div>
              Chủ TK: <strong>{BANK_INFO.accountName}</strong>
            </div>
            <div>
              Số TK: <strong>{BANK_INFO.accountNoDisplay}</strong>
            </div>
            <div>
              Số tiền:{' '}
              <strong style={{ color: '#DB5898' }}>
                {Number(amount).toLocaleString('vi-VN')} VND
              </strong>
            </div>
            <div>
              Nội dung: <strong>{transferContent}</strong>
            </div>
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

  const buyNowTotal = selectedProduct ? Number(selectedProduct.gia_ban) * quantity : 0;
  const buyNowTransferContent = `Arent ${selectedProduct?.ma_sku || ''} ${customerPhone || customerName || ''}`.trim();
  const cartTransferContent = `Arent GioHang ${customerPhone || customerName || ''}`.trim();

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
            style={{
              backgroundColor: '#AF8383',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '999px',
              padding: '8px 20px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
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
            style={{
              backgroundColor: '#AF8383',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '999px',
              padding: '9px 22px',
              cursor: 'pointer',
              fontWeight: '600'
            }}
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
            <article
              key={item.ma_sp}
              className="arent-product-card"
              onClick={() => openProductDetail(item)}
            >
              <div>
                <div style={{ padding: '12px 12px 0 12px' }}>
                  <div
                    style={{
                      width: '100%',
                      aspectRatio: '3 / 4',
                      overflow: 'hidden',
                      borderRadius: '12px',
                      backgroundColor: '#FAF5F0',
                      position: 'relative'
                    }}
                  >
                    <img
                      className="arent-product-img"
                      src={item.hinh_anh || sampleDressImg}
                      alt={item.ten_sp}
                      onError={(e) => {
                        if (e.currentTarget.src !== sampleDressImg) {
                          e.currentTarget.src = sampleDressImg;
                        }
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block'
                      }}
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
                <span
                  style={{
                    fontSize: '17px',
                    fontWeight: '800',
                    color: '#C84B82'
                  }}
                >
                  {Number(item.gia_ban).toLocaleString('vi-VN')} VND
                </span>
                <span className="arent-product-cta">
                  {isInactive ? 'Xem mẫu' : 'Mua ngay'}
                </span>
              </div>
            </article>
          );
        })}
      </section>
    );
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FFF2F2',
        color: '#4B3635',
        display: 'flex',
        flexDirection: 'column'
      }}
      onClick={() => {
        if (openDropdown) setOpenDropdown(null);
      }}
    >
      {/* NAVBAR */}
      <header
        style={{
          backgroundColor: '#AF8383',
          minHeight: '68px',
          width: '100%',
          position: 'sticky',
          top: 0,
          zIndex: 50,
          boxShadow: '0 2px 10px rgba(75, 54, 53, 0.14)'
        }}
      >
        <div
          style={{
            maxWidth: '1320px',
            margin: '0 auto',
            padding: '8px 28px',
            minHeight: '68px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '24px',
            boxSizing: 'border-box',
            flexWrap: 'wrap'
          }}
        >
          {/* TRÁI: LOGO */}
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              handleGoHome();
            }}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', flexShrink: 0 }}
            title="Trang chủ Arent Fashion"
          >
            <img
              src={logoImg}
              alt="Arent Fashion Crown"
              style={{ height: '46px', width: 'auto', objectFit: 'contain', display: 'block' }}
            />
          </button>

          {/* GIỮA: MENU ĐIỀU HƯỚNG CÂN ĐỐI */}
          <nav style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '32px', flex: '1 1 auto', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                style={navLinkStyle}
                onClick={() => setOpenDropdown(openDropdown === 'home' ? null : 'home')}
              >
                <span>Trang chủ</span>
                <span style={{ fontSize: '11px', lineHeight: 1 }}>▼</span>
              </button>
              {openDropdown === 'home' && (
                <div style={dropdownBoxStyle}>
                  <button
                    type="button"
                    onClick={() => handleSelectCategory('Tất cả')}
                    style={{
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#4B3635'
                    }}
                  >
                    Tất cả sản phẩm
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleGoHome();
                      setTimeout(() => featuredRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      padding: '8px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#4B3635'
                    }}
                  >
                    Mục nổi bật
                  </button>
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                style={navLinkStyle}
                onClick={() => setOpenDropdown(openDropdown === 'dress' ? null : 'dress')}
              >
                <span>Trang phục</span>
                <span style={{ fontSize: '11px', lineHeight: 1 }}>▼</span>
              </button>
              {openDropdown === 'dress' && (
                <div style={dropdownBoxStyle}>
                  {DRESS_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSelectCategory(cat)}
                      style={{
                        background: selectedCategory === cat ? '#F6EAE8' : 'none',
                        border: 'none',
                        textAlign: 'left',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#4B3635'
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                style={navLinkStyle}
                onClick={() => setOpenDropdown(openDropdown === 'accessory' ? null : 'accessory')}
              >
                <span>Phụ kiện</span>
                <span style={{ fontSize: '11px', lineHeight: 1 }}>▼</span>
              </button>
              {openDropdown === 'accessory' && (
                <div style={dropdownBoxStyle}>
                  {ACCESSORY_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSelectCategory(cat)}
                      style={{
                        background: selectedCategory === cat ? '#F6EAE8' : 'none',
                        border: 'none',
                        textAlign: 'left',
                        padding: '8px 12px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#4B3635'
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              style={navLinkStyle}
              onClick={() => footerRef.current?.scrollIntoView({ behavior: 'smooth' })}
            >
              Liên hệ
            </button>
          </nav>

          {/* PHẢI: TÌM KIẾM + GIỎ HÀNG + TÀI KHOẢN */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
            <div
              style={{
                backgroundColor: '#EBEBEB',
                borderRadius: '999px',
                height: '38px',
                width: 'min(280px, 46vw)',
                display: 'flex',
                alignItems: 'center',
                padding: '0 14px',
                gap: '8px',
                boxSizing: 'border-box'
              }}
            >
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
                style={{
                  border: 'none',
                  background: 'transparent',
                  width: '100%',
                  fontSize: '13px',
                  color: '#2F2F2F',
                  outline: 'none'
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setPaymentMethod('COD');
                setShowCartModal(true);
              }}
              style={{
                background: 'none',
                border: 'none',
                padding: '6px',
                cursor: 'pointer',
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Giỏ hàng"
            >
              <svg width="23" height="23" viewBox="0 0 24 24" fill="#FFFFFF">
                <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zM7.16 14.26l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 3.5H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 14.37 5.48 16 7 16h12v-2H7.42c-.14 0-.25-.11-.26-.24z" />
              </svg>
              {totalCartCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-1px',
                    right: '-3px',
                    backgroundColor: '#DB5898',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: '700',
                    borderRadius: '999px',
                    minWidth: '16px',
                    height: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0 4px'
                  }}
                >
                  {totalCartCount}
                </span>
              )}
            </button>

            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === 'account' ? null : 'account')}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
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

                  <button
                    type="button"
                    onClick={handleOpenProfile}
                    style={{
                      background: activeView === 'profile' ? '#F6EAE8' : 'none',
                      border: 'none',
                      textAlign: 'left',
                      padding: '9px 12px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: '#4B3635'
                    }}
                  >
                    Thông tin tài khoản
                  </button>

                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      style={{
                        background: 'none',
                        border: 'none',
                        borderTop: '1px solid #F1E3E0',
                        textAlign: 'left',
                        padding: '9px 12px',
                        borderRadius: '0 0 6px 6px',
                        cursor: 'pointer',
                        fontSize: '14px',
                        fontWeight: '700',
                        color: '#A94442'
                      }}
                    >
                      Đăng xuất
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* TRANG CHI TIẾT SẢN PHẨM (3 ẢNH BÊN TRÁI: 2 ẢNH NHỎ DỌC + 1 ẢNH PHÓNG TO CHÍNH) */}
      {selectedProduct ? (
        <main
          style={{
            width: '100%',
            maxWidth: '1320px',
            margin: '0 auto',
            padding: '28px 28px 72px 28px',
            boxSizing: 'border-box',
            flex: 1
          }}
        >
          <button
            type="button"
            onClick={() => setSelectedProduct(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#5C4341',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer',
              padding: '4px 0',
              marginBottom: '22px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>←</span>
            <span>{activeView === 'category' ? `Quay lại ${selectedCategory}` : 'Quay lại danh sách sản phẩm'}</span>
          </button>

          <div
            style={{
              display: 'flex',
              gap: '48px',
              alignItems: 'flex-start',
              flexWrap: 'wrap'
            }}
          >
            {/* BÊN TRÁI: 3 HÌNH */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                alignItems: 'flex-start',
                flex: '1 1 520px',
                maxWidth: '580px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  width: '115px',
                  flexShrink: 0
                }}
              >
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
                        if (e.currentTarget.src !== sampleDressImg) {
                          e.currentTarget.src = sampleDressImg;
                        }
                      }}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        display: 'block'
                      }}
                    />
                  </button>
                ))}
              </div>

              <div
                style={{
                  flex: 1,
                  aspectRatio: '3 / 4',
                  backgroundColor: '#FAF5F0',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  boxShadow: '0 6px 18px rgba(75, 54, 53, 0.12)',
                  position: 'relative'
                }}
              >
                <img
                  src={mainImageSrc}
                  alt={`${selectedProduct.ten_sp} - Ảnh ${activeImageIndex + 1}`}
                  onError={(e) => {
                    if (e.currentTarget.src !== sampleDressImg) {
                      e.currentTarget.src = sampleDressImg;
                    }
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block'
                  }}
                />
              </div>
            </div>

            {/* BÊN PHẢI: THÔNG TIN SẢN PHẨM */}
            <div
              style={{
                flex: '1 1 360px',
                maxWidth: '460px',
                paddingTop: '6px'
              }}
            >
              <h1
                style={{
                  margin: '0 0 12px 0',
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  fontSize: 'clamp(28px, 3.2vw, 38px)',
                  fontWeight: '700',
                  color: '#2B1E1D',
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  lineHeight: 1.2
                }}
              >
                {selectedProduct.ten_sp}
              </h1>

              <p
                style={{
                  margin: '0 0 22px 0',
                  fontSize: '14.5px',
                  color: '#5C4341',
                  lineHeight: 1.55
                }}
              >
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
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              cursor: 'pointer',
                              position: 'relative',
                              width: '34px',
                              height: '32px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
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
                            <span
                              style={{
                                position: 'absolute',
                                fontSize: sz.length > 1 ? '10px' : '11px',
                                fontWeight: '700',
                                color: '#2B1E1D',
                                marginTop: '-2px'
                              }}
                            >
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
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '14px',
                        color: '#3B2827',
                        fontWeight: '600'
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '1px 6px',
                          border: '1px solid #5C4341',
                          borderRadius: '3px',
                          fontSize: '11px'
                        }}
                      >
                        📏
                      </span>
                      <span>Hướng dẫn chọn size</span>
                    </button>

                    {showSizeGuide && (
                      <div
                        style={{
                          marginTop: '10px',
                          padding: '10px 14px',
                          backgroundColor: '#FFFDFC',
                          border: '1px solid #DFC9C5',
                          borderRadius: '10px',
                          fontSize: '12.5px',
                          color: '#5C4341',
                          lineHeight: 1.6
                        }}
                      >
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
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DFC9C5',
                    borderRadius: '999px',
                    padding: '4px 14px',
                    gap: '18px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#4B3635',
                      cursor: 'pointer',
                      padding: '2px 4px'
                    }}
                  >
                    -
                  </button>
                  <span style={{ fontSize: '14px', fontWeight: '700', minWidth: '16px', textAlign: 'center' }}>
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    style={{
                      background: 'none',
                      border: 'none',
                      fontSize: '16px',
                      fontWeight: '700',
                      color: '#4B3635',
                      cursor: 'pointer',
                      padding: '2px 4px'
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '340px' }}>
                <button
                  type="button"
                  disabled={Number(selectedProduct.trang_thai) === 0}
                  onClick={() => {
                    const finalSize = needsSizeSelection(selectedProduct) ? selectedSize : '';
                    handleAddToCart(selectedProduct, quantity, finalSize);
                    alert(
                      `Đã thêm ${quantity}x "${selectedProduct.ten_sp}"${finalSize ? ` (Size ${finalSize})` : ''} vào giỏ hàng!`
                    );
                  }}
                  style={{
                    width: '100%',
                    padding: '13px 20px',
                    backgroundColor: '#FFFFFF',
                    color: '#2B1E1D',
                    border: '1px solid #C8B4B0',
                    borderRadius: '999px',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: '17px',
                    fontWeight: '700',
                    cursor: Number(selectedProduct.trang_thai) === 0 ? 'not-allowed' : 'pointer'
                  }}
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
                  style={{
                    width: '100%',
                    padding: '13px 20px',
                    backgroundColor: Number(selectedProduct.trang_thai) === 0 ? '#D6C6C4' : '#D5C5BE',
                    color: '#2B1E1D',
                    border: 'none',
                    borderRadius: '999px',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: '17px',
                    fontWeight: '700',
                    cursor: Number(selectedProduct.trang_thai) === 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  {Number(selectedProduct.trang_thai) === 0 ? 'Ngừng bán' : 'Mua ngay'}
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : activeView === 'profile' ? (
        /* TRANG THÔNG TIN TÀI KHOẢN & ĐỔI MẬT KHẨU */
        <main
          style={{
            width: '100%',
            maxWidth: '960px',
            margin: '0 auto',
            padding: '28px 28px 80px 28px',
            boxSizing: 'border-box',
            flex: 1
          }}
        >
          <button
            type="button"
            onClick={handleGoHome}
            style={{
              background: 'none',
              border: 'none',
              color: '#5C4341',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              padding: '4px 0',
              marginBottom: '20px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span>←</span>
            <span>Quay lại Trang chủ</span>
          </button>

          <div
            style={{
              backgroundColor: '#FFFDFC',
              border: '1.5px solid #E6D5D2',
              borderRadius: '22px',
              padding: '28px 32px',
              boxShadow: '0 8px 24px rgba(140, 95, 92, 0.08)',
              marginBottom: '22px'
            }}
          >
            <h1
              style={{
                margin: '0 0 6px 0',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '32px',
                fontWeight: '700',
                color: '#733A3E'
              }}
            >
              Thông tin tài khoản
            </h1>
            <p style={{ margin: '0 0 22px 0', fontSize: '14px', color: '#735754' }}>
              Xem thông tin cá nhân và đổi mật khẩu tài khoản Arent Fashion của bạn.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '16px',
                backgroundColor: '#FFF6F4',
                border: '1px solid #EAD8D5',
                borderRadius: '14px',
                padding: '18px 20px'
              }}
            >
              <div>
                <div style={{ fontSize: '12px', color: '#8A6562', marginBottom: '4px' }}>Họ và tên</div>
                <div style={{ fontSize: '15px', fontWeight: '700', color: '#3B2827' }}>
                  {user?.fullName || '-'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#8A6562', marginBottom: '4px' }}>Tên đăng nhập</div>
                <div style={{ fontSize: '15px', fontWeight: '700', color: '#3B2827' }}>
                  {user?.username || '-'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#8A6562', marginBottom: '4px' }}>Email</div>
                <div style={{ fontSize: '15px', fontWeight: '600', color: '#3B2827' }}>
                  {user?.email || 'Chưa cập nhật'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '12px', color: '#8A6562', marginBottom: '4px' }}>Số điện thoại</div>
                <div style={{ fontSize: '15px', fontWeight: '600', color: '#3B2827' }}>
                  {user?.phone || 'Chưa cập nhật'}
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={{ fontSize: '12px', color: '#8A6562', marginBottom: '4px' }}>Địa chỉ</div>
                <div style={{ fontSize: '15px', fontWeight: '600', color: '#3B2827' }}>
                  {user?.address || 'Chưa cập nhật'}
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFDFC',
              border: '1.5px solid #E6D5D2',
              borderRadius: '22px',
              padding: '28px 32px',
              boxShadow: '0 8px 24px rgba(140, 95, 92, 0.08)'
            }}
          >
            <h2
              style={{
                margin: '0 0 18px 0',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: '26px',
                fontWeight: '700',
                color: '#733A3E'
              }}
            >
              Đổi mật khẩu
            </h2>

            <form
              onSubmit={handleChangePassword}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '460px' }}
            >
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Mật khẩu hiện tại *
                </label>
                <input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid #DFC9C5', borderRadius: '10px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Mật khẩu mới *
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid #DFC9C5', borderRadius: '10px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Nhập lại mật khẩu mới *
                </label>
                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid #DFC9C5', borderRadius: '10px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              {passwordMsg.text && (
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: '700',
                    color: passwordMsg.type === 'success' ? '#2F855A' : '#C53030',
                    backgroundColor: passwordMsg.type === 'success' ? '#E6FFFA' : '#FFF5F5',
                    border: `1px solid ${passwordMsg.type === 'success' ? '#81E6D9' : '#FEB2B2'}`,
                    borderRadius: '10px',
                    padding: '9px 12px'
                  }}
                >
                  {passwordMsg.text}
                </div>
              )}

              <div style={{ marginTop: '4px' }}>
                <button
                  type="submit"
                  disabled={changingPassword}
                  style={{
                    padding: '10px 26px',
                    backgroundColor: changingPassword ? '#D6C6C4' : '#AF8383',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '999px',
                    fontSize: '14px',
                    fontWeight: '700',
                    cursor: changingPassword ? 'not-allowed' : 'pointer'
                  }}
                >
                  {changingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                </button>
              </div>
            </form>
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
          <section
            style={{
              width: '100%',
              maxWidth: '1400px',
              margin: '0 auto',
              padding: '10px 20px 34px 20px',
              boxSizing: 'border-box'
            }}
          >
            <div className="arent-hero-layout">
              <div
                onClick={() => handleSelectCategory('Tất cả')}
                style={{
                  flex: '0 0 auto',
                  width: 'min(360px, 100%)',
                  cursor: 'pointer'
                }}
              >
                <img
                  src={heroCardImg}
                  alt="Arent Dress Rental"
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    borderRadius: '18px'
                  }}
                />
              </div>

              <div className="arent-hero-collage">
                <img src={floralTlImg} alt="" className="arent-floral-tl" />
                <img src={floralBrImg} alt="" className="arent-floral-br" />

                <button
                  type="button"
                  className="arent-category-item arent-cat-crown"
                  onClick={() => handleSelectCategory('Vương miện')}
                >
                  <img src={catCrownImg} alt="Vương miện" style={{ width: 'clamp(118px, 12.5vw, 174px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">VƯƠNG MIỆN</span>
                </button>

                <button
                  type="button"
                  className="arent-category-item arent-cat-dress"
                  onClick={() => handleSelectCategory('Trang phục')}
                >
                  <img src={catDressImg} alt="Trang phục" style={{ width: 'clamp(104px, 10.5vw, 144px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">TRANG PHỤC</span>
                </button>

                <button
                  type="button"
                  className="arent-category-item arent-cat-jewelry"
                  onClick={() => handleSelectCategory('Trang sức')}
                >
                  <img src={catJewelryImg} alt="Trang sức" style={{ width: 'clamp(108px, 11vw, 152px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">TRANG SỨC</span>
                </button>

                <button
                  type="button"
                  className="arent-category-item arent-cat-hair"
                  onClick={() => handleSelectCategory('Cài tóc')}
                >
                  <img src={catHairCombImg} alt="Cài tóc" style={{ width: 'clamp(120px, 12.5vw, 172px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">CÀI TÓC</span>
                </button>

                <button
                  type="button"
                  className="arent-category-item arent-cat-clutch"
                  onClick={() => handleSelectCategory('Ví cầm tay')}
                >
                  <img src={catClutchImg} alt="Ví cầm tay" style={{ width: 'clamp(98px, 10vw, 138px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">VÍ CẦM TAY</span>
                </button>

                <button
                  type="button"
                  className="arent-category-item arent-cat-shoes"
                  onClick={() => handleSelectCategory('Giày')}
                >
                  <img src={catShoesImg} alt="Giày" style={{ width: 'clamp(112px, 11.5vw, 154px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">GIÀY</span>
                </button>

                <button
                  type="button"
                  className="arent-category-item arent-cat-fan"
                  onClick={() => handleSelectCategory('Phụ kiện')}
                >
                  <img src={catFanImg} alt="Phụ kiện" style={{ width: 'clamp(108px, 11vw, 148px)', height: 'auto', objectFit: 'contain' }} />
                  <span className="arent-category-label">PHỤ KIỆN</span>
                </button>
              </div>
            </div>
          </section>

          {/* DẢI HOA & TIÊU ĐỀ MỤC NỔI BẬT */}
          <main
            ref={featuredRef}
            style={{
              width: '100%',
              maxWidth: '1320px',
              margin: '0 auto',
              padding: '44px 28px 96px 28px',
              boxSizing: 'border-box',
              flex: 1
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '56px' }}>
              <img
                src={floralDividerImg}
                alt=""
                style={{
                  width: 'min(460px, 82%)',
                  height: 'auto',
                  display: 'block',
                  margin: '0 auto 10px auto'
                }}
              />

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '18px',
                  maxWidth: '720px',
                  margin: '0 auto'
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    flex: 1,
                    height: '1px',
                    background: 'linear-gradient(90deg, transparent 0%, #C59B9B 100%)'
                  }}
                />
                <span aria-hidden="true" style={{ color: '#AF8383', fontSize: '14px', lineHeight: 1 }}>
                  ✦
                </span>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: 'clamp(32px, 3.8vw, 46px)',
                    fontWeight: '700',
                    letterSpacing: '4px',
                    color: '#6F3A3D',
                    lineHeight: 1.1,
                    textShadow: '0 2px 10px rgba(175, 131, 131, 0.22)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  MỤC NỔI BẬT
                </h2>
                <span aria-hidden="true" style={{ color: '#AF8383', fontSize: '14px', lineHeight: 1 }}>
                  ✦
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    flex: 1,
                    height: '1px',
                    background: 'linear-gradient(90deg, #C59B9B 0%, transparent 100%)'
                  }}
                />
              </div>

              {(selectedCategory !== 'Tất cả' || searchTerm.trim() !== '') && (
                <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {selectedCategory !== 'Tất cả' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('Tất cả')}
                      style={{
                        backgroundColor: '#AF8383',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '999px',
                        padding: '6px 14px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Danh mục: {selectedCategory} ✕
                    </button>
                  )}
                  {searchTerm.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      style={{
                        backgroundColor: '#D9D9D9',
                        color: '#3B2827',
                        border: 'none',
                        borderRadius: '999px',
                        padding: '6px 14px',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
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
      <footer
        ref={footerRef}
        style={{
          backgroundColor: '#D6C5BE',
          minHeight: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px 24px',
          color: '#5C4341',
          fontSize: '13px',
          fontWeight: '600'
        }}
      >
        <span>Arent Fashion • Cửa hàng thời trang & phụ kiện cao cấp</span>
      </footer>

      {/* MODAL XÁC NHẬN ĐẶT MUA NGAY */}
      {selectedProduct && showBuyNowModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(59, 40, 39, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 80
          }}
          onClick={() => setShowBuyNowModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFDFC',
              borderRadius: '18px',
              border: '2px solid #AF8383',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '24px 28px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 6px 0', color: '#733A3E', fontSize: '21px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Xác nhận đặt mua
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#4B3635' }}>
              <strong>{selectedProduct.ten_sp}</strong>
              {selectedSize ? <> • Size: <strong>{selectedSize}</strong></> : null} • SL: <strong>{quantity}</strong>
            </p>

            <form onSubmit={handlePurchaseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Họ và tên người nhận *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nhập họ tên"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Số điện thoại *
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="090..."
                  maxLength={10}
                  inputMode="numeric"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Địa chỉ giao hàng *
                </label>
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP..."
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Ghi chú (tùy chọn)
                </label>
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="VD: Giao giờ hành chính, gọi trước khi giao..."
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px', boxSizing: 'border-box' }}
                />
              </div>

              {renderPaymentSection(buyNowTotal, buyNowTransferContent)}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #F1E3E0' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#634846' }}>Tổng thanh toán:</span>
                <span style={{ fontSize: '17px', fontWeight: '800', color: '#DB5898' }}>
                  {buyNowTotal.toLocaleString('vi-VN')}VND
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowBuyNowModal(false)}
                  style={{ padding: '9px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingOrder}
                  style={{
                    padding: '9px 22px',
                    backgroundColor: submittingOrder ? '#D6C6C4' : '#CD9593',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '999px',
                    cursor: submittingOrder ? 'not-allowed' : 'pointer',
                    fontWeight: '700'
                  }}
                >
                  {submittingOrder
                    ? 'Đang đặt...'
                    : paymentMethod === 'Chuyển khoản'
                      ? 'Tôi đã chuyển khoản'
                      : 'Xác nhận đặt mua'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL GIỎ HÀNG */}
      {showCartModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(59, 40, 39, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 80
          }}
          onClick={() => setShowCartModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFDFC',
              borderRadius: '18px',
              border: '2px solid #AF8383',
              maxWidth: '480px',
              width: '100%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '24px 28px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 14px 0', color: '#733A3E', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Giỏ hàng của bạn ({totalCartCount})
            </h3>
            {cartItems.length === 0 ? (
              <p style={{ color: '#735754', fontSize: '14px' }}>Chưa có sản phẩm nào trong giỏ hàng.</p>
            ) : (
              <form onSubmit={handleCartCheckout} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '220px', overflowY: 'auto' }}>
                  {cartItems.map((item) => (
                    <div
                      key={`${item.ma_sp}-${item.size || ''}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        backgroundColor: '#FFF2F2',
                        borderRadius: '10px',
                        gap: '10px'
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '700', fontSize: '14px' }}>
                          {item.ten_sp}{' '}
                          {item.size ? (
                            <span style={{ fontSize: '12px', color: '#735754' }}>(Size {item.size})</span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#DB5898' }}>
                          {Number(item.gia_ban).toLocaleString('vi-VN')}VND
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.ma_sp, item.size || '', -1)}
                          style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #AF8383', background: '#fff', cursor: 'pointer', fontWeight: '700' }}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '18px', textAlign: 'center', fontWeight: '700', fontSize: '13px' }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.ma_sp, item.size || '', 1)}
                          style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #AF8383', background: '#fff', cursor: 'pointer', fontWeight: '700' }}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCartItems((prev) =>
                            prev.filter(
                              (c) => !(c.ma_sp === item.ma_sp && (c.size || '') === (item.size || ''))
                            )
                          )
                        }
                        style={{ background: 'none', border: 'none', color: '#A94442', fontWeight: '700', cursor: 'pointer', fontSize: '12px' }}
                      >
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>

                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Họ và tên người nhận *"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }}
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Số điện thoại *"
                  maxLength={10}
                  inputMode="numeric"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }}
                />
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Địa chỉ giao hàng *"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }}
                />
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Ghi chú đơn hàng (tùy chọn)"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box' }}
                />

                {renderPaymentSection(totalCartAmount, cartTransferContent)}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #F1E3E0' }}>
                  <span style={{ fontSize: '14px', fontWeight: '700', color: '#634846' }}>Tổng cộng:</span>
                  <span style={{ fontSize: '17px', fontWeight: '800', color: '#DB5898' }}>
                    {totalCartAmount.toLocaleString('vi-VN')}VND
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setShowCartModal(false)}
                    style={{ padding: '8px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}
                  >
                    Đóng
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    style={{
                      padding: '8px 22px',
                      backgroundColor: submittingOrder ? '#D6C6C4' : '#CD9593',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '999px',
                      cursor: submittingOrder ? 'not-allowed' : 'pointer',
                      fontWeight: '700'
                    }}
                  >
                    {submittingOrder
                      ? 'Đang đặt...'
                      : paymentMethod === 'Chuyển khoản'
                        ? 'Tôi đã chuyển khoản'
                        : 'Đặt mua tất cả'}
                  </button>
                </div>
              </form>
            )}
            {cartItems.length === 0 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setShowCartModal(false)}
                  style={{ padding: '8px 20px', backgroundColor: '#AF8383', color: '#fff', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}
                >
                  Đóng
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL THÔNG BÁO CHỜ XÁC NHẬN ĐƠN */}
      {orderNotice && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(59, 40, 39, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            zIndex: 100
          }}
          onClick={() => setOrderNotice(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFDFC',
              borderRadius: '20px',
              border: '2px solid #AF8383',
              maxWidth: '460px',
              width: '100%',
              padding: '28px 28px 24px 28px',
              boxShadow: '0 14px 36px rgba(0,0,0,0.22)',
              textAlign: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#FEFCBF',
                color: '#975A16',
                border: '1px solid #F6E05E',
                borderRadius: '999px',
                padding: '6px 16px',
                fontSize: '13px',
                fontWeight: '700',
                marginBottom: '12px'
              }}
            >
              <span>⏳</span>
              <span>Chờ xác nhận đơn</span>
            </div>

            <h3
              style={{
                margin: '0 0 8px 0',
                color: '#733A3E',
                fontSize: '23px',
                fontFamily: "'Playfair Display', Georgia, serif"
              }}
            >
              Đặt hàng thành công{orderNotice.maDh ? ` (#${orderNotice.maDh})` : ''}!
            </h3>

            <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#5C4341', lineHeight: 1.55 }}>
              {orderNotice.paymentMethod === 'Chuyển khoản'
                ? 'Đơn hàng của bạn đang ở trạng thái chờ xác nhận. Cửa hàng sẽ kiểm tra chuyển khoản và sớm liên hệ giao hàng cho bạn!'
                : 'Đơn hàng của bạn đang ở trạng thái chờ xác nhận. Cửa hàng sẽ sớm liên hệ và giao hàng cho bạn!'}
            </p>

            <div
              style={{
                backgroundColor: '#FFF6F4',
                border: '1px solid #E6D5D2',
                borderRadius: '12px',
                padding: '14px 16px',
                textAlign: 'left',
                fontSize: '13.5px',
                color: '#4B3635',
                lineHeight: 1.65,
                marginBottom: '20px'
              }}
            >
              <div>
                <strong>Sản phẩm:</strong> {orderNotice.summary}
              </div>
              <div>
                <strong>Tổng tiền:</strong>{' '}
                <strong style={{ color: '#DB5898' }}>
                  {Number(orderNotice.total).toLocaleString('vi-VN')} VND
                </strong>
              </div>
              <div>
                <strong>Thanh toán:</strong> {orderNotice.paymentMethod}
              </div>
              <div>
                <strong>Người nhận:</strong> {orderNotice.customerName} ({orderNotice.customerPhone})
              </div>
              <div>
                <strong>Địa chỉ giao:</strong> {orderNotice.shippingAddress}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOrderNotice(null)}
              style={{
                minWidth: '140px',
                padding: '10px 28px',
                backgroundColor: '#AF8383',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '999px',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserShop;