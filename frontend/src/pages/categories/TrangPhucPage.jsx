import CategoryPageLayout from './CategoryPageLayout';
import dressImg from '../../../Pictures/trang phục danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Đuôi cá', keywords: ['đuôi cá'] },
  { label: 'Công chúa', keywords: ['công chúa', 'xòe', 'bồng'] },
  { label: 'Dạ hội', keywords: ['dạ hội', 'ren', 'lụa'] },
  { label: 'Xẻ tà', keywords: ['xẻ tà', 'trễ vai'] }
];

function TrangPhucPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Trang phục"
      eyebrow="ARENT HAUTE COUTURE"
      title="TRANG PHỤC DẠ HỘI"
      subtitle="Bộ sưu tập váy dạ hội, đầm công chúa và thiết kế lụa ren cao cấp cắt may chuẩn phom dáng."
      heroImage={dressImg}
      accentBg="linear-gradient(135deg, #FFFDF9 0%, #F9EAE0 100%)"
      accentColor="#733A3E"
      borderColor="#E5CEC5"
      badgeBg="#FAF0E8"
      highlights={['Đủ size S • M • L', 'Chất liệu lụa & ren nhập', 'Tôn dáng sang trọng']}
      subFilters={SUB_FILTERS}
      stylingNote="Chọn size theo số đo eo & ngực hoặc bấm Hướng dẫn chọn size trong trang chi tiết váy."
    />
  );
}

export default TrangPhucPage;
