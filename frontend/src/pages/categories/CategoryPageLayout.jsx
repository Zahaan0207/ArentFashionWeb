import { useState, useMemo } from 'react';

function CategoryPageLayout({
  categoryKey,
  title,
  eyebrow,
  subtitle,
  heroImage,
  accentBg,
  accentColor = '#733A3E',
  borderColor = '#E5CECB',
  badgeBg = '#F6E8DA',
  highlights = [],
  subFilters = [],
  stylingNote,
  products = [],
  loading,
  loadError,
  searchTerm,
  sortBy,
  onSortChange,
  onClearSearch,
  onRetry,
  onGoHome,
  onSelectCategory,
  onSelectProduct,
  categoryTabs = [],
  fallbackImg
}) {
  const [activeSubFilter, setActiveSubFilter] = useState('Tất cả');

  const visibleProducts = useMemo(() => {
    const selectedObj = subFilters.find((f) => f.label === activeSubFilter);
    if (!selectedObj || !selectedObj.keywords || selectedObj.keywords.length === 0) {
      return products;
    }
    return products.filter((item) => {
      const haystack = `${item.ten_sp || ''} ${item.mo_ta_chi_tiet || ''} ${item.ten_danh_muc || ''}`.toLowerCase();
      return selectedObj.keywords.some((kw) => haystack.includes(kw.toLowerCase()));
    });
  }, [products, subFilters, activeSubFilter]);

  return (
    <main
      style={{
        width: '100%',
        maxWidth: '1260px',
        margin: '0 auto',
        padding: '28px 28px 92px 28px',
        flex: 1
      }}
    >
      {/* Thanh điều hướng trên cùng */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px'
        }}
      >
        <button
          type="button"
          onClick={onGoHome}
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
            onChange={(e) => onSortChange(e.target.value)}
            style={{
              padding: '8px 14px',
              borderRadius: '999px',
              border: `1px solid ${borderColor}`,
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

      {/* Banner giao diện riêng của danh mục */}
      <section
        style={{
          background: accentBg || 'linear-gradient(135deg, #FFFDFB 0%, #F9ECEA 100%)',
          border: `1.5px solid ${borderColor}`,
          borderRadius: '24px',
          padding: '28px 32px',
          marginBottom: '24px',
          boxShadow: '0 8px 24px rgba(140, 95, 92, 0.09)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '28px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px', flex: '1 1 480px', flexWrap: 'wrap' }}>
          {heroImage && (
            <div
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '22px',
                backgroundColor: 'rgba(255, 255, 255, 0.78)',
                border: `1.5px solid ${borderColor}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '12px',
                flexShrink: 0,
                boxShadow: '0 6px 16px rgba(140, 95, 92, 0.1)'
              }}
            >
              <img
                src={heroImage}
                alt={title}
                style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
              />
            </div>
          )}

          <div style={{ flex: 1, minWidth: '240px' }}>
            {eyebrow && (
              <div
                style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  letterSpacing: '2.2px',
                  textTransform: 'uppercase',
                  color: accentColor,
                  marginBottom: '6px'
                }}
              >
                ✦ {eyebrow}
              </div>
            )}

            <h1
              style={{
                margin: '0 0 8px 0',
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                fontSize: 'clamp(30px, 3.6vw, 42px)',
                fontWeight: '700',
                letterSpacing: '2px',
                color: accentColor,
                lineHeight: 1.08
              }}
            >
              {title}
            </h1>

            <p style={{ margin: '0 0 14px 0', fontSize: '14px', color: '#5C4341', lineHeight: 1.55 }}>
              {subtitle}
            </p>

            {highlights.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {highlights.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      backgroundColor: badgeBg,
                      color: accentColor,
                      border: `1px solid ${borderColor}`,
                      borderRadius: '999px',
                      padding: '4px 12px',
                      fontSize: '12px',
                      fontWeight: '700'
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Số lượng + Gợi ý phối đồ */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '12px',
            maxWidth: '290px'
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              color: accentColor,
              padding: '8px 18px',
              borderRadius: '999px',
              fontSize: '14px',
              fontWeight: '700',
              border: `1px solid ${borderColor}`,
              boxShadow: '0 2px 8px rgba(140, 95, 92, 0.08)'
            }}
          >
            {visibleProducts.length} sản phẩm
          </div>

          {stylingNote && (
            <div
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.72)',
                border: `1px dashed ${borderColor}`,
                borderRadius: '14px',
                padding: '10px 14px',
                fontSize: '12px',
                color: '#5C4341',
                lineHeight: 1.5,
                textAlign: 'right'
              }}
            >
              <strong style={{ color: accentColor }}>Gợi ý Arent:</strong> {stylingNote}
            </div>
          )}
        </div>
      </section>

      {/* Bộ lọc chi tiết riêng theo từng danh mục */}
      {subFilters.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
            marginBottom: '16px'
          }}
        >
          <span style={{ fontSize: '13px', fontWeight: '700', color: '#735754' }}>Lọc nhanh:</span>
          {subFilters.map((sf) => {
            const isActive = activeSubFilter === sf.label;
            return (
              <button
                key={sf.label}
                type="button"
                onClick={() => setActiveSubFilter(sf.label)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '999px',
                  border: `1px solid ${isActive ? accentColor : borderColor}`,
                  backgroundColor: isActive ? accentColor : '#FFFFFF',
                  color: isActive ? '#FFFFFF' : '#5C4341',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {sf.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Thanh chuyển nhanh giữa các danh mục */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          marginBottom: '30px',
          paddingBottom: '16px',
          borderBottom: '1px solid #F0DFDC'
        }}
      >
        {categoryTabs.map((cat) => {
          const isActive = categoryKey.toLowerCase() === cat.toLowerCase();
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveSubFilter('Tất cả');
                onSelectCategory(cat);
              }}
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

      {/* Danh sách sản phẩm */}
      {loading ? (
        <p style={{ textAlign: 'center', color: '#735754', fontSize: '16px' }}>Đang tải bộ sưu tập...</p>
      ) : loadError ? (
        <div style={{ backgroundColor: '#FFFDFC', padding: '32px', border: '1px solid #DFC9C5', borderRadius: '16px', textAlign: 'center', color: '#A94442' }}>
          <p style={{ margin: '0 0 12px 0' }}>{loadError}</p>
          <button
            type="button"
            onClick={onRetry}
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
      ) : visibleProducts.length === 0 ? (
        <div style={{ backgroundColor: '#FFFDFC', padding: '44px 24px', border: '1px solid #E5CECB', borderRadius: '18px', textAlign: 'center', color: '#735754' }}>
          <p style={{ margin: '0 0 14px 0', fontSize: '16px' }}>
            Chưa có sản phẩm phù hợp với bộ lọc hiện tại{searchTerm ? ` ("${searchTerm}")` : ''}.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {activeSubFilter !== 'Tất cả' && (
              <button
                type="button"
                onClick={() => setActiveSubFilter('Tất cả')}
                style={{
                  backgroundColor: '#F6E8DA',
                  color: '#6F3A3D',
                  border: '1px solid #E5CECB',
                  borderRadius: '999px',
                  padding: '9px 20px',
                  cursor: 'pointer',
                  fontWeight: '700'
                }}
              >
                Bỏ lọc nhanh
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveSubFilter('Tất cả');
                onClearSearch();
                onSelectCategory('Tất cả');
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
              Xem tất cả sản phẩm
            </button>
          </div>
        </div>
      ) : (
        <section className="arent-product-grid">
          {visibleProducts.map((item) => {
            const isInactive = Number(item.trang_thai) === 0;

            return (
              <article
                key={item.ma_sp}
                className="arent-product-card"
                onClick={() => onSelectProduct(item)}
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
                        src={item.hinh_anh || fallbackImg}
                        alt={item.ten_sp}
                        onError={(e) => {
                          if (e.currentTarget.src !== fallbackImg) {
                            e.currentTarget.src = fallbackImg;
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
                            color: accentColor,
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
      )}
    </main>
  );
}

export default CategoryPageLayout;
