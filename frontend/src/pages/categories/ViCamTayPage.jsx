import CategoryPageLayout from './CategoryPageLayout';
import clutchImg from '../../../Pictures/ví cầm tay.png';

const SUB_FILTERS = [
  { label: 'Tất cả', keywords: [] },
  { label: 'Đính hoa', keywords: ['hoa', 'pastel'] },
  { label: 'Ngọc trai', keywords: ['ngọc trai', 'đá'] },
  { label: 'Dự tiệc', keywords: ['tiệc', 'cầm tay', 'ví'] }
];

function ViCamTayPage(props) {
  return (
    <CategoryPageLayout
      {...props}
      categoryKey="Ví cầm tay"
      eyebrow="ARENT EVENING CLUTCH"
      title="VÍ CẦM TAY DỰ TIỆC"
      subtitle="Những mẫu ví cầm tay tròn, ví ngọc trai và hoa nổi 3D tạo điểm nhấn kiêu sa cho buổi tiệc tối."
      heroImage={clutchImg}
      accentBg="linear-gradient(135deg, #FFFCFE 0%, #F5E6F0 100%)"
      accentColor="#7B3E61"
      borderColor="#E4C6D9"
      badgeBg="#FDF3F9"
      highlights={['Khóa kim loại ánh hồng', 'Đựng vừa điện thoại & son', 'Có dây xích đeo chéo']}
      subFilters={SUB_FILTERS}
      stylingNote="Chọn ví tông kem hoặc hồng pastel để dễ phối với hầu hết đầm dạ hội và giày ren."
    />
  );
}

export default ViCamTayPage;
