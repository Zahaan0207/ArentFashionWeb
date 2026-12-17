import CategoryPageLayout from './CategoryPageLayout';
import fanImg from '../../../Pictures/quạt danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Quạt ren', keywords: ['quạt', 'ren'] },
  { label: 'Cài & Vương miện', keywords: ['cài', 'vương miện'] },
  { label: 'Trang sức & Ví', keywords: ['dây chuyền', 'bông tai', 'lắc', 'ví'] }
];

function PhuKienPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Phụ kiện"
      eyebrow="ARENT ROCOCO ACCESSORIES"
      title="PHỤ KIỆN HOÀN THIỆN"
      subtitle="Quạt ren lụa, găng tay, cài tóc và toàn bộ phụ kiện tinh tế hoàn thiện phong cách công chúa Rococo."
      heroImage={fanImg}
      accentBg="linear-gradient(135deg, #FFFDFC 0%, #F8E8E4 100%)"
      accentColor="#7B4340"
      borderColor="#E6C9C4"
      badgeBg="#FCF1EF"
      highlights={['Phối đồng bộ cùng váy', 'Chi tiết ren & nơ lụa', 'Thích hợp chụp ảnh & dự tiệc']}
      subFilters={SUB_FILTERS}
      stylingNote="Một chiếc quạt ren kèm găng tay hoặc ví cầm tay đồng tông sẽ nâng tầm tổng thể set đồ."
    />
  );
}

export default PhuKienPage;
