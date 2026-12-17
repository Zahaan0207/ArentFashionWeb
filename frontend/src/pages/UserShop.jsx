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

const DRESS_CATEGORIES = ['Tất cả', 'Trang phục'];
const ACCESSORY_CATEGORIES = ['Vương miện', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const ALL_ACCESSORY_MATCHES = [
  'vương miện',
  'trang sức',
  'dây chuyền',
  'bông tai',
  'cài tóc',
  'ví cầm tay',
  'giày',
  'giày phụ kiện',
  'phụ kiện'
];
const JEWELRY_MATCHES = ['trang sức', 'dây chuyền', 'bông tai', 'lắc'];
const CATEGORY_META = {
  'Tất cả': {
    title: 'TẤT CẢ SẢN PHẨM',
    subtitle: 'Toàn bộ bộ sưu tập váy dạ hội & phụ kiện cao cấp tại Arent Fashion',
    img: catDressImg
  },
  'Vương miện': {
    title: 'VƯƠNG MIỆN',
    subtitle: 'Vương miện đính đá, ngọc trai sang trọng chuẩn hoàng gia',
    img: catCrownImg
  },
  'Trang phục': {
    title: 'TRANG PHỤC',
    subtitle: 'Váy dạ hội, đầm công chúa thiết kế tinh xảo tôn dáng',
    img: catDressImg
  },
  'Trang sức': {
    title: 'TRANG SỨC',
    subtitle: 'Dây chuyền, bông tai & trang sức ngọc trai lấp lánh',
    img: catJewelryImg
  },
  'Cài tóc': {
    title: 'CÀI TÓC',
    subtitle: 'Lược cài, kẹp hoa thủ công tô điểm mái tóc dịu dàng',
    img: catHairCombImg
  },
  'Ví cầm tay': {
    title: 'VÍ CẦM TAY',
    subtitle: 'Ví cầm tay dự tiệc đính hoa & ngọc trai kiêu sa',
    img: catClutchImg
  },
  Giày: {
    title: 'GIÀY',
    subtitle: 'Giày cao gót ren hoa thanh lịch cho buổi tiệc hoàn hảo',
    img: catShoesImg
  },
  'Phụ kiện': {
    title: 'PHỤ KIỆN',
    subtitle: 'Quạt ren & phụ kiện dự tiệc phong cách Rococo tinh tế',
    img: catFanImg
  }
};
const CATEGORY_TABS = ['Tất cả', 'Vương miện', 'Trang phục', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const SIZE_OPTIONS = ['S', 'M', 'L'];
const SHOE_SIZE_OPTIONS = ['35', '36', '37', '38', '39'];
const PHONE_REGEX = /^0\d{9}$/;

function UserShop({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const [activeView, setActiveView] = useState('home'); // 'home' | 'category'
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'price-asc' | 'price-desc'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');

  const [openDropdown, setOpenDropdown] = useState(null);
  const [showCartModal, setShowCartModal] = useState(false);
  const [cartItems, setCartItems] = useState([]);

  // Trang chi tiết sản phẩm + gallery 3 ảnh
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('S');
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [showBuyNowModal, setShowBuyNowModal] = useState(false);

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

    const catName = String(item.ten_danh_muc || '').toLowerCase();
    const selectedLower = selectedCategory.toLowerCase();
    const matchCategory =
      selectedCategory === 'Tất cả'
        ? true
        : selectedLower === 'phụ kiện'
          ? ALL_ACCESSORY_MATCHES.includes(catName)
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

  const isShoeProduct = (item) =>
    String(item?.ten_danh_muc || '').trim().toLowerCase() === 'giày';

  const openProductDetail = (item) => {
    setSelectedProduct(item);
    setActiveImageIndex(0);
    setSelectedSize(isShoeProduct(item) ? '35' : 'S');
    setQuantity(1);
    setShowSizeGuide(false);
    setShowBuyNowModal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Lấy đủ 3 ảnh của sản phẩm (nếu ảnh 2 hoặc 3 chưa có thì dùng ảnh 1 để luôn hiển thị đủ 3 khung)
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
        .map((c) =>
          c.ma_sp === maSp && c.size === size ? { ...c, quantity: c.quantity + delta } : c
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
        ghi_chu: noteWithSize,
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
          `Đặt mua thành công đơn #${res.data.data?.ma_dh} (${quantity}x "${selectedProduct.ten_sp}" - Size ${selectedSize}, ${Number(orderTotal).toLocaleString('vi-VN')}VND) cho ${customerName.trim()} (${customerPhone.trim()}) tại "${shippingAddress.trim()}". Cửa hàng sẽ sớm giao hàng cho bạn!`
        );
        setShowBuyNowModal(false);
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

    const sizeSummary = cartItems.map((c) => `${c.ten_sp} (Size ${c.size || 'S'})`).join(', ');
    const fullNote = [sizeSummary, orderNote.trim()].filter(Boolean).join(' | ');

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
        ghi_chu: fullNote,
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

  const gallery = getProductGallery(selectedProduct);
  const mainImageSrc = gallery[activeImageIndex] || gallery[0];
  const thumbnailIndices = [0, 1, 2].filter((idx) => idx !== activeImageIndex);

  const activeCategoryMeta = CATEGORY_META[selectedCategory] || CATEGORY_META['Tất cả'];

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
              setSearchTerm('');
              handleGoHome();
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

      {/* TRANG CHI TIẾT SẢN PHẨM (3 ẢNH BÊN TRÁI: 2 ẢNH NHỎ DỌC + 1 ẢNH PHÓNG TO CHÍNH) */}
      {selectedProduct ? (
        <main
          style={{
            width: '100%',
            maxWidth: '1160px',
            margin: '0 auto',
            padding: '28px 32px 72px 32px',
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
            {/* BÊN TRÁI: 3 HÌNH (2 HÌNH THU NHỎ XẾP DỌC BÊN TRÁI + 1 HÌNH LỚN PHÓNG TO) */}
            <div
              style={{
                display: 'flex',
                gap: '16px',
                alignItems: 'flex-start',
                flex: '1 1 520px',
                maxWidth: '580px'
              }}
            >
              {/* CỘT 2 ẢNH NHỎ PHÍA BÊN TRÁI */}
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

              {/* KHUNG ẢNH PHÓNG TO CHÍNH (MẶC ĐỊNH LÀ ẢNH 1) */}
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

            {/* BÊN PHẢI: THÔNG TIN SẢN PHẨM & CHỌN SIZE / SỐ LƯỢNG / MUA */}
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

              {/* CHỌN SIZE (GIÀY: 35-39, TRANG PHỤC: S, M, L) */}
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

              {/* HƯỚNG DẪN CHỌN SIZE */}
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

              {/* SỐ LƯỢNG */}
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

              {/* 2 NÚT HÀNH ĐỘNG: THÊM VÀO GIỎ HÀNG & MUA NGAY */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '340px' }}>
                <button
                  type="button"
                  disabled={Number(selectedProduct.trang_thai) === 0}
                  onClick={() => {
                    handleAddToCart(selectedProduct, quantity, selectedSize);
                    alert(`Đã thêm ${quantity}x "${selectedProduct.ten_sp}" (Size ${selectedSize}) vào giỏ hàng!`);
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
                  onClick={() => setShowBuyNowModal(true)}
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
      ) : activeView === 'category' ? (
        /* TRANG SẢN PHẨM THEO DANH MỤC */
        <main
          style={{
            width: '100%',
            maxWidth: '1260px',
            margin: '0 auto',
            padding: '28px 28px 90px 28px',
            flex: 1
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '20px' }}>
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
                padding: '6px 0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>←</span>
              <span>Quay lại Trang chủ</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '13px', fontWeight: '600', color: '#735754' }}>Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: '1px solid #DFC9C5',
                  backgroundColor: '#FFFDFB',
                  color: '#4B3635',
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                <option value="default">Mặc định</option>
                <option value="price-asc">Giá: Thấp đến Cao</option>
                <option value="price-desc">Giá: Cao đến Thấp</option>
              </select>
            </div>
          </div>

          {/* Banner danh mục */}
          <section
            style={{
              backgroundColor: '#FFFDFB',
              border: '1.5px solid #E5CECB',
              borderRadius: '22px',
              padding: '22px 28px',
              marginBottom: '24px',
              boxShadow: '0 6px 18px rgba(140, 95, 92, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '24px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
              {activeCategoryMeta?.img && (
                <div
                  style={{
                    width: '92px',
                    height: '92px',
                    borderRadius: '50%',
                    backgroundColor: '#FFF2F2',
                    border: '1.5px solid #E5CECB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '10px',
                    flexShrink: 0
                  }}
                >
                  <img
                    src={activeCategoryMeta.img}
                    alt={activeCategoryMeta.title}
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                </div>
              )}
              <div>
                <h1
                  style={{
                    margin: '0 0 6px 0',
                    fontFamily: "'Cormorant Garamond', Georgia, serif",
                    fontSize: 'clamp(28px, 3.4vw, 38px)',
                    fontWeight: '700',
                    letterSpacing: '2px',
                    color: '#6F3A3D',
                    lineHeight: 1.1
                  }}
                >
                  {activeCategoryMeta?.title || selectedCategory.toUpperCase()}
                </h1>
                <p style={{ margin: 0, fontSize: '14px', color: '#735754' }}>
                  {activeCategoryMeta?.subtitle}
                </p>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#F6E8DA',
                color: '#6F3A3D',
                padding: '8px 18px',
                borderRadius: '999px',
                fontSize: '14px',
                fontWeight: '700',
                border: '1px solid #E5CECB'
              }}
            >
              {displayedProducts.length} sản phẩm
            </div>
          </section>

          {/* Thanh chuyển nhanh giữa các danh mục */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '32px' }}>
            {CATEGORY_TABS.map((cat) => {
              const isActive = selectedCategory.toLowerCase() === cat.toLowerCase();
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '999px',
                    border: isActive ? '1px solid #AF8383' : '1px solid #E5CECB',
                    backgroundColor: isActive ? '#AF8383' : '#FFFDFB',
                    color: isActive ? '#FFFFFF' : '#5C4341',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {renderProductSection()}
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
                    bottom: '12px',
                    right: '4px',
                    width: 'min(295px, 34%)',
                    height: 'auto',
                    pointerEvents: 'none',
                    zIndex: 0
                  }}
                />

                {/* HÀNG 1: VƯƠNG MIỆN & TRANG PHỤC */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-end',
                    gap: 'clamp(44px, 8vw, 110px)',
                    paddingLeft: 'min(130px, 12%)',
                    paddingRight: 'min(80px, 8%)'
                  }}
                >
                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Vương miện')}>
                    <img src={catCrownImg} alt="Vương miện" style={{ width: '188px', maxWidth: '30vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">VƯƠNG MIỆN</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Trang phục')}>
                    <img src={catDressImg} alt="Trang phục" style={{ width: '148px', maxWidth: '26vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">TRANG PHỤC</span>
                  </button>
                </div>

                {/* HÀNG 2: TRANG SỨC, CÀI TÓC, VÍ CẦM TAY */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-end',
                    gap: 'clamp(28px, 6vw, 82px)',
                    paddingLeft: 'min(60px, 5%)',
                    paddingRight: 'min(40px, 4%)'
                  }}
                >
                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Trang sức')}>
                    <img src={catJewelryImg} alt="Trang sức" style={{ width: '164px', maxWidth: '26vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">TRANG SỨC</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Cài tóc')}>
                    <img src={catHairCombImg} alt="Cài tóc" style={{ width: '182px', maxWidth: '28vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">CÀI TÓC</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Ví cầm tay')}>
                    <img src={catClutchImg} alt="Ví cầm tay" style={{ width: '146px', maxWidth: '24vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">VÍ CẦM TAY</span>
                  </button>
                </div>

                {/* HÀNG 3: GIÀY & PHỤ KIỆN */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'flex-end',
                    gap: 'clamp(44px, 9vw, 120px)',
                    paddingRight: 'min(90px, 8%)'
                  }}
                >
                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Giày')}>
                    <img src={catShoesImg} alt="Giày" style={{ width: '158px', maxWidth: '27vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">GIÀY</span>
                  </button>

                  <button type="button" className="arent-category-item" onClick={() => handleSelectCategory('Phụ kiện')}>
                    <img src={catFanImg} alt="Phụ kiện" style={{ width: '154px', maxWidth: '27vw', height: 'auto', objectFit: 'contain' }} />
                    <span className="arent-category-label">PHỤ KIỆN</span>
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

            {/* DANH SÁCH SẢN PHẨM */}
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
              maxWidth: '460px',
              width: '100%',
              padding: '24px 28px',
              boxShadow: '0 12px 32px rgba(0,0,0,0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 6px 0', color: '#733A3E', fontSize: '21px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Xác nhận đặt mua
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#4B3635' }}>
              <strong>{selectedProduct.ten_sp}</strong> • Size: <strong>{selectedSize}</strong> • SL: <strong>{quantity}</strong>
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

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #F1E3E0' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#634846' }}>Tổng thanh toán:</span>
                <span style={{ fontSize: '17px', fontWeight: '800', color: '#DB5898' }}>
                  {(Number(selectedProduct.gia_ban) * quantity).toLocaleString('vi-VN')}VND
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
                  {submittingOrder ? 'Đang đặt...' : 'Xác nhận đặt mua'}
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