import CategoryPageLayout from './CategoryPageLayout';
import hairCombImg from '../../../Pictures/cài tóc danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Lược cài', keywords: ['lược', 'cài'] },
  { label: 'Hoa pastel', keywords: ['hoa', 'pastel'] },
  { label: 'Ngọc trai', keywords: ['ngọc trai', 'nơ'] }
];

function CaiTocPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Cài tóc"
      eyebrow="ARENT HAIR ATELIER"
      title="CÀI TÓC THỦ CÔNG"
      subtitle="Lược cài hoa hồng, kẹp ngọc trai và phụ kiện tóc đính kết thủ công mang nét dịu dàng, thơ mộng."
      heroImage={hairCombImg}
      accentBg="linear-gradient(135deg, #FFFDFD 0%, #FCEBF0 100%)"
      accentColor="#834357"
      borderColor="#EAC9D4"
      badgeBg="#FFF3F7"
      highlights={['Đính kết thủ công', 'Nhẹ êm không đau đầu', 'Tô điểm tóc tết & búi thấp']}
      subFilters={SUB_FILTERS}
      stylingNote="Cài lệch một bên thái dương hoặc ngay trên búi tóc thấp để tạo dáng Rococo mềm mại."
    />
  );
}

export default CaiTocPage;
