import { useState, useEffect, useRef } from 'react';
import API from '../api/axios';
import logoImg from '../../Pictures/logo.png';
import sampleDressImg from '../../Pictures/DDCAK.jpg';
import heroCardImg from '../assets/figma/hero-card.png';
import floralTlImg from '../assets/figma/floral-tl.png';
import floralBrImg from '../assets/figma/floral-br.png';
import floralDividerImg from '../assets/figma/floral-divider.png';
import catCrownImg from '../assets/figma/cat-crown.png';
import catDressImg from '../assets/figma/cat-dress.png';
import catNecklaceImg from '../assets/figma/cat-necklace.png';
import catBowImg from '../assets/figma/cat-bow.png';
import catEarringImg from '../assets/figma/cat-earring.png';
import catShoesImg from '../assets/figma/cat-shoes.png';
import catDoveImg from '../assets/figma/cat-dove.png';

const DRESS_CATEGORIES = ['Tất cả', 'Đầm dạ hội dài', 'Đầm xẻ tà', 'Đầm công chúa', 'Áo choàng lông thú'];
const ACCESSORY_CATEGORIES = ['Cài tóc', 'Dây chuyền', 'Bông tai', 'Giày'];
const PHONE_REGEX = /^0\d{9}$/;

function UserShop({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');

  const [openDropdown, setOpenDropdown] = useState(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [cartItems, setCartItems] = useState([]);

  // State trang chi tiết sản phẩm
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeDetailImage, setActiveDetailImage] = useState('');
  const [selectedSize, setSelectedSize] = useState('S');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showOrderFormModal, setShowOrderFormModal] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState(user?.fullName || user?.username || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [orderNote, setOrderNote] = useState('');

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

    const matchCategory =
      selectedCategory === 'Tất cả' ||
      String(item.ten_danh_muc || '').toLowerCase() === selectedCategory.toLowerCase() ||
      item.ten_sp?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
      item.mo_ta_chi_tiet?.toLowerCase().includes(selectedCategory.toLowerCase());

    return matchKeyword && matchCategory;
  });

  const handleOpenProductDetail = (item) => {
    setSelectedProduct(item);
    setActiveDetailImage(item.hinh_anh || sampleDressImg);
    setSelectedSize('S');
    setQuantity(1);
    setShowSizeGuide(false);
    setShowOrderFormModal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    setOpenDropdown(null);
    if (selectedProduct) {
      setSelectedProduct(null);
      setTimeout(() => {
        featuredRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      featuredRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalCartAmount = cartItems.reduce((sum, item) => sum + Number(item.gia_ban) * item.quantity, 0);

  const handleAddToCart = (item, qty = 1, size = 'S') => {
    setCartItems((prev) => {
      const existing = prev.find((c) => c.ma_sp === item.ma_sp && c.size === size);
      if (existing) {
        return prev.map((c) =>
          c.ma_sp === item.ma_sp && c.size === size ? { ...c, quantity: c.quantity + qty } : c
        );
      }
      return [...prev, { ...item, size, quantity: qty }];
    });
  };

  const handleUpdateCartQty = (maSp, size, delta) => {
    setCartItems((prev) =>
      prev
        .map((c) => (c.ma_sp === maSp && c.size === size ? { ...c, quantity: c.quantity + delta } : c))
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

    const noteWithSize = [`Size: ${selectedSize}`, orderNote.trim()].filter(Boolean).join(' - ');

    setSubmittingOrder(true);
    try {
      const res = await API.post('/api/donhang', {
        userId: user?.id,
        userEmail: user?.username,
        nguoi_nhan: customerName.trim(),
        sdt_nhan: customerPhone.trim(),
        dia_chi_giao: shippingAddress.trim(),
        phuong_thuc_tt: 'COD',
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
        alert(
          `Đặt lịch thành công đơn #${res.data.data?.ma_dh} (${quantity}x "${selectedProduct.ten_sp}" - Size ${selectedSize}, ${Number(orderTotal).toLocaleString('vi-VN')}VND) cho ${customerName.trim()} (${customerPhone.trim()}) tại "${shippingAddress.trim()}". Cửa hàng sẽ sớm liên hệ với bạn!`
        );
        setShowOrderFormModal(false);
        setSelectedProduct(null);
        setQuantity(1);
        setOrderNote('');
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
      .map((item) => `${item.ten_sp} (Size ${item.size || 'S'} x${item.quantity})`)
      .join(', ');
    const combinedNote = [sizeSummary, orderNote.trim()].filter(Boolean).join(' | ');

    setSubmittingOrder(true);
    try {
      const res = await API.post('/api/donhang', {
        userId: user?.id,
        userEmail: user?.username,
        nguoi_nhan: customerName.trim(),
        sdt_nhan: customerPhone.trim(),
        dia_chi_giao: shippingAddress.trim(),
        phuong_thuc_tt: 'COD',
        phi_van_chuyen: 0,
        ghi_chu: combinedNote || null,
        items: cartItems.map((item) => ({
          ma_sp: item.ma_sp,
          so_luong: item.quantity
        }))
      });

      if (res.data.success) {
        const orderTotal = res.data.data?.tong_thanh_toan ?? totalCartAmount;
        alert(
          `Đặt mua thành công đơn #${res.data.data?.ma_dh} (${totalCartCount} sản phẩm, ${Number(orderTotal).toLocaleString('vi-VN')}VND) cho ${customerName.trim()} (${customerPhone.trim()}) tại "${shippingAddress.trim()}". Cửa hàng sẽ sớm giao hàng cho bạn!`
        );
        setCartItems([]);
        setShowCartModal(false);
        setOrderNote('');
        fetchProducts();
      }
    } catch (err) {
      alert('Đặt hàng thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingOrder(false);
    }
  };

  const navLinkStyle = {
    background: 'none',
    border: 'none',
    color: '#FFFFFF',
    fontSize: '17px',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 6px',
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

  const detailThumbnails = selectedProduct
    ? [
        selectedProduct.hinh_anh || sampleDressImg,
        selectedProduct.hinh_anh_phu || selectedProduct.hinh_anh || sampleDressImg
      ]
    : [];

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
          padding: '8px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          position: 'sticky',
          top: 0,
          zIndex: 50
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '34px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setSelectedProduct(null);
              setSearchTerm('');
              setSelectedCategory('Tất cả');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center' }}
            title="Trang chủ Arent Fashion"
          >
            <img
              src={logoImg}
              alt="Arent Fashion Crown"
              style={{ height: '48px', width: 'auto', objectFit: 'contain' }}
            />
          </button>

          <nav style={{ display: 'flex', alignItems: 'center', gap: '26px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                style={navLinkStyle}
                onClick={() => setOpenDropdown(openDropdown === 'home' ? null : 'home')}
              >
                <span>Trang chủ</span>
                <span style={{ fontSize: '12px' }}>▼</span>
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
                      setOpenDropdown(null);
                      setSelectedProduct(null);
                      setTimeout(() => {
                        featuredRef.current?.scrollIntoView({ behavior: 'smooth' });
                      }, 60);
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
                <span style={{ fontSize: '12px' }}>▼</span>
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
                <span style={{ fontSize: '12px' }}>▼</span>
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
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              backgroundColor: '#D9D9D9',
              borderRadius: '999px',
              height: '36px',
              width: 'min(310px, 52vw)',
              display: 'flex',
              alignItems: 'center',
              padding: '0 14px',
              gap: '8px'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B3B3B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="arent-nav-search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (selectedProduct) setSelectedProduct(null);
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
            onClick={() => setShowCartModal(true)}
            style={{
              background: 'none',
              border: 'none',
              padding: '4px',
              cursor: 'pointer',
              position: 'relative',
              display: 'flex',
              alignItems: 'center'
            }}
            title="Giỏ hàng"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#1A1A1A">
              <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zm10 0c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2zM7.16 14.26l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0 0 20 3.5H5.21l-.94-2H1v2h2l3.6 7.59-1.35 2.44C4.52 14.37 5.48 16 7 16h12v-2H7.42c-.14 0-.25-.11-.26-.24z" />
            </svg>
            {totalCartCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-4px',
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
                padding: '4px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center'
              }}
              title={user?.username ? `Tài khoản: ${user.username}` : 'Tài khoản'}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </button>

            {openDropdown === 'account' && (
              <div style={{ ...dropdownBoxStyle, left: 'auto', right: 0, minWidth: '190px' }}>
                <div style={{ padding: '8px 12px', fontSize: '13px', color: '#735754', borderBottom: '1px solid #F1E3E0' }}>
                  Xin chào, <strong style={{ color: '#4B3635' }}>{user?.fullName || user?.username || 'Khách'}</strong>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    style={{
                      background: 'none',
                      border: 'none',
                      textAlign: 'left',
                      padding: '9px 12px',
                      borderRadius: '6px',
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
      </header>

      {/* NẾU ĐÃ CLICK VÀO SẢN PHẨM -> HIỂN THỊ TRANG CHI TIẾT SẢN PHẨM */}
      {selectedProduct ? (
        <main
          style={{
            width: '100%',
            maxWidth: '1240px',
            margin: '0 auto',
            padding: '28px 32px 64px 32px',
            flex: 1,
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            color: '#1F1716'
          }}
        >
          {/* Nút quay lại */}
          <div style={{ marginBottom: '22px' }}>
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#735754',
                fontSize: '15px',
                fontWeight: '600',
                cursor: 'pointer',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif'
              }}
            >
              ← Quay lại danh sách sản phẩm
            </button>
          </div>

          {/* Bố cục 3 cột giống thiết kế: Cột ảnh nhỏ trái - Ảnh chính giữa - Thông tin phải */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '34px',
              alignItems: 'flex-start'
            }}
          >
            {/* Cột 1: 2 ảnh nhỏ bên trái */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '36px',
                flex: '0 0 auto'
              }}
            >
              {detailThumbnails.map((imgSrc, idx) => {
                const isSelectedThumb = activeDetailImage === imgSrc;
                return (
                  <div
                    key={idx}
                    onClick={() => setActiveDetailImage(imgSrc)}
                    style={{
                      width: '108px',
                      height: '164px',
                      border: isSelectedThumb ? '2px solid #8A6562' : '1px solid #8C7B78',
                      backgroundColor: '#FAF5F0',
                      cursor: 'pointer',
                      overflow: 'hidden'
                    }}
                  >
                    <img
                      src={imgSrc}
                      alt={`${selectedProduct.ten_sp} ${idx + 1}`}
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
                );
              })}
            </div>

            {/* Cột 2: Ảnh lớn ở giữa */}
            <div
              style={{
                flex: '0 1 390px',
                width: '100%',
                maxWidth: '390px',
                aspectRatio: '3 / 4.2',
                border: '1px solid #8C7B78',
                backgroundColor: '#FAF5F0',
                overflow: 'hidden',
                position: 'relative'
              }}
            >
              <img
                src={activeDetailImage || selectedProduct.hinh_anh || sampleDressImg}
                alt={selectedProduct.ten_sp}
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
              {Number(selectedProduct.trang_thai) === 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    backgroundColor: 'rgba(197, 48, 48, 0.92)',
                    color: '#FFFFFF',
                    padding: '4px 10px',
                    fontSize: '12px',
                    fontWeight: '700',
                    fontFamily: 'Segoe UI, sans-serif'
                  }}
                >
                  Ngừng bán
                </span>
              )}
            </div>

            {/* Cột 3: Thông tin chi tiết bên phải */}
            <div
              style={{
                flex: '1 1 360px',
                paddingLeft: '8px',
                maxWidth: '540px'
              }}
            >
              <h1
                style={{
                  margin: '4px 0 8px 0',
                  fontSize: 'clamp(24px, 2.8vw, 31px)',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  color: '#1A1414',
                  lineHeight: 1.25
                }}
              >
                {selectedProduct.ten_sp}
              </h1>

              <p
                style={{
                  margin: '0 0 28px 0',
                  fontSize: '15px',
                  color: '#5C5251',
                  fontFamily: 'Segoe UI, Tahoma, Geneva, Verdana, sans-serif',
                  lineHeight: 1.5
                }}
              >
                {selectedProduct.mo_ta_chi_tiet || 'Với thiết kế dáng dài sang trọng, tôn dáng chuẩn dạ hội'}
              </p>

              <div style={{ fontSize: '19px', marginBottom: '14px', color: '#1F1716' }}>
                <span>Mã Số: </span>
                <span style={{ fontFamily: 'Segoe UI, sans-serif', fontSize: '17px' }}>
                  {selectedProduct.ma_sku}
                </span>
              </div>

              <div style={{ fontSize: '19px', marginBottom: '16px', color: '#1F1716' }}>
                <span>Giá: </span>
                <span>{Number(selectedProduct.gia_ban).toLocaleString('vi-VN')} VND</span>
              </div>

              {/* Chọn size trái tim S - M - L */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '18px' }}>
                <span style={{ fontSize: '19px' }}>Chọn size:</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                  {['S', 'M', 'L'].map((size) => {
                    const isActive = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setSelectedSize(size)}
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
                      >
                        <svg
                          width="34"
                          height="32"
                          viewBox="0 0 24 24"
                          fill={isActive ? '#D8CBC7' : '#FFFFFF'}
                          stroke="#1F1716"
                          strokeWidth="1.4"
                        >
                          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                        <span
                          style={{
                            position: 'absolute',
                            fontSize: '13px',
                            fontWeight: isActive ? '700' : '500',
                            color: '#1F1716',
                            paddingBottom: '2px'
                          }}
                        >
                          {size}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hướng dẫn chọn size */}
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
                    gap: '10px',
                    fontSize: '16px',
                    color: '#1F1716',
                    fontFamily: "'Cormorant Garamond', Georgia, serif"
                  }}
                >
                  <svg width="26" height="14" viewBox="0 0 32 16" fill="none" stroke="#1F1716" strokeWidth="1.2">
                    <rect x="1" y="1" width="30" height="14" />
                    <line x1="6" y1="1" x2="6" y2="6" />
                    <line x1="11" y1="1" x2="11" y2="5" />
                    <line x1="16" y1="1" x2="16" y2="7" />
                    <line x1="21" y1="1" x2="21" y2="5" />
                    <line x1="26" y1="1" x2="26" y2="6" />
                  </svg>
                  <span>Hướng dẫn chọn size</span>
                </button>

                {showSizeGuide && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '12px 14px',
                      backgroundColor: '#FFFDFC',
                      border: '1px solid #DFC9C5',
                      borderRadius: '10px',
                      fontSize: '13px',
                      fontFamily: 'Segoe UI, sans-serif',
                      color: '#4B3635',
                      lineHeight: 1.6
                    }}
                  >
                    <div><strong>Size S:</strong> Ngực 82–85cm | Eo 64–67cm | Mông 88–91cm</div>
                    <div><strong>Size M:</strong> Ngực 86–89cm | Eo 68–71cm | Mông 92–95cm</div>
                    <div><strong>Size L:</strong> Ngực 90–93cm | Eo 72–75cm | Mông 96–99cm</div>
                  </div>
                )}
              </div>

              {/* Số lượng */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '26px' }}>
                <span style={{ fontSize: '19px' }}>Số lượng:</span>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    border: '1px solid #C8B5B2',
                    borderRadius: '999px',
                    backgroundColor: '#FFFFFF',
                    height: '36px',
                    overflow: 'hidden'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => (q > 1 ? q - 1 : 1))}
                    style={{
                      width: '42px',
                      height: '100%',
                      border: 'none',
                      background: 'transparent',
                      fontSize: '18px',
                      cursor: 'pointer',
                      color: '#1F1716'
                    }}
                  >
                    −
                  </button>
                  <span
                    style={{
                      minWidth: '42px',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderLeft: '1px solid #C8B5B2',
                      borderRight: '1px solid #C8B5B2',
                      fontSize: '16px',
                      fontFamily: 'Segoe UI, sans-serif'
                    }}
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    style={{
                      width: '42px',
                      height: '100%',
                      border: 'none',
                      background: 'transparent',
                      fontSize: '18px',
                      cursor: 'pointer',
                      color: '#1F1716'
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              <div style={{ borderTop: '1px solid #E5D5D2', marginBottom: '26px', width: '100%' }} />

              {/* 2 nút hành động giống ảnh mẫu */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '286px' }}>
                <button
                  type="button"
                  disabled={Number(selectedProduct.trang_thai) === 0}
                  onClick={() => {
                    handleAddToCart(selectedProduct, quantity, selectedSize);
                    alert(`Đã thêm "${selectedProduct.ten_sp}" (Size ${selectedSize} × ${quantity}) vào giỏ hàng!`);
                  }}
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '999px',
                    border: '1px solid #C8B5B2',
                    backgroundColor: '#FFFFFF',
                    color: '#1F1716',
                    fontSize: '17px',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    cursor: Number(selectedProduct.trang_thai) === 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  Thêm vào giỏ hàng
                </button>

                <button
                  type="button"
                  disabled={Number(selectedProduct.trang_thai) === 0}
                  onClick={() => setShowOrderFormModal(true)}
                  style={{
                    width: '100%',
                    height: '44px',
                    borderRadius: '999px',
                    border: 'none',
                    backgroundColor: Number(selectedProduct.trang_thai) === 0 ? '#E2D8D5' : '#D8CBC7',
                    color: '#5C4B48',
                    fontSize: '17px',
                    fontWeight: '600',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    cursor: Number(selectedProduct.trang_thai) === 0 ? 'not-allowed' : 'pointer'
                  }}
                >
                  {Number(selectedProduct.trang_thai) === 0 ? 'Ngừng bán' : 'Đặt lịch ngay'}
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : (
        <>
          {/* HERO SECTION */}
          <section
            style={{
              width: '100%',
              maxWidth: '1440px',
              margin: '0 auto',
              padding: '8px 14px 34px 14px'
            }}
          >
            <div className="arent-hero-layout">
              <div
                onClick={() => handleSelectCategory('Tất cả')}
                style={{
                  flex: '0 0 auto',
                  width: 'min(394px, 100%)',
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

              <div
                style={{
                  flex: 1,
                  position: 'relative',
                  minHeight: '590px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '16px 40px 20px 40px',
                  overflow: 'hidden'
                }}
              >
                <img
                  src={floralTlImg}
                  alt=""
                  style={{
                    position: 'absolute',
                    top: '12px',
                    left: '4px',
                    width: 'min(295px, 34%)',
                    height: 'auto',
                    pointerEvents: 'none',
                    zIndex: 0
                  }}
                />

                <img
                  src={floralBrImg}
                  alt=""
                  style={{
                    position: 'absolute',
                    bottom: '0',
                    right: '0',
                    width: 'min(305px, 35%)',
                    height: 'auto',
                    pointerEvents: 'none',
                    zIndex: 0
                  }}
                />

                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-end',
                    gap: 'clamp(44px, 8vw, 110px)',
                    paddingLeft: 'min(140px, 14%)',
                    paddingRight: 'min(80px, 8%)'
                  }}
                >
                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Cài tóc')}>
                    <img src={catCrownImg} alt="Cài tóc" style={{ width: '152px', maxWidth: '28vw', height: 'auto' }} />
                    <span className="arent-category-label">CÀI TÓC</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Trang phục')}>
                    <img src={catDressImg} alt="Trang phục" style={{ width: '154px', maxWidth: '28vw', height: 'auto' }} />
                    <span className="arent-category-label">TRANG PHỤC</span>
                  </button>
                </div>

                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-end',
                    gap: 'clamp(28px, 6vw, 86px)',
                    paddingLeft: 'min(70px, 6%)',
                    paddingRight: 'min(40px, 4%)'
                  }}
                >
                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Dây chuyền')}>
                    <img src={catNecklaceImg} alt="Dây chuyền" style={{ width: '148px', maxWidth: '25vw', height: 'auto' }} />
                    <span className="arent-category-label">DÂY CHUYỀN</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Cài tóc')}>
                    <img src={catBowImg} alt="Cài tóc" style={{ width: '158px', maxWidth: '26vw', height: 'auto' }} />
                    <span className="arent-category-label">CÀI TÓC</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Bông tai')}>
                    <img src={catEarringImg} alt="Bông tai" style={{ width: '146px', maxWidth: '25vw', height: 'auto' }} />
                    <span className="arent-category-label">BÔNG TAI</span>
                  </button>
                </div>

                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-end',
                    gap: 'clamp(44px, 9vw, 130px)',
                    paddingRight: 'min(90px, 8%)'
                  }}
                >
                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Giày')}>
                    <img src={catShoesImg} alt="Giày" style={{ width: '164px', maxWidth: '28vw', height: 'auto' }} />
                    <span className="arent-category-label">GIÀY</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Cài tóc')}>
                    <img src={catDoveImg} alt="Cài tóc" style={{ width: '160px', maxWidth: '28vw', height: 'auto' }} />
                    <span className="arent-category-label">CÀI TÓC</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* DẢI HOA & TIÊU ĐỀ MỤC NỔI BẬT */}
          <main
            ref={featuredRef}
            style={{
              width: '100%',
              maxWidth: '1260px',
              margin: '0 auto',
              padding: '44px 28px 96px 28px',
              flex: 1
            }}
          >
            <div style={{ textAlign: 'center', marginBottom: '64px' }}>
              <img
                src={floralDividerImg}
                alt=""
                style={{
                  width: 'min(900px, 92%)',
                  height: 'auto',
                  display: 'block',
                  margin: '0 auto 22px auto'
                }}
              />

              <div style={{ position: 'relative', display: 'inline-block', userSelect: 'none' }}>
                <div
                  aria-hidden="true"
                  style={{
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: 'clamp(42px, 5vw, 66px)',
                    fontWeight: '700',
                    letterSpacing: '3px',
                    color: 'rgba(115, 58, 62, 0.16)',
                    lineHeight: 1,
                    transform: 'translateY(10px) scale(1.06)',
                    whiteSpace: 'nowrap'
                  }}
                >
                  MỤC NỔI BẬT
                </div>
                <h2
                  style={{
                    position: 'relative',
                    margin: 0,
                    marginTop: '-42px',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: 'clamp(36px, 4.3vw, 54px)',
                    fontWeight: '700',
                    letterSpacing: '2px',
                    color: '#733A3E',
                    lineHeight: 1.05
                  }}
                >
                  MỤC NỔI BẬT
                </h2>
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

            {/* DANH SÁCH SẢN PHẨM */}
            {loading ? (
              <p style={{ textAlign: 'center', color: '#735754', fontSize: '16px' }}>Đang tải bộ sưu tập...</p>
            ) : loadError ? (
              <div style={{ backgroundColor: '#FFFDFC', padding: '32px', border: '1px solid #DFC9C5', textAlign: 'center', color: '#A94442' }}>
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
            ) : filteredProducts.length === 0 ? (
              <div style={{ backgroundColor: '#FFFDFC', padding: '44px 24px', border: '1px solid #DFC9C5', textAlign: 'center', color: '#735754' }}>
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
            ) : (
              <section className="arent-product-grid">
                {filteredProducts.map((item) => {
                  const isInactive = Number(item.trang_thai) === 0;

                  return (
                    <article
                      key={item.ma_sp}
                      className="arent-product-card"
                      onClick={() => handleOpenProductDetail(item)}
                    >
                      <div>
                        <div
                          style={{
                            width: '76%',
                            margin: '0 auto',
                            aspectRatio: '3 / 4',
                            overflow: 'hidden',
                            backgroundColor: '#FAF5F0',
                            position: 'relative'
                          }}
                        >
                          <img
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
                          {isInactive && (
                            <span
                              style={{
                                position: 'absolute',
                                top: '10px',
                                right: '10px',
                                backgroundColor: 'rgba(197, 48, 48, 0.9)',
                                color: '#FFFFFF',
                                padding: '3px 8px',
                                fontSize: '11px',
                                fontWeight: '700'
                              }}
                            >
                              Ngừng bán
                            </span>
                          )}
                        </div>

                        <h3
                          style={{
                            margin: '24px 18px 18px 18px',
                            fontSize: '16px',
                            fontWeight: '600',
                            fontStyle: 'italic',
                            textAlign: 'center',
                            color: '#1A1A1A',
                            lineHeight: 1.4
                          }}
                        >
                          {item.ten_sp}
                        </h3>
                      </div>

                      <div
                        style={{
                          padding: '0 16px 16px 16px',
                          textAlign: 'right',
                          fontSize: '17px',
                          fontWeight: '800',
                          color: '#DB5898'
                        }}
                      >
                        {Number(item.gia_ban).toLocaleString('vi-VN')}VND
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </main>
        </>
      )}

      {/* FOOTER */}
      <footer
        ref={footerRef}
        style={{
          backgroundColor: selectedProduct ? '#AF8383' : '#D6C5BE',
          minHeight: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px 24px',
          color: selectedProduct ? '#FFFFFF' : '#5C4341',
          fontSize: '13px',
          fontWeight: '600'
        }}
      >
        <span>Arent Fashion • Cửa hàng thời trang & phụ kiện cao cấp</span>
      </footer>

      {/* MODAL NHẬP THÔNG TIN KHI BẤM "ĐẶT LỊCH NGAY" */}
      {selectedProduct && showOrderFormModal && (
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
          onClick={() => setShowOrderFormModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFDFC',
              borderRadius: '18px',
              border: '2px solid #AF8383',
              maxWidth: '460px',
              width: '100%',
              padding: '24px 28px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 6px 0', color: '#733A3E', fontSize: '21px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Đặt lịch / Đặt mua sản phẩm
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#4B3635' }}>
              <strong>{selectedProduct.ten_sp}</strong> ({selectedProduct.ma_sku}) • Size <strong>{selectedSize}</strong> • SL: <strong>{quantity}</strong>
            </p>

            <form onSubmit={handlePurchaseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Họ và tên *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nhập họ tên"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px' }}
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
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontSize: '13px', fontWeight: '700', color: '#634846' }}>
                  Địa chỉ giao hàng / nhận đồ *
                </label>
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/TP..."
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px' }}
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
                  placeholder="VD: Ngày cần nhận váy, số đo..."
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #F1E3E0' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#634846' }}>Tổng thanh toán:</span>
                <span style={{ fontSize: '17px', fontWeight: '800', color: '#DB5898' }}>
                  {(Number(selectedProduct.gia_ban) * quantity).toLocaleString('vi-VN')}VND
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setShowOrderFormModal(false)}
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
                  {submittingOrder ? 'Đang xác nhận...' : 'Xác nhận đặt lịch'}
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
              maxWidth: '470px',
              width: '100%',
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
                      key={`${item.ma_sp}-${item.size || 'S'}`}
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
                          {item.ten_sp} <span style={{ fontSize: '12px', color: '#735754' }}>(Size {item.size || 'S'})</span>
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: '700', color: '#DB5898' }}>
                          {Number(item.gia_ban).toLocaleString('vi-VN')}VND
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.ma_sp, item.size || 'S', -1)}
                          style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #AF8383', background: '#fff', cursor: 'pointer', fontWeight: '700' }}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '18px', textAlign: 'center', fontWeight: '700', fontSize: '13px' }}>
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateCartQty(item.ma_sp, item.size || 'S', 1)}
                          style={{ width: '24px', height: '24px', borderRadius: '50%', border: '1px solid #AF8383', background: '#fff', cursor: 'pointer', fontWeight: '700' }}
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setCartItems((prev) =>
                            prev.filter((c) => !(c.ma_sp === item.ma_sp && (c.size || 'S') === (item.size || 'S')))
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
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px' }}
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Số điện thoại *"
                  maxLength={10}
                  inputMode="numeric"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px' }}
                />
                <input
                  type="text"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Địa chỉ giao hàng *"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px' }}
                />
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Ghi chú đơn hàng (tùy chọn)"
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid #DFC9C5', borderRadius: '8px', fontSize: '13px' }}
                />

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
                    {submittingOrder ? 'Đang đặt...' : 'Đặt mua tất cả'}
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
    </div>
  );
}

export default UserShop;