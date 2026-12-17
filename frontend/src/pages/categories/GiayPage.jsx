import CategoryPageLayout from './CategoryPageLayout';
import shoesImg from '../../../Pictures/giày danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Cao gót ren', keywords: ['ren', 'cao gót', 'gót'] },
  { label: 'Đính hoa', keywords: ['hoa', 'ngọc trai', 'đá'] },
  { label: 'Mũi nhọn', keywords: ['nhọn', 'công chúa'] }
];

function GiayPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Giày"
      eyebrow="ARENT BRIDAL & HEELS"
      title="GIÀY DỰ TIỆC CAO CẤP"
      subtitle="Giày cao gót ren hoa và mũi nhọn ánh nhũ êm chân, tôn chiều cao thanh thoát suốt buổi tiệc."
      heroImage={shoesImg}
      accentBg="linear-gradient(135deg, #FDFCFF 0%, #EFE7F5 100%)"
      accentColor="#634477"
      borderColor="#DACBE4"
      badgeBg="#F7F2FB"
      highlights={['Đủ size 35 • 36 • 37 • 38 • 39', 'Đệm lót êm ái', 'Gót thanh chống trượt']}
      subFilters={SUB_FILTERS}
      stylingNote="Với đầm dài chấm gót hoặc đuôi cá, gót 7–9cm giúp dáng bước đi thanh thoát và giữ tà váy gọn."
    />
  );
}

export default GiayPage;
