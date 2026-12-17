import CategoryPageLayout from './CategoryPageLayout';
import jewelryImg from '../../../Pictures/trang sức danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Dây chuyền', keywords: ['dây chuyền', 'vòng cổ'] },
  { label: 'Bông tai', keywords: ['bông tai', 'hoa tai'] },
  { label: 'Lắc tay', keywords: ['lắc', 'vòng tay'] },
  { label: 'Ngọc trai', keywords: ['ngọc trai', 'lục bảo', 'vàng'] }
];

function TrangSucPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Trang sức"
      eyebrow="ARENT FINE JEWELRY"
      title="TRANG SỨC DỰ TIỆC"
      subtitle="Dây chuyền ngọc trai, bông tai đính đá và vòng tay pastel tạo điểm nhấn quý phái cho tổng thể trang phục."
      heroImage={jewelryImg}
      accentBg="linear-gradient(135deg, #FFFDF8 0%, #F6E9DA 100%)"
      accentColor="#7A4B3A"
      borderColor="#E4CFC0"
      badgeBg="#FDF5EC"
      highlights={['Ngọc trai & đá pha lê', 'Chống xỉn màu tốt', 'Kèm hộp nhung bảo quản']}
      subFilters={SUB_FILTERS}
      stylingNote="Váy cổ chữ V hợp dây chuyền giọt nước; váy trễ vai hợp choker ngọc trai mảnh."
    />
  );
}

export default TrangSucPage;
