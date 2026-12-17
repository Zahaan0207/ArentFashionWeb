import VuongMienPage from './VuongMienPage';
import TrangPhucPage from './TrangPhucPage';
import TrangSucPage from './TrangSucPage';
import CaiTocPage from './CaiTocPage';
import ViCamTayPage from './ViCamTayPage';
import GiayPage from './GiayPage';
import PhuKienPage from './PhuKienPage';
import TatCaSanPhamPage from './TatCaSanPhamPage';

export function CategoryPageView({ category, ...props }) {
  switch (category) {
    case 'Vương miện':
      return <VuongMienPage {...props} />;
    case 'Trang phục':
      return <TrangPhucPage {...props} />;
    case 'Trang sức':
      return <TrangSucPage {...props} />;
    case 'Cài tóc':
      return <CaiTocPage {...props} />;
    case 'Ví cầm tay':
      return <ViCamTayPage {...props} />;
    case 'Giày':
      return <GiayPage {...props} />;
    case 'Phụ kiện':
      return <PhuKienPage {...props} />;
    default:
      return <TatCaSanPhamPage {...props} />;
  }
}

export default CategoryPageView;
