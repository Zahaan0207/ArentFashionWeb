import CategoryPageLayout from './CategoryPageLayout';
import dressImg from '../../../Pictures/trang phục danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Váy & Đầm', keywords: ['váy', 'đầm'] },
  { label: 'Trang sức', keywords: ['dây chuyền', 'bông tai', 'lắc'] },
  { label: 'Phụ kiện & Giày', keywords: ['vương miện', 'cài', 'ví', 'giày', 'quạt'] }
];

function TatCaSanPhamPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Tất cả"
      eyebrow="ARENT COMPLETE ATELIER"
      title="TẤT CẢ SẢN PHẨM"
      subtitle="Khám phá trọn vẹn bộ sưu tập váy dạ hội, trang sức, vương miện, giày và phụ kiện cao cấp tại Arent Fashion."
      heroImage={dressImg}
      accentBg="linear-gradient(135deg, #FFFDFB 0%, #F9ECEA 100%)"
      accentColor="#6F3A3D"
      borderColor="#E5CECB"
      badgeBg="#F6E8DA"
      highlights={['Hàng thiết kế tuyển chọn', 'Giao hàng toàn quốc', 'Kiểm tra kỹ trước khi gửi']}
      subFilters={SUB_FILTERS}
      stylingNote="Bạn có thể chọn nhanh từng danh mục ở thanh bên dưới hoặc tìm theo tên, mã SKU trên thanh tìm kiếm."
    />
  );
}

export default TatCaSanPhamPage;
