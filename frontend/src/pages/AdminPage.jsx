import { useState, useEffect, useRef, Fragment } from 'react';
import API from '../api/axios';
import logoImg from '../../Pictures/logo.png';
import butterflyRightImg from '../assets/figma/butterfly-right.png';

const STATUS_OPTIONS = [
  { value: 1, label: 'Đang bán' },
  { value: 0, label: 'Ngừng bán' }
];

const USER_STATUS_OPTIONS = [
  { value: 1, label: 'Đang hoạt động' },
  { value: 0, label: 'Ngừng hoạt động' }
];

const ROLE_OPTIONS = [
  { value: 1, key: 'Admin', label: 'Quản trị viên', bg: '#FED7D7', color: '#9B2C2C' },
  { value: 2, key: 'NVBanHang', label: 'NV Bán hàng', bg: '#BEE3F8', color: '#2B6CB0' },
  { value: 3, key: 'KhachHang', label: 'Khách hàng', bg: '#C6F6D5', color: '#276749' }
];

const ORDER_STATUS_OPTIONS = [
  { value: 'ChoXacNhan', label: 'Chờ xác nhận', bg: '#FEFCBF', color: '#B7791F' },
  { value: 'DaXacNhan', label: 'Đã xác nhận', bg: '#BEE3F8', color: '#2B6CB0' },
  { value: 'DangGiao', label: 'Đang giao hàng', bg: '#E9D8FD', color: '#553C9A' },
  { value: 'HoanThanh', label: 'Hoàn thành', bg: '#E6FFFA', color: '#2F855A' },
  { value: 'DaHuy', label: 'Đã hủy', bg: '#FFF5F5', color: '#C53030' }
];

const PAYMENT_METHODS = ['COD', 'Chuyển khoản', 'Ví MoMo'];

const DEFAULT_CATEGORIES = ['Vương miện', 'Trang phục', 'Trang sức', 'Cài tóc', 'Ví cầm tay', 'Giày', 'Phụ kiện'];
const EXCLUDED_CATEGORIES = new Set(['dây chuyền', 'bông tai']);
const STAFF_ROLE_NAMES = ['NVBanHang'];
const FINALIZED_ORDER_STATUSES = new Set(['HoanThanh', 'DaHuy']);
const formatOrderCode = (seq) => `AR${String(seq).padStart(8, '0')}`;
const MAX_IMAGE_SIZE_BYTES = 3.4 * 1024 * 1024;
const PHONE_REGEX = /^0\d{9}$/;

