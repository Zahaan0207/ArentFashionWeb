import CategoryPageLayout from './CategoryPageLayout';
import crownImg from '../../../Pictures/vương miện danh mục.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Pha lê', keywords: ['pha lê', 'đá', 'crystal'] },
  { label: 'Ngọc trai', keywords: ['ngọc trai', 'trai', 'pearl'] },
  { label: 'Cổ điển', keywords: ['cổ điển', 'hoàng gia', 'rococo'] }
];

function VuongMienPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Vương miện"
      eyebrow="ARENT ROYAL TIARA"
      title="VƯƠNG MIỆN HOÀNG GIA"
      subtitle="Những thiết kế vương miện đính đá pha lê, ngọc trai và hoa pastel tinh xảo giúp bạn tỏa sáng như công chúa."
      heroImage={crownImg}
      accentBg="linear-gradient(135deg, #FFFDFC 0%, #FBE9EE 100%)"
      accentColor="#8B3D52"
      borderColor="#E8C7D0"
      badgeBg="#FFF4F7"
      highlights={['Đính đá bắt sáng', 'Khung hợp kim nhẹ', 'Phù hợp tóc búi & uốn lọn']}
      subFilters={SUB_FILTERS}
      stylingNote="Phối vương miện cùng đầm công chúa cổ vuông hoặc trễ vai để tôn phần xương quai xanh."
    />
  );
}

export default VuongMienPage;