const formatTitleCase = (str) =>
  String(str || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(
      (word) =>
        word.charAt(0).toLocaleUpperCase('vi-VN') +
        word.slice(1).toLocaleLowerCase('vi-VN')
    )
    .join(' ');

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

function AdminPage({ user, onLogout, mode = 'admin' }) {
  const cleanRoleName = String(user?.roleName || '').trim().toLowerCase();
  const isStaff =
    mode === 'nvbanhang' ||
    (user?.role !== 'admin' &&
      cleanRoleName !== 'admin' &&
      (user?.role === 'staff' || STAFF_ROLE_NAMES.some((r) => r.toLowerCase() === cleanRoleName)));
  const currentRoleLabel =
    ROLE_OPTIONS.find((r) => r.key.toLowerCase() === cleanRoleName)?.label ||
    (isStaff ? 'NV Bán hàng' : 'Quản trị viên');
  // 'dashboard' | 'sanpham' | 'donhang' | 'doanhthu' | 'nguoidung'
  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [topDropdown, setTopDropdown] = useState(null); // 'settings' | 'admin' | null

  // --- STATE SẢN PHẨM (HÀNG HÓA) ---
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [productStatusFilter, setProductStatusFilter] = useState('all'); // 'all' | 'active' | 'stopped' | 'out'

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingMaSp, setEditingMaSp] = useState(null);
  const [editingDisplayStt, setEditingDisplayStt] = useState(null);
  const [maSku, setMaSku] = useState('');
  const [tenSp, setTenSp] = useState('');
  const [tenDanhMuc, setTenDanhMuc] = useState(DEFAULT_CATEGORIES[0]);
  const [soLuongTon, setSoLuongTon] = useState(1);
  const [giaBan, setGiaBan] = useState('');
  const [hinhAnh, setHinhAnh] = useState('');
  const [hinhAnh2, setHinhAnh2] = useState('');
  const [hinhAnh3, setHinhAnh3] = useState('');
  const [moTaChiTiet, setMoTaChiTiet] = useState('');
  const [trangThai, setTrangThai] = useState(1);
  const [previewImage, setPreviewImage] = useState(null);

  const fileInputRef1 = useRef(null);
  const fileInputRef2 = useRef(null);
  const fileInputRef3 = useRef(null);

  // --- STATE ĐƠN HÀNG (GIAO DỊCH) ---
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderIdSearch, setOrderIdSearch] = useState('');
  const [orderProductSearch, setOrderProductSearch] = useState('');
  const [orderCustomerSearch, setOrderCustomerSearch] = useState('');
  const [orderTimeFilter, setOrderTimeFilter] = useState('all'); // 'all' | 'custom'
  const [orderDateFilter, setOrderDateFilter] = useState('');
  const [orderStatusChecks, setOrderStatusChecks] = useState([
    'ChoXacNhan',
    'DaXacNhan',
    'DangGiao',
    'HoanThanh'
  ]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [orderDetailTab, setOrderDetailTab] = useState('info'); // 'info' | 'payment'
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [completingRefundId, setCompletingRefundId] = useState(null);

  const [editingOrder, setEditingOrder] = useState(null);
  const [editOrderName, setEditOrderName] = useState('');
  const [editOrderPhone, setEditOrderPhone] = useState('');
  const [editOrderAddress, setEditOrderAddress] = useState('');
  const [editOrderPayment, setEditOrderPayment] = useState('COD');
  const [editOrderShipFee, setEditOrderShipFee] = useState(0);
  const [editOrderNote, setEditOrderNote] = useState('');
  const [savingOrderEdit, setSavingOrderEdit] = useState(false);

  // --- STATE NGƯỜI DÙNG ---
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [selectedRoleFilter, setSelectedRoleFilter] = useState('Tất cả');
  const [userStatusFilter, setUserStatusFilter] = useState('all'); // 'all' | '1' | '0'
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [deletingSelectedUsers, setDeletingSelectedUsers] = useState(false);

  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [editingUserOrder, setEditingUserOrder] = useState(null);
  const [editingIsCustomer, setEditingIsCustomer] = useState(false);
  const [hoTen, setHoTen] = useState('');
  const [tenDangNhapUser, setTenDangNhapUser] = useState('');
  const [emailUser, setEmailUser] = useState('');
  const [matKhauUser, setMatKhauUser] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [dienThoaiUser, setDienThoaiUser] = useState('');
  const [diaChiUser, setDiaChiUser] = useState('');
  const [maVaiTroUser, setMaVaiTroUser] = useState(3);
  const [trangThaiUser, setTrangThaiUser] = useState(1);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const [spRes, dmRes] = await Promise.all([
        API.get('/api/sanpham'),
        API.get('/api/sanpham/danhmuc').catch(() => ({ data: { success: false } }))
      ]);
      if (spRes.data.success) {
        const sortedData = [...spRes.data.data].sort((a, b) => Number(a.ma_sp) - Number(b.ma_sp));
        setProducts(sortedData);
      }
      if (dmRes.data?.success) {
        setCategories(dmRes.data.data);
      }
    } catch (err) {
      alert('Lỗi tải dữ liệu sản phẩm: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoadingOrders(true);
    try {
      const res = await API.get('/api/donhang');
      if (res.data.success) {
        const ascOrders = [...res.data.data]
          .sort((a, b) => Number(a.ma_dh) - Number(b.ma_dh))
          .map((order, idx) => ({
            ...order,
            displayOrderCode: formatOrderCode(idx + 1)
          }));
        setOrders(ascOrders.reverse());
      }
    } catch (err) {
      if (!silent) {
        alert('Lỗi tải danh sách đơn hàng: ' + (err.response?.data?.message || err.message));
      }
    } finally {
      if (!silent) setLoadingOrders(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await API.get('/api/nguoidung');
      if (res.data.success) {
        const sortedUsers = [...res.data.data].sort((a, b) => Number(a.ma_nd) - Number(b.ma_nd));
        setUsers(sortedUsers);
        const existingIdSet = new Set(sortedUsers.map((u) => Number(u.ma_nd)));
        setSelectedUserIds((prev) => prev.filter((id) => existingIdSet.has(id)));
      }
    } catch (err) {
      alert('Lỗi tải danh sách người dùng: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchOrders();
    if (!isStaff) {
      fetchUsers();
      const timer = setInterval(() => {
        fetchOrders(true);
      }, 15000);
      return () => clearInterval(timer);
    }
  }, [isStaff]);

  // --- LOGIC SẢN PHẨM ---
  const categoryList = Array.from(
    new Set([
      ...DEFAULT_CATEGORIES,
      ...categories.map((c) => c.ten_dm).filter(Boolean),
      ...products.map((item) => item.ten_danh_muc).filter(Boolean)
    ])
  ).filter((dm) => !EXCLUDED_CATEGORIES.has(dm.trim().toLowerCase()));

  const productsWithOrder = products.map((item, idx) => ({
    ...item,
    displayStt: idx + 1
  }));

  const filteredProducts = productsWithOrder.filter((item) => {
    const keyword = searchTerm.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      item.ten_sp?.toLowerCase().includes(keyword) ||
      item.ma_sku?.toLowerCase().includes(keyword) ||
      item.ten_danh_muc?.toLowerCase().includes(keyword) ||
      String(item.displayStt).includes(keyword);

    const matchCategory =
      selectedCategory === 'Tất cả' || item.ten_danh_muc === selectedCategory;

    const qty = Number(item.so_luong_ton ?? 0);
    const isActive = Number(item.trang_thai) === 1;
    const matchStatus =
      productStatusFilter === 'all'
        ? true
        : productStatusFilter === 'active'
          ? isActive && qty > 0
          : productStatusFilter === 'stopped'
            ? !isActive
            : qty <= 0;

    return matchKeyword && matchCategory && matchStatus;
  });

  const totalModels = products.length;
  const activeCount = products.filter((item) => Number(item.trang_thai) === 1).length;
  const pendingOrderCount = orders.filter((o) => o.trang_thai_dh === 'ChoXacNhan').length;
  const completedRevenue = orders
    .filter((o) => o.trang_thai_dh === 'HoanThanh')
    .reduce((sum, o) => sum + Number(o.tong_thanh_toan || 0), 0);
  const totalRevenue = orders
    .filter((o) => o.trang_thai_dh !== 'DaHuy')
    .reduce((sum, o) => sum + Number(o.tong_thanh_toan || 0), 0);

  const resetForm = () => {
    setEditingMaSp(null);
    setEditingDisplayStt(null);
    setMaSku('');
    setTenSp('');
    setTenDanhMuc(categoryList[0] || DEFAULT_CATEGORIES[0]);
    setSoLuongTon(1);
    setGiaBan('');
    setHinhAnh('');
    setHinhAnh2('');
    setHinhAnh3('');
    setMoTaChiTiet('');
    setTrangThai(1);
    if (fileInputRef1.current) fileInputRef1.current.value = '';
    if (fileInputRef2.current) fileInputRef2.current.value = '';
    if (fileInputRef3.current) fileInputRef3.current.value = '';
  };

  const openAddProductModal = () => {
    resetForm();
    setShowProductModal(true);
  };

  const handleFileChange = (slot) => (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP...)!');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      alert('Mỗi ảnh nên nhỏ hơn 1.5MB để lưu ổn định vào cơ sở dữ liệu!');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (slot === 1) setHinhAnh(reader.result);
        if (slot === 2) setHinhAnh2(reader.result);
        if (slot === 3) setHinhAnh3(reader.result);
      }
    };
    reader.onerror = () => alert('Không thể đọc file ảnh từ máy tính!');
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formattedTenSp = formatTitleCase(tenSp);
    if (!formattedTenSp || !giaBan) {
      return alert('Vui lòng điền đủ Tên sản phẩm và Giá bán!');
    }
    if (!tenDanhMuc.trim()) {
      return alert('Vui lòng chọn Tên danh mục!');
    }
    if (Number(giaBan) < 100000) {
      return alert('Giá sản phẩm phải từ 100.000 đ trở lên!');
    }
    if (Number(soLuongTon) < 0) {
      return alert('Số lượng tồn không được nhỏ hơn 0!');
    }

    const matchedCat = categories.find((c) => c.ten_dm === tenDanhMuc.trim());
    const payload = {
      ten_sp: formattedTenSp,
      ma_dm: matchedCat?.ma_dm || null,
      ten_danh_muc: tenDanhMuc.trim(),
      so_luong_ton: Number(soLuongTon),
      gia_ban: Number(giaBan),
      hinh_anh: hinhAnh.trim() || null,
      hinh_anh_2: hinhAnh2.trim() || null,
      hinh_anh_3: hinhAnh3.trim() || null,
      mo_ta_chi_tiet: moTaChiTiet.trim() || null,
      trang_thai: Number(trangThai)
    };

    try {
      if (editingMaSp) {
        if (isStaff) {
          return alert('Nhân viên chỉ được thêm sản phẩm mới, không được chỉnh sửa sản phẩm!');
        }
        await API.put(`/api/sanpham/${editingMaSp}`, payload);
        alert('Cập nhật sản phẩm thành công!');
      } else {
        await API.post('/api/sanpham', payload);
        alert('Thêm sản phẩm mới thành công!');
      }
      resetForm();
      setShowProductModal(false);
      fetchProducts();
    } catch (err) {
      alert('Lỗi: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleEdit = (item) => {
    if (isStaff) return;
    setEditingMaSp(item.ma_sp);
    setEditingDisplayStt(item.displayStt);
    setMaSku(item.ma_sku || '');
    setTenSp(item.ten_sp || '');
    const rawCategory = item.ten_danh_muc || DEFAULT_CATEGORIES[0];
    setTenDanhMuc(EXCLUDED_CATEGORIES.has(rawCategory.trim().toLowerCase()) ? 'Trang sức' : rawCategory);
    setSoLuongTon(item.so_luong_ton ?? 0);
    setGiaBan(item.gia_ban ?? '');
    setHinhAnh(item.hinh_anh || '');
    setHinhAnh2(item.hinh_anh_2 || '');
    setHinhAnh3(item.hinh_anh_3 || '');
    setMoTaChiTiet(item.mo_ta_chi_tiet || '');
    setTrangThai(item.trang_thai ?? 1);
    if (fileInputRef1.current) fileInputRef1.current.value = '';
    if (fileInputRef2.current) fileInputRef2.current.value = '';
    if (fileInputRef3.current) fileInputRef3.current.value = '';
    setShowProductModal(true);
  };

  const handleDelete = async (maSp) => {
    if (isStaff) return;
    if (!window.confirm('Bạn có chắc muốn xóa sản phẩm này?')) return;
    try {
      await API.delete(`/api/sanpham/${maSp}`);
      alert('Xóa thành công!');
      fetchProducts();
    } catch (err) {
      alert('Lỗi xóa: ' + (err.response?.data?.message || err.message));
    }
  };

  // --- LOGIC ĐƠN HÀNG (GIAO DỊCH) ---
  const toggleOrderStatusCheck = (statusVal) => {
    setOrderStatusChecks((prev) =>
      prev.includes(statusVal) ? prev.filter((s) => s !== statusVal) : [...prev, statusVal]
    );
  };

  const filteredOrders = orders.filter((o) => {
    const idKw = orderIdSearch.trim().toLowerCase();
    const matchId =
      !idKw ||
      String(o.ma_dh).includes(idKw) ||
      (o.displayOrderCode || formatOrderCode(o.ma_dh)).toLowerCase().includes(idKw);

    const prodKw = orderProductSearch.trim().toLowerCase();
    const matchProd =
      !prodKw ||
      (o.chi_tiet || []).some(
        (line) =>
          line.ten_sp?.toLowerCase().includes(prodKw) ||
          line.ma_sku?.toLowerCase().includes(prodKw)
      );

    const custKw = orderCustomerSearch.trim().toLowerCase();
    const matchCust =
      !custKw ||
      o.nguoi_nhan?.toLowerCase().includes(custKw) ||
      o.sdt_nhan?.includes(custKw) ||
      o.ten_khach_hang?.toLowerCase().includes(custKw) ||
      o.dia_chi_giao?.toLowerCase().includes(custKw);

    const matchStatus =
      orderStatusChecks.length === 0 || orderStatusChecks.includes(o.trang_thai_dh);

    let matchDate = true;
    if (orderTimeFilter === 'custom' && orderDateFilter && o.ngay_dat) {
      const d = new Date(o.ngay_dat);
      if (!Number.isNaN(d.getTime())) {
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        matchDate = `${yyyy}-${mm}-${dd}` === orderDateFilter;
      }
    }

    return matchId && matchProd && matchCust && matchStatus && matchDate;
  });

  const filteredOrdersTotal = filteredOrders.reduce(
    (sum, o) => sum + Number(o.tong_thanh_toan || 0),
    0
  );

  const refundNotifications = orders
    .filter((o) => Boolean(o.refund_request))
    .sort((a, b) => {
      const aPending = a.refund_request?.status === 'ChoHoan' ? 0 : 1;
      const bPending = b.refund_request?.status === 'ChoHoan' ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return new Date(b.refund_request?.requestedAt || b.ngay_dat || 0) - new Date(a.refund_request?.requestedAt || a.ngay_dat || 0);
    });
  const pendingRefundCount = refundNotifications.filter(
    (o) => o.refund_request?.status === 'ChoHoan'
  ).length;

  const handleCompleteRefund = async (order) => {
    if (!order || completingRefundId) return;
    const orderLabel = order.displayOrderCode || formatOrderCode(order.ma_dh);
    if (
      !window.confirm(
        `Xác nhận đã chuyển hoàn ${Number(order.tong_thanh_toan).toLocaleString('vi-VN')} đ cho đơn ${orderLabel} (${order.refund_request?.bankName} - ${order.refund_request?.accountNo})?`
      )
    ) {
      return;
    }
    setCompletingRefundId(order.ma_dh);
    try {
      await API.put(`/api/donhang/${order.ma_dh}/refund-complete`);
      await fetchOrders();
      alert(`Đã xác nhận hoàn tiền cho đơn ${orderLabel}!`);
    } catch (err) {
      alert('Lỗi xác nhận hoàn tiền: ' + (err.response?.data?.message || err.message));
    } finally {
      setCompletingRefundId(null);
    }
  };

  const handleOrderStatusChange = async (maDh, newStatus) => {
    const currentOrder = orders.find((o) => Number(o.ma_dh) === Number(maDh));
    if (isStaff && currentOrder && FINALIZED_ORDER_STATUSES.has(currentOrder.trang_thai_dh)) {
      return alert('Đơn hàng đã hoàn thành hoặc đã hủy — nhân viên không thể chỉnh sửa!');
    }
    setUpdatingOrderId(maDh);
    try {
      await API.put(`/api/donhang/${maDh}/status`, {
        trang_thai_dh: newStatus,
        ma_nv_duyet: user?.id || null
      });
      await Promise.all([fetchOrders(), fetchProducts()]);
      if (editingOrder && Number(editingOrder.ma_dh) === Number(maDh) && newStatus !== 'ChoXacNhan') {
        setEditingOrder(null);
      }
    } catch (err) {
      alert('Lỗi cập nhật trạng thái đơn: ' + (err.response?.data?.message || err.message));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const openEditOrderModal = (order) => {
    if (order.trang_thai_dh !== 'ChoXacNhan') {
      return alert('Chỉ được chỉnh sửa đơn hàng đang ở trạng thái "Chờ xác nhận"!');
    }
    setEditingOrder(order);
    setEditOrderName(order.nguoi_nhan || '');
    setEditOrderPhone(order.sdt_nhan || '');
    setEditOrderAddress(order.dia_chi_giao || '');
    setEditOrderPayment(order.phuong_thuc_tt || 'COD');
    setEditOrderShipFee(Number(order.phi_van_chuyen || 0));
    setEditOrderNote(order.ghi_chu || '');
  };

  const handleSaveOrderEdit = async (e) => {
    e.preventDefault();
    if (!editingOrder || savingOrderEdit) return;
    const cleanName = editOrderName.trim();
    const cleanPhone = editOrderPhone.trim();
    const cleanAddress = editOrderAddress.trim();
    if (!cleanName || !cleanPhone || !cleanAddress) {
      return alert('Vui lòng nhập đầy đủ Họ tên người nhận, Số điện thoại và Địa chỉ giao hàng!');
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      return alert('Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!');
    }

    setSavingOrderEdit(true);
    try {
      await API.put(`/api/donhang/${editingOrder.ma_dh}`, {
        nguoi_nhan: cleanName,
        sdt_nhan: cleanPhone,
        dia_chi_giao: cleanAddress,
        phuong_thuc_tt: editOrderPayment,
        phi_van_chuyen: Number(editOrderShipFee) >= 0 ? Number(editOrderShipFee) : 0,
        ghi_chu: editOrderNote.trim()
      });
      alert(`Đã cập nhật đơn hàng #${editingOrder.ma_dh}!`);
      setEditingOrder(null);
      fetchOrders();
    } catch (err) {
      alert('Lỗi sửa đơn hàng: ' + (err.response?.data?.message || err.message));
    } finally {
      setSavingOrderEdit(false);
    }
  };

  const handleDeleteOrder = async (order) => {
    if (order.trang_thai_dh !== 'ChoXacNhan') {
      return alert('Chỉ được xóa đơn hàng đang ở trạng thái "Chờ xác nhận"!');
    }
    const orderLabel = order.displayOrderCode || formatOrderCode(order.ma_dh);
    if (!window.confirm(`Bạn có chắc muốn xóa đơn hàng ${orderLabel} của "${order.nguoi_nhan}"?`)) {
      return;
    }
    try {
      await API.delete(`/api/donhang/${order.ma_dh}`);
      alert(`Đã xóa đơn hàng ${orderLabel}!`);
      if (Number(expandedOrderId) === Number(order.ma_dh)) setExpandedOrderId(null);
      await Promise.all([fetchOrders(), fetchProducts()]);
    } catch (err) {
      alert('Lỗi xóa đơn hàng: ' + (err.response?.data?.message || err.message));
    }
  };

  const getOrderStatusStyle = (statusValue) =>
    ORDER_STATUS_OPTIONS.find((s) => s.value === statusValue) || {
      label: statusValue,
      bg: '#EDF2F7',
      color: '#4A5568'
    };

  // --- LOGIC NGƯỜI DÙNG ---
  const usersWithOrder = users.map((u, idx) => ({
    ...u,
    displayOrder: idx + 1
  }));

  const filteredUsers = usersWithOrder.filter((u) => {
    const keyword = userSearchTerm.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      u.ho_ten?.toLowerCase().includes(keyword) ||
      u.ten_dang_nhap?.toLowerCase().includes(keyword) ||
      u.email?.toLowerCase().includes(keyword) ||
      u.dien_thoai?.includes(keyword) ||
      u.dia_chi?.toLowerCase().includes(keyword);

    const matchRole =
      selectedRoleFilter === 'Tất cả' ||
      String(u.ten_vaitro || '').trim() === selectedRoleFilter;

    const matchStatus =
      userStatusFilter === 'all' || String(Number(u.trang_thai ?? 1)) === userStatusFilter;

    return matchKeyword && matchRole && matchStatus;
  });

  const resetUserForm = () => {
    setEditingUserId(null);
    setEditingUserOrder(null);
    setEditingIsCustomer(false);
    setHoTen('');
    setTenDangNhapUser('');
    setEmailUser('');
    setMatKhauUser('');
    setShowPassword(false);
    setDienThoaiUser('');
    setDiaChiUser('');
    setMaVaiTroUser(3);
    setTrangThaiUser(1);
  };

  const openAddUserModal = () => {
    resetUserForm();
    setShowUserModal(true);
  };

  const handleUserPhoneChange = (e) => {
    setDienThoaiUser(e.target.value.replace(/\D/g, '').slice(0, 10));
  };

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    if (editingUserId && editingIsCustomer) {
      try {
        await API.put(`/api/nguoidung/${editingUserId}`, {
          trang_thai: Number(trangThaiUser)
        });
        alert('Cập nhật trạng thái khách hàng thành công!');
        resetUserForm();
        setShowUserModal(false);
        fetchUsers();
      } catch (err) {
        alert('Lỗi: ' + (err.response?.data?.message || err.message));
      }
      return;
    }

    const cleanName = formatTitleCase(hoTen);
    const cleanUsername = tenDangNhapUser.trim();
    const cleanEmail = emailUser.trim();
    const cleanPass = matKhauUser.trim();
    const cleanPhone = dienThoaiUser.trim();
    const cleanAddress = diaChiUser.trim();

    if (!cleanName || !cleanUsername || !cleanPass || !cleanPhone) {
      return alert('Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập, Mật khẩu và Số điện thoại!');
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      return alert('Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!');
    }

    const matchedRoleOption = ROLE_OPTIONS.find((r) => Number(r.value) === Number(maVaiTroUser));
    const payload = {
      ho_ten: cleanName,
      ten_dang_nhap: cleanUsername,
      email: cleanEmail || null,
      mat_khau: cleanPass,
      dien_thoai: cleanPhone,
      dia_chi: cleanAddress,
      ma_vaitro: Number(maVaiTroUser),
      ten_vaitro: matchedRoleOption?.key || 'KhachHang',
      trang_thai: Number(trangThaiUser)
    };

    try {
      if (editingUserId) {
        await API.put(`/api/nguoidung/${editingUserId}`, payload);
        alert('Cập nhật người dùng thành công!');
      } else {
        await API.post('/api/nguoidung', payload);
        alert('Thêm người dùng mới thành công!');
      }
      resetUserForm();
      setShowUserModal(false);
      fetchUsers();
    } catch (err) {
      alert('Lỗi: ' + (err.response?.data?.message || err.message));
    }
  };

  const isCustomerRole = (u) =>
    String(u?.ten_vaitro || '').trim().toLowerCase() === 'khachhang';

  const handleEditUser = (u) => {
    const targetIsCustomer = isCustomerRole(u);
    const matchedOption =
      ROLE_OPTIONS.find((r) => r.key === u.ten_vaitro) ||
      ROLE_OPTIONS.find((r) => Number(r.value) === Number(u.ma_vaitro));
    setEditingUserId(u.ma_nd);
    setEditingUserOrder(u.displayOrder);
    setEditingIsCustomer(targetIsCustomer);
    setHoTen(u.ho_ten || '');
    setTenDangNhapUser(u.ten_dang_nhap || '');
    setEmailUser(u.email || '');
    setMatKhauUser(targetIsCustomer ? '' : (u.mat_khau || ''));
    setShowPassword(false);
    setDienThoaiUser(u.dien_thoai || '');
    setDiaChiUser(u.dia_chi || '');
    setMaVaiTroUser(matchedOption ? matchedOption.value : 3);
    setTrangThaiUser(u.trang_thai ?? 1);
    setShowUserModal(true);
  };

  const isCurrentUserId = (userId) => Boolean(user?.id && Number(user.id) === Number(userId));

  const handleDeleteUser = async (u) => {
    if (isCurrentUserId(u.ma_nd)) {
      return alert('Bạn không thể xóa tài khoản Admin đang đăng nhập!');
    }
    if (!window.confirm(`Bạn có chắc muốn xóa người dùng "${u.ho_ten}" (${u.ten_dang_nhap})?`)) return;
    try {
      await API.delete(`/api/nguoidung/${u.ma_nd}`);
      alert('Xóa người dùng thành công!');
      fetchUsers();
    } catch (err) {
      alert('Lỗi xóa: ' + (err.response?.data?.message || err.message));
    }
  };

  const selectableUsers = filteredUsers.filter((u) => !isCurrentUserId(u.ma_nd));
  const allFilteredSelected =
    selectableUsers.length > 0 &&
    selectableUsers.every((u) => selectedUserIds.includes(Number(u.ma_nd)));

  const toggleSelectUser = (userId) => {
    const idNum = Number(userId);
    setSelectedUserIds((prev) =>
      prev.includes(idNum) ? prev.filter((id) => id !== idNum) : [...prev, idNum]
    );
  };

  const toggleSelectAllUsers = () => {
    if (allFilteredSelected) {
      const visibleSet = new Set(selectableUsers.map((u) => Number(u.ma_nd)));
      setSelectedUserIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedUserIds((prev) =>
        Array.from(new Set([...prev, ...selectableUsers.map((u) => Number(u.ma_nd))]))
      );
    }
  };

  const handleDeleteSelectedUsers = async () => {
    const targets = selectedUserIds.filter((id) => !isCurrentUserId(id));
    if (targets.length === 0) return;
    if (!window.confirm(`Bạn có chắc muốn xóa ${targets.length} người dùng đã chọn?`)) return;
    setDeletingSelectedUsers(true);
    let deletedCount = 0;
    const failedReasons = [];
    try {
      for (const id of targets) {
        try {
          await API.delete(`/api/nguoidung/${id}`);
          deletedCount += 1;
        } catch (err) {
          failedReasons.push(err.response?.data?.message || err.message);
        }
      }
      setSelectedUserIds([]);
      await fetchUsers();
      if (failedReasons.length > 0) {
        alert(`Đã xóa ${deletedCount}/${targets.length} người dùng. Lỗi: ${failedReasons[0]}`);
      } else {
        alert(`Đã xóa ${deletedCount} người dùng thành công!`);
      }
    } finally {
      setDeletingSelectedUsers(false);
    }
  };

  const getRoleLabel = (u) => {
    const found =
      ROLE_OPTIONS.find((r) => r.key === u.ten_vaitro) ||
      ROLE_OPTIONS.find((r) => Number(r.value) === Number(u.ma_vaitro));
    return found?.label || u.ten_vaitro || 'Khách hàng';
  };

  // --- SHARED STYLE TOKENS MATCHING FIGMA ---
  const filterPillHeaderStyle = {
    backgroundColor: '#9E7777',
    color: '#FFFFFF',
    borderRadius: '999px',
    padding: '7px 14px',
    fontSize: '13.5px',
    fontWeight: '700',
    letterSpacing: '0.2px'
  };

  const filterPillInputStyle = {
    width: '100%',
    padding: '7px 14px',
    borderRadius: '999px',
    border: '1px solid #7C5C5B',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    color: '#3B2827',
    fontSize: '12.5px',
    fontWeight: '600',
    boxSizing: 'border-box',
    outline: 'none'
  };

  const modalInputStyle = {
    width: '100%',
    padding: '9px 12px',
    border: '1px solid #DFC9C5',
    borderRadius: '9px',
    backgroundColor: '#fff',
    color: '#4B3635',
    fontSize: '13.5px',
    boxSizing: 'border-box'
  };

  const userFieldInputStyle = editingIsCustomer
    ? { ...modalInputStyle, backgroundColor: '#F6ECEA', color: '#735754', cursor: 'not-allowed' }
    : modalInputStyle;

  const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    fontSize: '12.5px',
    fontWeight: '600',
    color: '#634846'
  };

  const subNavTabStyle = (menuKey) => {
    const isActive = activeMenu === menuKey;
    return {
      background: 'none',
      border: 'none',
      borderBottom: isActive ? '3.5px solid #6E4543' : '3.5px solid transparent',
      padding: '10px 10px 11px 10px',
      marginBottom: '-2px',
      fontSize: '14.5px',
      fontWeight: isActive ? '800' : '600',
      color: isActive ? '#1E1413' : '#5E4B49',
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '7px',
      whiteSpace: 'nowrap'
    };
  };

  const renderImageSlot = (slotNumber, labelText, imgValue, setImgValue, inputRef) => (
    <div>
      <label style={labelStyle}>{labelText}</label>
      <input ref={inputRef} type="file" accept="image/*" onChange={handleFileChange(slotNumber)} style={{ display: 'none' }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          style={{ padding: '7px 12px', backgroundColor: '#9E7777', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
        >
          {imgValue ? `Đổi ảnh ${slotNumber}` : `+ Chọn ảnh ${slotNumber}`}
        </button>
        {imgValue && (
          <button
            type="button"
            onClick={() => {
              setImgValue('');
              if (inputRef.current) inputRef.current.value = '';
            }}
            style={{ padding: '6px 10px', backgroundColor: '#FFF5F5', color: '#C53030', border: '1px solid #FEB2B2', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
          >
            Xóa
          </button>
        )}
      </div>
      {imgValue && (
        <img
          src={imgValue}
          alt={labelText}
          onClick={() => setPreviewImage({ src: imgValue, name: `${tenSp || 'Sản phẩm'} - Ảnh ${slotNumber}` })}
          style={{ marginTop: '8px', width: '48px', height: '62px', objectFit: 'cover', borderRadius: '7px', border: '1px solid #DFC9C5', cursor: 'zoom-in', display: 'block' }}
        />
      )}
    </div>
  );

  const renderProductStatusBadge = (item) => {
    const qty = Number(item.so_luong_ton ?? 0);
    const isStopped = Number(item.trang_thai) === 0;
    const baseStyle = {
      display: 'inline-block',
      whiteSpace: 'nowrap',
      fontWeight: '700',
      fontSize: '12.5px',
      padding: '4px 10px',
      borderRadius: '999px'
    };
    if (isStopped) {
      return <span style={{ ...baseStyle, color: '#636363', backgroundColor: '#EDF2F7' }}>Ngừng bán ({qty})</span>;
    }
    if (qty <= 0) {
      return <span style={{ ...baseStyle, color: '#C53030', backgroundColor: '#FED7D7' }}>Hết hàng (0)</span>;
    }
    if (qty <= 5) {
      return <span style={{ ...baseStyle, color: '#9A6700', backgroundColor: '#FEF08A' }}>Đang bán ({qty})</span>;
    }
    return <span style={{ ...baseStyle, color: '#2F855A', backgroundColor: '#E6FFFA' }}>Đang bán ({qty})</span>;
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FFFDFD',
        fontFamily: "'Quicksand', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        color: '#2B1E1D',
        display: 'flex',
        flexDirection: 'column'
      }}
      onClick={() => {
        if (topDropdown) setTopDropdown(null);
      }}
    >
      {/* THANH TIỆN ÍCH TRẮNG TRÊN CÙNG GIỐNG FIGMA */}
      <header
        style={{
          backgroundColor: '#FFFFFF',
          padding: '10px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
          onClick={() => setActiveMenu('dashboard')}
        >
          <img src={logoImg} alt="Arent Fashion" style={{ height: '28px', width: 'auto', backgroundColor: '#AF8383', borderRadius: '6px', padding: '2px 6px' }} />
          <span style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: '19px', fontWeight: '700', color: '#7D4441' }}>
            Arent Fashion
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', fontWeight: '700', color: '#1F1817' }}>
          {!isStaff && (
            <button
              type="button"
              onClick={() => {
                setActiveMenu('thongbao');
                fetchOrders(true);
              }}
              title="Thông báo yêu cầu hoàn tiền"
              style={{
                backgroundColor: activeMenu === 'thongbao' ? '#F89AA8' : '#F6ECEA',
                border: '1px solid #DFC9C5',
                borderRadius: '999px',
                padding: '6px 13px',
                fontSize: '13.5px',
                fontWeight: '700',
                color: activeMenu === 'thongbao' ? '#FFFFFF' : '#7D4441',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                position: 'relative'
              }}
            >
              <span>🔔</span>
              <span>Thông báo</span>
              {pendingRefundCount > 0 && (
                <span
                  style={{
                    backgroundColor: '#E53E3E',
                    color: '#FFFFFF',
                    borderRadius: '999px',
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 5px',
                    fontSize: '11px',
                    fontWeight: '800',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {pendingRefundCount}
                </span>
              )}
            </button>
          )}

          {/* Dropdown Admin (icon người + đăng xuất) */}
          <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setTopDropdown(topDropdown === 'admin' ? null : 'admin')}
              title={user?.username || 'admin'}
              style={{
                backgroundColor: '#AF8383',
                border: 'none',
                borderRadius: '999px',
                padding: '6px 14px 6px 11px',
                fontSize: '14px',
                fontWeight: '700',
                color: '#1F1817',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                boxShadow: '0 2px 8px rgba(125, 68, 65, 0.16)'
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1F1817" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>{user?.username || 'admin'}</span>
              <span style={{ fontSize: '10px' }}>▼</span>
            </button>
            {topDropdown === 'admin' && (
              <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, minWidth: '170px', backgroundColor: '#FFFDFC', border: '1px solid #DFC9C5', borderRadius: '10px', boxShadow: '0 8px 20px rgba(75,54,53,0.16)', padding: '6px', zIndex: 60, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div style={{ padding: '7px 12px', fontSize: '12px', color: '#735754', borderBottom: '1px solid #F1E3E0' }}>
                  Vai trò: <strong>{currentRoleLabel}</strong>
                </div>
                {onLogout && (
                  <button type="button" onClick={onLogout} style={{ background: 'none', border: 'none', textAlign: 'left', padding: '8px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '13.5px', fontWeight: '700', color: '#A94442' }}>
                    Đăng xuất
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* KHUNG KEM CHÍNH VIỀN HỒNG ĐẤT GIỐNG FIGMA */}
      <div style={{ padding: '0 24px 28px 24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            flex: 1,
            backgroundColor: '#FAF0E2',
            border: '3px solid #A98383',
            boxShadow: '0 6px 20px rgba(95, 68, 65, 0.14)',
            padding: '10px 28px 28px 28px',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* THANH TAB NGANG BÊN TRONG KHUNG KEM */}
          <nav
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              borderBottom: '1.5px solid #B59290',
              marginBottom: '24px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '26px', flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setActiveMenu('dashboard')} style={subNavTabStyle('dashboard')}>
                <span>👁</span>
                <span>Tổng quan</span>
              </button>

              <button type="button" onClick={() => setActiveMenu('sanpham')} style={subNavTabStyle('sanpham')}>
                <span>📦</span>
                <span>Hàng hóa</span>
              </button>

              <button type="button" onClick={() => setActiveMenu('donhang')} style={subNavTabStyle('donhang')}>
                <span>⇄</span>
                <span>Giao dịch</span>
                {pendingOrderCount > 0 && (
                  <span style={{ backgroundColor: '#FDE68A', color: '#92400E', borderRadius: '999px', padding: '1px 7px', fontSize: '11px', fontWeight: '800' }}>
                    {pendingOrderCount}
                  </span>
                )}
              </button>

              <button type="button" onClick={() => setActiveMenu('doanhthu')} style={subNavTabStyle('doanhthu')}>
                <span>📊</span>
                <span>Doanh thu</span>
              </button>

              {!isStaff && (
                <button type="button" onClick={() => setActiveMenu('nguoidung')} style={subNavTabStyle('nguoidung')}>
                  <span>👤</span>
                  <span>Người dùng</span>
                </button>
              )}

              {!isStaff && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveMenu('thongbao');
                    fetchOrders(true);
                  }}
                  style={subNavTabStyle('thongbao')}
                >
                  <span>🔔</span>
                  <span>Thông báo</span>
                  {pendingRefundCount > 0 && (
                    <span style={{ backgroundColor: '#FED7D7', color: '#C53030', borderRadius: '999px', padding: '1px 7px', fontSize: '11px', fontWeight: '800' }}>
                      {pendingRefundCount}
                    </span>
                  )}
                </button>
              )}
            </div>

            <img
              src={butterflyRightImg}
              alt="Bướm trang trí"
              style={{
                width: '64px',
                height: '54px',
                objectFit: 'contain',
                pointerEvents: 'none',
                marginTop: '-6px',
                marginBottom: '-8px',
                marginRight: '-4px',
                filter: 'drop-shadow(0 4px 8px rgba(145, 92, 92, 0.24))'
              }}
            />
          </nav>

          {/* ==================== 1. TAB TỔNG QUAN ==================== */}
          {activeMenu === 'dashboard' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <h1 style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontSize: '28px', color: '#7D4441' }}>
                Tổng quan cửa hàng Arent Fashion
              </h1>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
                <div onClick={() => setActiveMenu('sanpham')} style={{ backgroundColor: '#E5CECC', padding: '20px 22px', borderRadius: '18px', cursor: 'pointer' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#6E4543', marginBottom: '6px' }}>📦 Hàng hóa đang bán</div>
                  <div style={{ fontSize: '28px', fontWeight: '800', color: '#2F855A' }}>{activeCount} / {totalModels}</div>
                  <div style={{ fontSize: '12px', color: '#5E4B49', marginTop: '4px' }}>Bấm để quản lý sản phẩm →</div>
                </div>

                <div onClick={() => setActiveMenu('donhang')} style={{ backgroundColor: '#E5CECC', padding: '20px 22px', borderRadius: '18px', cursor: 'pointer' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#6E4543', marginBottom: '6px' }}>⇄ Giao dịch / Đơn hàng</div>
                  <div style={{ fontSize: '28px', fontWeight: '800', color: '#3B2827' }}>
                    {orders.length}{' '}
                    {pendingOrderCount > 0 && <span style={{ fontSize: '13px', color: '#B7791F' }}>({pendingOrderCount} chờ duyệt)</span>}
                  </div>
                  <div style={{ fontSize: '12px', color: '#5E4B49', marginTop: '4px' }}>Bấm để xử lý đơn hàng →</div>
                </div>

                <div onClick={() => setActiveMenu('doanhthu')} style={{ backgroundColor: '#E5CECC', padding: '20px 22px', borderRadius: '18px', cursor: 'pointer' }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: '#6E4543', marginBottom: '6px' }}>📊 Doanh thu hoàn tất</div>
                  <div style={{ fontSize: '25px', fontWeight: '800', color: '#C84B82' }}>{completedRevenue.toLocaleString('vi-VN')} đ</div>
                  <div style={{ fontSize: '12px', color: '#5E4B49', marginTop: '4px' }}>Tạm tính: {totalRevenue.toLocaleString('vi-VN')} đ</div>
                </div>

                {!isStaff && (
                  <div onClick={() => setActiveMenu('nguoidung')} style={{ backgroundColor: '#E5CECC', padding: '20px 22px', borderRadius: '18px', cursor: 'pointer' }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#6E4543', marginBottom: '6px' }}>👤 Tài khoản người dùng</div>
                    <div style={{ fontSize: '28px', fontWeight: '800', color: '#2B6CB0' }}>{users.length}</div>
                    <div style={{ fontSize: '12px', color: '#5E4B49', marginTop: '4px' }}>Bấm để quản lý tài khoản →</div>
                  </div>
                )}
              </div>

              <div style={{ backgroundColor: '#FFFDFB', border: '1px solid #DFC9C5', borderRadius: '18px', padding: '20px 24px' }}>
                <h3 style={{ margin: '0 0 12px 0', color: '#7D4441', fontSize: '17px' }}>Giao dịch gần đây</h3>
                {orders.slice(0, 5).map((o) => {
                  const st = getOrderStatusStyle(o.trang_thai_dh);
                  return (
                    <div
                      key={o.ma_dh}
                      onClick={() => { setActiveMenu('donhang'); setExpandedOrderId(o.ma_dh); }}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 4px', borderBottom: '1px solid #F3E5E3', cursor: 'pointer', gap: '12px', flexWrap: 'wrap' }}
                    >
                      <div>
                        <strong>{o.displayOrderCode || formatOrderCode(o.ma_dh)}</strong> — {o.nguoi_nhan} ({o.sdt_nhan})
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <strong style={{ color: '#C84B82' }}>{Number(o.tong_thanh_toan).toLocaleString('vi-VN')} đ</strong>
                        <span style={{ backgroundColor: st.bg, color: st.color, padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: '700' }}>{st.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 2. TAB HÀNG HÓA (QUẢN LÝ SẢN PHẨM) ==================== */}
          {activeMenu === 'sanpham' && (
            <div className="admin-split-layout">
              {/* CỘT LỌC BÊN TRÁI */}
              <aside className="admin-filter-sidebar">
                <div>
                  <div style={filterPillHeaderStyle}>Tìm kiếm</div>
                  <div style={{ marginTop: '10px' }}>
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Tìm mã SP, tên sản phẩm..."
                      style={filterPillInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <div style={filterPillHeaderStyle}>Danh mục</div>
                  <div style={{ marginTop: '10px' }}>
                    <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} style={filterPillInputStyle}>
                      <option value="Tất cả">Tất cả danh mục</option>
                      {categoryList.map((dm) => (
                        <option key={dm} value={dm}>{dm}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div style={filterPillHeaderStyle}>Trạng thái</div>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '6px', fontSize: '13px', fontWeight: '600', color: '#4B3635' }}>
                    {[
                      { val: 'all', label: 'Tất cả' },
                      { val: 'active', label: 'Đang bán (còn hàng)' },
                      { val: 'out', label: 'Hết hàng' },
                      { val: 'stopped', label: 'Ngừng bán' }
                    ].map((opt) => (
                      <label key={opt.val} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="productStatusFilter"
                          checked={productStatusFilter === opt.val}
                          onChange={() => setProductStatusFilter(opt.val)}
                          style={{ accentColor: '#48A868' }}
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </aside>

              {/* BẢNG HÀNG HÓA BÊN PHẢI */}
              <section style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '26px' }}>📦</span>
                    <h2 style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontSize: '28px', color: '#7D4441' }}>
                      Hàng hóa ({filteredProducts.length})
                    </h2>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <button
                      type="button"
                      onClick={openAddProductModal}
                      style={{ backgroundColor: '#9E7777', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '8px 16px', fontSize: '13.5px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      + Thêm sản phẩm
                    </button>
                    <button
                      type="button"
                      onClick={fetchProducts}
                      title="Làm mới danh sách"
                      style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#2B1E1D' }}
                    >
                      ☰
                    </button>
                  </div>
                </div>

                <div style={{ backgroundColor: '#E5CECC', borderRadius: '18px', overflow: 'hidden' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#9E7777', color: '#FFFFFF' }}>
                          <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700' }}>Mã SP</th>
                          <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.35)' }}>Tên sản phẩm</th>
                          <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.35)' }}>Ảnh (3)</th>
                          <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.35)' }}>Danh mục</th>
                          <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.35)' }}>Giá bán</th>
                          <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.35)' }}>Trạng thái</th>
                          {!isStaff && (
                            <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.35)' }}>Hành động</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <tr><td colSpan={isStaff ? 6 : 7} style={{ padding: '24px', textAlign: 'center', color: '#5E4B49' }}>Đang tải dữ liệu...</td></tr>
                        ) : filteredProducts.length === 0 ? (
                          <tr><td colSpan={isStaff ? 6 : 7} style={{ padding: '24px', textAlign: 'center', color: '#5E4B49' }}>Không có sản phẩm phù hợp.</td></tr>
                        ) : (
                          filteredProducts.map((item) => {
                            const thumbs = [item.hinh_anh, item.hinh_anh_2, item.hinh_anh_3].filter(Boolean);
                            return (
                              <tr key={item.ma_sp} style={{ borderBottom: '1px solid rgba(158, 119, 119, 0.22)' }}>
                                <td style={{ padding: '12px 14px', fontSize: '13.5px', fontWeight: '700' }}>{item.ma_sku}</td>
                                <td style={{ padding: '12px 14px', fontSize: '13.5px', fontWeight: '700', color: '#2B1E1D' }}>{item.ten_sp}</td>
                                <td style={{ padding: '8px 14px' }}>
                                  {thumbs.length > 0 ? (
                                    <div style={{ display: 'flex', gap: '5px' }}>
                                      {thumbs.map((src, idx) => (
                                        <img
                                          key={idx}
                                          src={src}
                                          alt={item.ten_sp}
                                          onClick={() => setPreviewImage({ src, name: `${item.ten_sp} (Ảnh ${idx + 1})` })}
                                          style={{ width: '32px', height: '42px', objectFit: 'cover', borderRadius: '5px', border: '1px solid #9E7777', cursor: 'zoom-in' }}
                                        />
                                      ))}
                                    </div>
                                  ) : (
                                    <span style={{ fontSize: '12px', color: '#735754' }}>Chưa có ảnh</span>
                                  )}
                                </td>
                                <td style={{ padding: '12px 14px', fontSize: '13.5px' }}>{item.ten_danh_muc || '-'}</td>
                                <td style={{ padding: '12px 14px', fontSize: '13.5px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                                  {Number(item.gia_ban).toLocaleString('vi-VN')} đ
                                </td>
                                <td style={{ padding: '12px 14px' }}>{renderProductStatusBadge(item)}</td>
                                {!isStaff && (
                                  <td style={{ padding: '12px 14px' }}>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button type="button" onClick={() => handleEdit(item)} style={{ padding: '5px 10px', backgroundColor: '#D49A42', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Sửa</button>
                                      <button type="button" onClick={() => handleDelete(item.ma_sp)} style={{ padding: '5px 10px', backgroundColor: '#C95B5B', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Xóa</button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ==================== 3. TAB GIAO DỊCH (PHIẾU ĐẶT HÀNG / ĐƠN HÀNG) ==================== */}
          {activeMenu === 'donhang' && (
            <div className="admin-split-layout">
              {/* CỘT LỌC BÊN TRÁI GIỐNG HÌNH 2 */}
              <aside className="admin-filter-sidebar">
                <div>
                  <div style={filterPillHeaderStyle}>Tìm kiếm</div>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <input type="text" value={orderIdSearch} onChange={(e) => setOrderIdSearch(e.target.value)} placeholder="Theo mã phiếu đặt" style={filterPillInputStyle} />
                    <input type="text" value={orderProductSearch} onChange={(e) => setOrderProductSearch(e.target.value)} placeholder="Theo mã, tên hàng" style={filterPillInputStyle} />
                    <input type="text" value={orderCustomerSearch} onChange={(e) => setOrderCustomerSearch(e.target.value)} placeholder="Theo tên, điện thoại KH" style={filterPillInputStyle} />
                  </div>
                </div>

                <div>
                  <div style={filterPillHeaderStyle}>Thời gian</div>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px', fontWeight: '600', color: '#4B3635' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input type="radio" name="orderTimeFilter" checked={orderTimeFilter === 'all'} onChange={() => setOrderTimeFilter('all')} style={{ accentColor: '#48A868' }} />
                      <span style={{ ...filterPillInputStyle, flex: 1, padding: '5px 12px' }}>Toàn thời gian</span>
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input type="radio" name="orderTimeFilter" checked={orderTimeFilter === 'custom'} onChange={() => setOrderTimeFilter('custom')} style={{ accentColor: '#48A868' }} />
                      <input
                        type="date"
                        value={orderDateFilter}
                        onChange={(e) => { setOrderTimeFilter('custom'); setOrderDateFilter(e.target.value); }}
                        style={{ ...filterPillInputStyle, flex: 1, padding: '5px 10px' }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div style={filterPillHeaderStyle}>Mối quan tâm</div>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '4px', fontSize: '13px', fontWeight: '600', color: '#4B3635' }}>
                    {ORDER_STATUS_OPTIONS.map((st) => (
                      <label key={st.value} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={orderStatusChecks.includes(st.value)}
                          onChange={() => toggleOrderStatusCheck(st.value)}
                          style={{ width: '15px', height: '15px', accentColor: '#48A868', cursor: 'pointer' }}
                        />
                        <span>{st.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </aside>

              {/* BẢNG PHIẾU ĐẶT HÀNG BÊN PHẢI GIỐNG HÌNH 2 */}
              <section style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
                  <h2 style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontSize: '30px', color: '#7D4441' }}>
                    Phiếu đặt hàng
                  </h2>

                  <button
                    type="button"
                    onClick={fetchOrders}
                    style={{ backgroundColor: '#9E7777', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '7px 16px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                  >
                    ↻ Làm mới ({filteredOrders.length})
                  </button>
                </div>

                <div style={{ border: '1px solid #B59290', backgroundColor: '#FFFFFF', overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#FAD6DD', color: '#1F1817', borderBottom: '1px solid #C9B2B0' }}>
                        <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700' }}>Mã đặt hàng</th>
                        <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700' }}>Thời gian</th>
                        <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700' }}>Khách hàng</th>
                        <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', textAlign: 'right' }}>Khách cần trả</th>
                        <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', textAlign: 'right' }}>Khách đã trả</th>
                        <th style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700' }}>Trạng thái</th>
                      </tr>
                      {/* HÀNG TỔNG VÀNG NHẠT GIỐNG FIGMA */}
                      <tr style={{ backgroundColor: '#FAFAC2', borderBottom: '1px solid #C9B2B0' }}>
                        <td colSpan="3" style={{ padding: '8px 14px', fontSize: '12.5px', fontWeight: '700', color: '#5E4B49' }}>
                          Tổng ({filteredOrders.length} phiếu)
                        </td>
                        <td style={{ padding: '8px 14px', fontSize: '13.5px', fontWeight: '800', textAlign: 'right', color: '#1F1817' }}>
                          {filteredOrdersTotal.toLocaleString('vi-VN')}
                        </td>
                        <td style={{ padding: '8px 14px', fontSize: '13.5px', fontWeight: '800', textAlign: 'right', color: '#1F1817' }}>
                          {orders
                            .filter((o) => filteredOrders.includes(o) && (o.trang_thai_dh === 'HoanThanh' || String(o.phuong_thuc_tt || '').toLowerCase() === 'chuyển khoản'))
                            .reduce((s, o) => s + Number(o.tong_thanh_toan || 0), 0)
                            .toLocaleString('vi-VN')}
                        </td>
                        <td style={{ padding: '8px 14px', fontSize: '13px', fontWeight: '700' }}>Trạng thái</td>
                      </tr>
                    </thead>

                    <tbody>
                      {loadingOrders ? (
                        <tr><td colSpan="6" style={{ padding: '24px', textAlign: 'center', color: '#735754' }}>Đang tải danh sách đơn hàng...</td></tr>
                      ) : filteredOrders.length === 0 ? (
                        <tr><td colSpan="6" style={{ padding: '24px', textAlign: 'center', color: '#735754' }}>Chưa có phiếu đặt hàng phù hợp.</td></tr>
                      ) : (
                        filteredOrders.map((o) => {
                          const isExpanded = Number(expandedOrderId) === Number(o.ma_dh);
                          const statusStyle = getOrderStatusStyle(o.trang_thai_dh);
                          const isPending = o.trang_thai_dh === 'ChoXacNhan';
                          const isFinalizedOrder = FINALIZED_ORDER_STATUSES.has(o.trang_thai_dh);
                          const isOrderLocked = isStaff && isFinalizedOrder;
                          const paidAmount =
                            o.trang_thai_dh === 'HoanThanh' || String(o.phuong_thuc_tt || '').toLowerCase() === 'chuyển khoản'
                              ? Number(o.tong_thanh_toan || 0)
                              : 0;

                          return (
                            <Fragment key={o.ma_dh}>
                              <tr
                                onClick={() => {
                                  setExpandedOrderId(isExpanded ? null : o.ma_dh);
                                  setOrderDetailTab('info');
                                }}
                                style={{
                                  backgroundColor: isExpanded ? '#DCDCDC' : '#FFFFFF',
                                  borderBottom: '1px solid #DFD3D2',
                                  cursor: 'pointer'
                                }}
                              >
                                <td style={{ padding: '11px 14px', fontSize: '13.5px', fontWeight: '700', whiteSpace: 'nowrap' }}>
                                  {o.displayOrderCode || formatOrderCode(o.ma_dh)}
                                </td>
                                <td style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap' }}>
                                  {formatDateTime(o.ngay_dat)}
                                </td>
                                <td style={{ padding: '11px 14px', fontSize: '13.5px', fontWeight: '700' }}>
                                  {o.nguoi_nhan}
                                </td>
                                <td style={{ padding: '11px 14px', fontSize: '13.5px', fontWeight: '700', textAlign: 'right' }}>
                                  {Number(o.tong_thanh_toan).toLocaleString('vi-VN')}
                                </td>
                                <td style={{ padding: '11px 14px', fontSize: '13.5px', fontWeight: '700', textAlign: 'right' }}>
                                  {paidAmount.toLocaleString('vi-VN')}
                                </td>
                                <td style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', color: statusStyle.color }}>
                                  {statusStyle.label}
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr key={`detail-${o.ma_dh}`}>
                                  <td colSpan="6" style={{ padding: 0, backgroundColor: '#FFFFFF', borderBottom: '2px solid #B59290' }}>
                                    {/* Sub-tabs: Thông tin | Lịch sử thanh toán */}
                                    <div style={{ backgroundColor: '#DCDCDC', display: 'flex', gap: '4px', padding: '4px 12px 0 12px' }}>
                                      <button
                                        type="button"
                                        onClick={() => setOrderDetailTab('info')}
                                        style={{
                                          padding: '8px 18px',
                                          border: 'none',
                                          backgroundColor: orderDetailTab === 'info' ? '#FFFFFF' : 'transparent',
                                          fontWeight: '700',
                                          fontSize: '13px',
                                          cursor: 'pointer',
                                          color: '#1F1817'
                                        }}
                                      >
                                        Thông tin
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setOrderDetailTab('payment')}
                                        style={{
                                          padding: '8px 18px',
                                          border: 'none',
                                          backgroundColor: orderDetailTab === 'payment' ? '#FFFFFF' : 'transparent',
                                          fontWeight: '700',
                                          fontSize: '13px',
                                          cursor: 'pointer',
                                          color: '#1F1817'
                                        }}
                                      >
                                        Lịch sử thanh toán
                                      </button>
                                    </div>

                                    {orderDetailTab === 'info' ? (
                                      <div style={{ padding: '14px 18px', fontSize: '13px' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px 18px', borderBottom: '1px solid #E5E5E5', paddingBottom: '12px' }}>
                                          <div>Mã đặt hàng: <strong>{o.displayOrderCode || formatOrderCode(o.ma_dh)}</strong></div>
                                          <div>
                                            Trạng thái:{' '}
                                            <select
                                              value={o.trang_thai_dh}
                                              disabled={updatingOrderId === o.ma_dh || isOrderLocked}
                                              onChange={(e) => handleOrderStatusChange(o.ma_dh, e.target.value)}
                                              title={isOrderLocked ? 'Đơn đã hoàn thành hoặc đã hủy — không thể chỉnh sửa' : undefined}
                                              style={{
                                                backgroundColor: statusStyle.bg,
                                                color: statusStyle.color,
                                                border: `1px solid ${statusStyle.color}`,
                                                borderRadius: '6px',
                                                padding: '3px 8px',
                                                fontSize: '12px',
                                                fontWeight: '700',
                                                cursor: isOrderLocked ? 'not-allowed' : 'pointer',
                                                opacity: isOrderLocked ? 0.85 : 1
                                              }}
                                            >
                                              {ORDER_STATUS_OPTIONS.map((opt) => (
                                                <option key={opt.value} value={opt.value} style={{ backgroundColor: '#fff', color: '#4B3635' }}>{opt.label}</option>
                                              ))}
                                            </select>
                                            {isOrderLocked && (
                                              <span style={{ marginLeft: '6px', fontSize: '11.5px', color: '#735754', fontWeight: '600' }}>
                                                (Đã khóa)
                                              </span>
                                            )}
                                          </div>
                                          <div>SĐT nhận: <strong>{o.sdt_nhan}</strong></div>

                                          <div>Thời gian: <strong>{formatDateTime(o.ngay_dat)}</strong></div>
                                          <div>Chi nhánh: <strong>Chi nhánh TRUNG TÂM</strong></div>
                                          <div>Địa chỉ: <strong>{o.dia_chi_giao}</strong></div>

                                          <div>Khách hàng: <strong style={{ color: '#3B82F6' }}>{o.ten_khach_hang || o.nguoi_nhan}</strong></div>
                                          <div>Người duyệt: <strong>{o.ten_nv_duyet || 'Chưa duyệt'}</strong></div>
                                          <div>Ghi chú: <strong>{o.ghi_chu || 'Không có'}</strong></div>
                                        </div>

                                        {/* Danh sách sản phẩm trong phiếu */}
                                        <div style={{ marginTop: '12px' }}>
                                          <strong style={{ color: '#7D4441' }}>Sản phẩm đã đặt ({(o.chi_tiet || []).length}):</strong>
                                          <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                            {(o.chi_tiet || []).map((line, i) => (
                                              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', backgroundColor: '#FAF5F2', borderRadius: '8px' }}>
                                                <span>{line.ten_sp} × <strong>{line.so_luong}</strong></span>
                                                <strong style={{ color: '#C84B82' }}>{Number(line.thanh_tien).toLocaleString('vi-VN')} đ</strong>
                                              </div>
                                            ))}
                                          </div>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
                                          {isPending ? (
                                            <>
                                              <button type="button" onClick={() => openEditOrderModal(o)} style={{ padding: '6px 14px', backgroundColor: '#D49A42', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer' }}>
                                                Sửa phiếu
                                              </button>
                                              <button type="button" onClick={() => handleDeleteOrder(o)} style={{ padding: '6px 14px', backgroundColor: '#C95B5B', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12.5px', fontWeight: '700', cursor: 'pointer' }}>
                                                Xóa phiếu
                                              </button>
                                            </>
                                          ) : (
                                            <span style={{ fontSize: '12px', color: '#735754', backgroundColor: '#F6ECEA', padding: '5px 12px', borderRadius: '999px', fontWeight: '600' }}>
                                              {isOrderLocked
                                                ? 'Đơn đã hoàn thành / đã hủy — không thể chỉnh sửa'
                                                : 'Đơn đã xác nhận / xử lý — khóa chỉnh sửa'}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ) : (
                                      <div style={{ padding: '16px 18px', fontSize: '13.5px', lineHeight: 1.7 }}>
                                        <div>Phương thức thanh toán: <strong>{o.phuong_thuc_tt || 'COD'}</strong></div>
                                        <div>Phí vận chuyển: <strong>{Number(o.phi_van_chuyen || 0).toLocaleString('vi-VN')} đ</strong></div>
                                        <div>Tổng cần thanh toán: <strong style={{ color: '#C84B82' }}>{Number(o.tong_thanh_toan).toLocaleString('vi-VN')} đ</strong></div>
                                        <div>Đã thanh toán: <strong style={{ color: '#2F855A' }}>{paidAmount.toLocaleString('vi-VN')} đ</strong></div>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* ==================== 4. TAB DOANH THU ==================== */}
          {activeMenu === 'doanhthu' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h2 style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontSize: '28px', color: '#7D4441' }}>
                Báo cáo Doanh thu
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                {ORDER_STATUS_OPTIONS.map((st) => {
                  const list = orders.filter((o) => o.trang_thai_dh === st.value);
                  const sum = list.reduce((acc, o) => acc + Number(o.tong_thanh_toan || 0), 0);
                  return (
                    <div key={st.value} style={{ backgroundColor: '#FFFDFB', border: '1px solid #DFC9C5', borderRadius: '16px', padding: '16px 18px' }}>
                      <div style={{ fontSize: '12.5px', fontWeight: '700', color: st.color }}>{st.label} ({list.length} đơn)</div>
                      <div style={{ fontSize: '20px', fontWeight: '800', color: '#2B1E1D', marginTop: '6px' }}>{sum.toLocaleString('vi-VN')} đ</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== 6. TAB THÔNG BÁO HOÀN TIỀN (ADMIN) ==================== */}
          {!isStaff && activeMenu === 'thongbao' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '26px' }}>🔔</span>
                  <h2 style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontSize: '28px', color: '#7D4441' }}>
                    Thông báo hoàn tiền
                  </h2>
                  {pendingRefundCount > 0 && (
                    <span style={{ backgroundColor: '#FED7D7', color: '#C53030', borderRadius: '999px', padding: '4px 12px', fontSize: '12.5px', fontWeight: '800' }}>
                      {pendingRefundCount} chờ hoàn tiền
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fetchOrders()}
                  title="Làm mới thông báo"
                  style={{ backgroundColor: '#9E7777', color: '#FFFFFF', border: 'none', borderRadius: '999px', padding: '8px 16px', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                >
                  ↻ Làm mới
                </button>
              </div>

              {refundNotifications.length === 0 ? (
                <div style={{ backgroundColor: '#FFFDFB', border: '1px solid #DFC9C5', borderRadius: '18px', padding: '42px 24px', textAlign: 'center', color: '#735754', fontSize: '15px', fontWeight: '600' }}>
                  Hiện chưa có yêu cầu hoàn tiền nào từ khách hàng.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {refundNotifications.map((o) => {
                    const req = o.refund_request;
                    const isWaiting = req?.status === 'ChoHoan';
                    const orderCode = o.displayOrderCode || formatOrderCode(o.ma_dh);
                    return (
                      <div
                        key={o.ma_dh}
                        style={{
                          backgroundColor: isWaiting ? '#FFFDFB' : '#F8F2EE',
                          border: isWaiting ? '2px solid #F89AA8' : '1px solid #DFC9C5',
                          borderRadius: '18px',
                          padding: '18px 22px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '18px',
                          flexWrap: 'wrap',
                          boxShadow: isWaiting ? '0 6px 18px rgba(248, 154, 168, 0.16)' : 'none'
                        }}
                      >
                        <div style={{ flex: '1 1 360px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                            <span
                              style={{
                                backgroundColor: isWaiting ? '#FEF08A' : '#E6FFFA',
                                color: isWaiting ? '#9A6700' : '#2F855A',
                                padding: '3px 11px',
                                borderRadius: '999px',
                                fontSize: '12px',
                                fontWeight: '800'
                              }}
                            >
                              {isWaiting ? '⏳ Chờ hoàn tiền' : '✓ Đã hoàn tiền'}
                            </span>
                            <strong style={{ fontSize: '15px', color: '#7D4441' }}>
                              Đơn hàng {orderCode}
                            </strong>
                            <span style={{ fontSize: '13px', color: '#5E4B49' }}>
                              • Khách: <strong>{o.nguoi_nhan}</strong> ({o.sdt_nhan})
                            </span>
                          </div>

                          <div style={{ fontSize: '13.5px', color: '#4B3635', backgroundColor: '#FAF5F2', border: '1px solid #EAD8D5', borderRadius: '10px', padding: '10px 14px', lineHeight: 1.65 }}>
                            <div>
                              Số tiền hoàn:{' '}
                              <strong style={{ color: '#C84B82', fontSize: '15px' }}>
                                {Number(o.tong_thanh_toan).toLocaleString('vi-VN')} đ
                              </strong>
                            </div>
                            <div>
                              Ngân hàng: <strong>{req?.bankName}</strong> • Số TK: <strong>{req?.accountNo}</strong> • Chủ TK: <strong>{req?.accountOwner}</strong>
                            </div>
                            {req?.requestedAt && (
                              <div style={{ fontSize: '12px', color: '#735754' }}>
                                Gửi lúc: {formatDateTime(req.requestedAt)}
                                {req?.completedAt ? ` • Hoàn lúc: ${formatDateTime(req.completedAt)}` : ''}
                              </div>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          {isWaiting && (
                            <button
                              type="button"
                              disabled={completingRefundId === o.ma_dh}
                              onClick={() => handleCompleteRefund(o)}
                              style={{
                                backgroundColor: '#F89AA8',
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '999px',
                                padding: '9px 18px',
                                fontSize: '13px',
                                fontWeight: '700',
                                cursor: completingRefundId === o.ma_dh ? 'wait' : 'pointer',
                                opacity: completingRefundId === o.ma_dh ? 0.7 : 1
                              }}
                            >
                              {completingRefundId === o.ma_dh ? 'Đang xử lý...' : '✓ Xác nhận đã hoàn tiền'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveMenu('donhang');
                              setExpandedOrderId(o.ma_dh);
                            }}
                            style={{
                              backgroundColor: '#E5CECC',
                              color: '#4B3635',
                              border: 'none',
                              borderRadius: '999px',
                              padding: '9px 15px',
                              fontSize: '13px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            Xem đơn hàng
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== 5. TAB NGƯỜI DÙNG GIỐNG HÌNH 1 ==================== */}
          {!isStaff && activeMenu === 'nguoidung' && (
            <div className="admin-split-layout">
              {/* CỘT LỌC BÊN TRÁI GIỐNG HÌNH 1 */}
              <aside className="admin-filter-sidebar">
                <div>
                  <div style={filterPillHeaderStyle}>Tìm kiếm</div>
                  <div style={{ marginTop: '10px' }}>
                    <input
                      type="text"
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      placeholder="Tìm theo Tên Đăng Nhập"
                      style={filterPillInputStyle}
                    />
                  </div>
                </div>

                <div>
                  <div style={filterPillHeaderStyle}>Vai trò</div>
                  <div style={{ marginTop: '10px' }}>
                    <select
                      value={selectedRoleFilter}
                      onChange={(e) => setSelectedRoleFilter(e.target.value)}
                      style={filterPillInputStyle}
                    >
                      <option value="Tất cả">Chọn vai trò...</option>
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.key} value={r.key}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div style={filterPillHeaderStyle}>Trạng thái</div>
                  <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '6px', fontSize: '13px', fontWeight: '600', color: '#4B3635' }}>
                    {[
                      { val: 'all', label: 'Tất cả' },
                      { val: '1', label: 'Đang hoạt động' },
                      { val: '0', label: 'Ngừng hoạt động' }
                    ].map((opt) => (
                      <label key={opt.val} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input
                          type="radio"
                          name="userStatusFilter"
                          checked={userStatusFilter === opt.val}
                          onChange={() => setUserStatusFilter(opt.val)}
                          style={{ accentColor: '#48A868' }}
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </aside>

              {/* BẢNG NGƯỜI DÙNG BÊN PHẢI GIỐNG HÌNH 1 */}
              <section style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <h2 style={{ margin: 0, fontFamily: "'Playfair Display', Georgia, serif", fontSize: '30px', color: '#7D4441' }}>
                      Người dùng
                    </h2>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    {selectedUserIds.length > 0 && (
                      <button
                        type="button"
                        disabled={deletingSelectedUsers}
                        onClick={handleDeleteSelectedUsers}
                        style={{
                          backgroundColor: '#C95B5B',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '999px',
                          padding: '7px 14px',
                          fontSize: '12.5px',
                          fontWeight: '700',
                          cursor: deletingSelectedUsers ? 'not-allowed' : 'pointer',
                          opacity: deletingSelectedUsers ? 0.7 : 1
                        }}
                      >
                        {deletingSelectedUsers ? 'Đang xóa...' : `Xóa đã chọn (${selectedUserIds.length})`}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={openAddUserModal}
                      title="Thêm người dùng mới"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', display: 'inline-flex', alignItems: 'center' }}
                    >
                      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1E1413" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <line x1="20" y1="8" x2="20" y2="14" />
                        <line x1="23" y1="11" x2="17" y2="11" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={fetchUsers}
                      title="Làm mới danh sách"
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '22px', color: '#1E1413', padding: '4px' }}
                    >
                      ☰
                    </button>
                  </div>
                </div>

                <div style={{ backgroundColor: '#E5CECC', borderRadius: '18px', overflow: 'hidden', minHeight: '420px' }}>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#9E7777', color: '#FFFFFF' }}>
                          <th style={{ padding: '11px 16px', fontSize: '13.5px', fontWeight: '700' }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={allFilteredSelected}
                                onChange={toggleSelectAllUsers}
                                title="Chọn tất cả người dùng (trừ tài khoản đang đăng nhập)"
                                style={{ width: '15px', height: '15px', accentColor: '#7D4441', cursor: 'pointer' }}
                              />
                              <span>Tên đăng nhập</span>
                            </label>
                          </th>
                          <th style={{ padding: '11px 16px', fontSize: '13.5px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.4)' }}>Vai trò</th>
                          <th style={{ padding: '11px 16px', fontSize: '13.5px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.4)' }}>Số điện thoại</th>
                          <th style={{ padding: '11px 16px', fontSize: '13.5px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.4)' }}>Trạng thái</th>
                          <th style={{ padding: '11px 16px', fontSize: '13.5px', fontWeight: '700', borderLeft: '1px solid rgba(255,255,255,0.4)' }}>Hành động</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingUsers ? (
                          <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#5E4B49' }}>Đang tải danh sách người dùng...</td></tr>
                        ) : filteredUsers.length === 0 ? (
                          <tr><td colSpan="5" style={{ padding: '24px', textAlign: 'center', color: '#5E4B49' }}>Không có người dùng nào phù hợp.</td></tr>
                        ) : (
                          filteredUsers.map((u) => {
                            const isActive = Number(u.trang_thai) === 1;
                            const isExpanded = Number(expandedUserId) === Number(u.ma_nd);
                            return (
                              <Fragment key={u.ma_nd}>
                                <tr
                                  onClick={() => setExpandedUserId(isExpanded ? null : u.ma_nd)}
                                  style={{ cursor: 'pointer', borderBottom: '1px solid rgba(158, 119, 119, 0.16)' }}
                                >
                                  <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '600', color: '#1F1817' }}>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                      <input
                                        type="checkbox"
                                        checked={selectedUserIds.includes(Number(u.ma_nd))}
                                        disabled={isCurrentUserId(u.ma_nd)}
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={() => toggleSelectUser(u.ma_nd)}
                                        title={isCurrentUserId(u.ma_nd) ? 'Không thể xóa tài khoản đang đăng nhập' : `Chọn ${u.ten_dang_nhap}`}
                                        style={{ width: '15px', height: '15px', accentColor: '#9E7777', cursor: isCurrentUserId(u.ma_nd) ? 'not-allowed' : 'pointer' }}
                                      />
                                      <span>{u.ten_dang_nhap}</span>
                                    </div>
                                  </td>
                                  <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '600', color: '#1F1817' }}>
                                    {getRoleLabel(u)}
                                  </td>
                                  <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '600', color: '#1F1817', whiteSpace: 'nowrap' }}>
                                    {u.dien_thoai}
                                  </td>
                                  <td style={{ padding: '12px 16px', fontSize: '14px', fontWeight: '700', color: isActive ? '#39B56A' : '#C53030' }}>
                                    {isActive ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                                  </td>
                                  <td style={{ padding: '12px 16px' }} onClick={(e) => e.stopPropagation()}>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                      <button type="button" onClick={() => handleEditUser(u)} style={{ padding: '5px 10px', backgroundColor: '#D49A42', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Sửa</button>
                                      <button type="button" onClick={() => handleDeleteUser(u)} style={{ padding: '5px 10px', backgroundColor: '#C95B5B', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>Xóa</button>
                                    </div>
                                  </td>
                                </tr>
                                {isExpanded && (
                                  <tr key={`u-detail-${u.ma_nd}`} style={{ backgroundColor: '#F5E7E6' }}>
                                    <td colSpan="5" style={{ padding: '12px 20px', fontSize: '13px', color: '#4B3635' }}>
                                      <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                                        <span><strong>Họ và tên:</strong> {u.ho_ten}</span>
                                        <span><strong>Email:</strong> {u.email || 'Chưa cập nhật'}</span>
                                        <span><strong>Địa chỉ:</strong> {u.dia_chi || 'Chưa cập nhật'}</span>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {/* MODAL THÊM / SỬA NGƯỜI DÙNG */}
      {showUserModal && (
        <div onClick={() => setShowUserModal(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59,40,39,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 95 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFDFC', borderRadius: '18px', border: '2px solid #9E7777', width: '100%', maxWidth: '520px', maxHeight: '92vh', overflowY: 'auto', padding: '24px 26px', boxShadow: '0 14px 36px rgba(0,0,0,0.22)' }}>
            <h3 style={{ margin: '0 0 12px 0', color: '#7D4441', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              {editingUserId
                ? editingIsCustomer
                  ? `Cập nhật trạng thái khách hàng #${editingUserOrder}`
                  : `Cập nhật người dùng #${editingUserOrder}`
                : 'Thêm người dùng mới'}
            </h3>

            {editingIsCustomer && (
              <div style={{ marginBottom: '14px', padding: '10px 12px', borderRadius: '10px', backgroundColor: '#FFF5F5', border: '1px solid #E5B9BD', color: '#7D4441', fontSize: '12.5px', fontWeight: '600' }}>
                Tài khoản Khách hàng: Admin chỉ được phép thay đổi <strong>Trạng thái</strong>, không được xem mật khẩu hoặc sửa thông tin cá nhân.
              </div>
            )}

            <form onSubmit={handleUserSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 12px' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Họ và tên *</label>
                <input
                  type="text"
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                  disabled={editingIsCustomer}
                  placeholder="VD: Nguyễn Thị Gia Hân"
                  style={userFieldInputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Tên đăng nhập *</label>
                <input
                  type="text"
                  value={tenDangNhapUser}
                  onChange={(e) => setTenDangNhapUser(e.target.value)}
                  disabled={editingIsCustomer}
                  placeholder="VD: giahan2026"
                  style={userFieldInputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Email</label>
                <input
                  type="email"
                  value={emailUser}
                  onChange={(e) => setEmailUser(e.target.value)}
                  disabled={editingIsCustomer}
                  placeholder="giahan@arent.vn"
                  style={userFieldInputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Mật khẩu {editingIsCustomer ? '' : '*'}</label>
                {editingIsCustomer ? (
                  <input
                    type="password"
                    value="••••••••"
                    disabled
                    readOnly
                    title="Admin không được phép xem hoặc đổi mật khẩu khách hàng"
                    style={userFieldInputStyle}
                  />
                ) : (
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input type={showPassword ? 'text' : 'password'} value={matKhauUser} onChange={(e) => setMatKhauUser(e.target.value)} placeholder="••••••" style={{ ...modalInputStyle, paddingRight: '46px' }} />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: 'absolute', right: '10px', background: 'none', border: 'none', color: '#8A6562', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                      {showPassword ? 'Ẩn' : 'Hiện'}
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>Số điện thoại *</label>
                <input
                  type="tel"
                  value={dienThoaiUser}
                  onChange={handleUserPhoneChange}
                  disabled={editingIsCustomer}
                  placeholder="0901234567"
                  maxLength={10}
                  inputMode="numeric"
                  style={userFieldInputStyle}
                />
              </div>
              <div>
                <label style={labelStyle}>Vai trò *</label>
                <select
                  value={maVaiTroUser}
                  onChange={(e) => setMaVaiTroUser(Number(e.target.value))}
                  disabled={editingIsCustomer}
                  style={userFieldInputStyle}
                >
                  {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Trạng thái</label>
                <select value={trangThaiUser} onChange={(e) => setTrangThaiUser(Number(e.target.value))} style={modalInputStyle}>
                  {USER_STATUS_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={labelStyle}>Địa chỉ</label>
                <input
                  type="text"
                  value={diaChiUser}
                  onChange={(e) => setDiaChiUser(e.target.value)}
                  disabled={editingIsCustomer}
                  placeholder="Số nhà, đường, phường/xã, quận/huyện, TP..."
                  style={userFieldInputStyle}
                />
              </div>
              <div style={{ gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowUserModal(false)} style={{ padding: '9px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', fontWeight: '700', cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ padding: '9px 22px', backgroundColor: '#9E7777', color: '#fff', border: 'none', borderRadius: '999px', fontWeight: '700', cursor: 'pointer' }}>
                  {editingUserId ? (editingIsCustomer ? 'Lưu trạng thái' : 'Lưu thay đổi') : 'Thêm người dùng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL THÊM / SỬA SẢN PHẨM */}
      {showProductModal && (
        <div onClick={() => setShowProductModal(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59,40,39,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 95 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFDFC', borderRadius: '18px', border: '2px solid #9E7777', width: '100%', maxWidth: '640px', maxHeight: '92vh', overflowY: 'auto', padding: '24px 26px', boxShadow: '0 14px 36px rgba(0,0,0,0.22)' }}>
            <h3 style={{ margin: '0 0 16px 0', color: '#7D4441', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              {editingMaSp ? `Cập nhật sản phẩm STT #${editingDisplayStt}` : 'Thêm sản phẩm mới'}
            </h3>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px 14px' }}>
              <div>
                <label style={labelStyle}>Tên sản phẩm *</label>
                <input type="text" value={tenSp} onChange={(e) => setTenSp(e.target.value)} placeholder="VD: Váy Đuôi Cá Ánh Kim..." style={modalInputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Mã sản phẩm (ma_sku)</label>
                <input type="text" value={editingMaSp ? maSku : ''} readOnly placeholder="Tự động" style={{ ...modalInputStyle, backgroundColor: '#F6ECEA' }} />
              </div>
              <div>
                <label style={labelStyle}>Danh mục *</label>
                <select value={tenDanhMuc} onChange={(e) => setTenDanhMuc(e.target.value)} style={modalInputStyle}>
                  {categoryList.map((dm) => <option key={dm} value={dm}>{dm}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Số lượng tồn *</label>
                <input type="number" min="0" value={soLuongTon} onChange={(e) => setSoLuongTon(e.target.value)} style={modalInputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Giá bán (VND) * (≥ 100k)</label>
                <input type="number" value={giaBan} onChange={(e) => setGiaBan(e.target.value)} placeholder="300000" style={modalInputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Trạng thái</label>
                <select value={trangThai} onChange={(e) => setTrangThai(Number(e.target.value))} style={modalInputStyle}>
                  {STATUS_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>

              {renderImageSlot(1, 'Hình ảnh 1', hinhAnh, setHinhAnh, fileInputRef1)}
              {renderImageSlot(2, 'Hình ảnh 2', hinhAnh2, setHinhAnh2, fileInputRef2)}
              {renderImageSlot(3, 'Hình ảnh 3', hinhAnh3, setHinhAnh3, fileInputRef3)}

              <div style={{ gridColumn: 'span 3' }}>
                <label style={labelStyle}>Mô tả chi tiết</label>
                <input type="text" value={moTaChiTiet} onChange={(e) => setMoTaChiTiet(e.target.value)} placeholder="Mô tả kiểu dáng, chất liệu..." style={modalInputStyle} />
              </div>
              <div style={{ gridColumn: 'span 3', display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
                <button type="button" onClick={() => setShowProductModal(false)} style={{ padding: '9px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', fontWeight: '700', cursor: 'pointer' }}>Hủy</button>
                <button type="submit" style={{ padding: '9px 22px', backgroundColor: '#9E7777', color: '#fff', border: 'none', borderRadius: '999px', fontWeight: '700', cursor: 'pointer' }}>
                  {editingMaSp ? 'Lưu thay đổi' : 'Thêm mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL SỬA PHIẾU ĐẶT HÀNG */}
      {editingOrder && (
        <div onClick={() => setEditingOrder(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 96 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFDFC', borderRadius: '16px', border: '2px solid #9E7777', width: '100%', maxWidth: '480px', padding: '24px 28px', boxShadow: '0 14px 36px rgba(0, 0, 0, 0.25)' }}>
            <h3 style={{ margin: '0 0 6px 0', color: '#7D4441', fontSize: '20px', fontFamily: "'Playfair Display', Georgia, serif" }}>
              Sửa phiếu đặt hàng {editingOrder.displayOrderCode || formatOrderCode(editingOrder.ma_dh)}
            </h3>
            <p style={{ margin: '0 0 18px 0', fontSize: '13px', color: '#735754' }}>
              Chỉ áp dụng cho đơn đang ở trạng thái <strong>Chờ xác nhận</strong>.
            </p>
            <form onSubmit={handleSaveOrderEdit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Họ tên người nhận *</label>
                <input type="text" value={editOrderName} onChange={(e) => setEditOrderName(e.target.value)} style={modalInputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Số điện thoại nhận hàng *</label>
                <input type="tel" value={editOrderPhone} onChange={(e) => setEditOrderPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} maxLength={10} inputMode="numeric" style={modalInputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Địa chỉ giao hàng *</label>
                <input type="text" value={editOrderAddress} onChange={(e) => setEditOrderAddress(e.target.value)} style={modalInputStyle} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={labelStyle}>Phương thức thanh toán</label>
                  <select value={editOrderPayment} onChange={(e) => setEditOrderPayment(e.target.value)} style={modalInputStyle}>
                    {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Phí vận chuyển (VND)</label>
                  <input type="number" min="0" value={editOrderShipFee} onChange={(e) => setEditOrderShipFee(e.target.value)} style={modalInputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Ghi chú đơn hàng</label>
                <input type="text" value={editOrderNote} onChange={(e) => setEditOrderNote(e.target.value)} style={modalInputStyle} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button type="button" onClick={() => setEditingOrder(null)} style={{ padding: '9px 18px', backgroundColor: '#D6C5BE', color: '#4B3635', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}>Hủy</button>
                <button type="submit" disabled={savingOrderEdit} style={{ padding: '9px 20px', backgroundColor: '#9E7777', color: '#fff', border: 'none', borderRadius: '999px', cursor: 'pointer', fontWeight: '700' }}>
                  {savingOrderEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PHÓNG TO HÌNH ẢNH */}
      {previewImage && (
        <div onClick={() => setPreviewImage(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(59, 40, 39, 0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', zIndex: 100 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#FFFDFC', borderRadius: '14px', border: '2px solid #9E7777', padding: '16px 20px', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
              <strong style={{ color: '#4B3635', fontSize: '15px' }}>{previewImage.name}</strong>
              <button type="button" onClick={() => setPreviewImage(null)} style={{ backgroundColor: '#9E7777', color: '#fff', border: 'none', borderRadius: '6px', padding: '4px 10px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>Đóng ✕</button>
            </div>
            <img src={previewImage.src} alt={previewImage.name} style={{ maxWidth: '82vw', maxHeight: '75vh', objectFit: 'contain', borderRadius: '10px', border: '1px solid #E6D5D2' }} />
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPage;
