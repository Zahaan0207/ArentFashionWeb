const express = require('express');
const router = express.Router();
const db = require('../config/db');

const VALID_ORDER_STATUSES = [
  'ChoXacNhan',
  'DaXacNhan',
  'DangGiao',
  'HoanThanh',
  'DaHuy'
];

const MIN_REDEEM_POINTS = 1000;
const LOYALTY_NOTE_REGEX = /\[Dùng\s+(\d+)\s+điểm tín nhiệm:/i;
const REFUND_TAG_REGEX = /\[YeuCauHoanTien\|([^\]]+)\]/;

const sanitizeRefundField = (val) =>
  String(val || '')
    .replace(/[\|\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const buildRefundTag = ({ status, bankName, accountNo, accountOwner, requestedAt, completedAt }) => {
  const parts = [
    'YeuCauHoanTien',
    status === 'DaHoan' ? 'DaHoan' : 'ChoHoan',
    `bank=${sanitizeRefundField(bankName)}`,
    `acc=${sanitizeRefundField(accountNo)}`,
    `owner=${sanitizeRefundField(accountOwner)}`,
    `at=${sanitizeRefundField(requestedAt || new Date().toISOString())}`
  ];
  if (completedAt) {
    parts.push(`doneAt=${sanitizeRefundField(completedAt)}`);
  }
  return `[${parts.join('|')}]`;
};

const parseOrderNotes = (rawNote) => {
  const raw = String(rawNote || '');
  const match = raw.match(REFUND_TAG_REGEX);
  const cleanNote = raw
    .replace(REFUND_TAG_REGEX, '')
    .replace(/\s*\|\s*$/, '')
    .replace(/^\s*\|\s*/, '')
    .trim();

  if (!match) {
    return { cleanNote: cleanNote || null, refundRequest: null };
  }

  const segments = match[1].split('|');
  const status = segments[0] === 'DaHoan' ? 'DaHoan' : 'ChoHoan';
  const meta = {};
  for (const seg of segments.slice(1)) {
    const eqIdx = seg.indexOf('=');
    if (eqIdx > 0) {
      meta[seg.slice(0, eqIdx)] = seg.slice(eqIdx + 1);
    }
  }

  return {
    cleanNote: cleanNote || null,
    refundRequest: {
      status,
      bankName: meta.bank || '',
      accountNo: meta.acc || '',
      accountOwner: meta.owner || '',
      requestedAt: meta.at || null,
      completedAt: meta.doneAt || null
    }
  };
};

const parseSpentPointsFromNote = (note) => {
  const match = String(note || '').match(LOYALTY_NOTE_REGEX);
  return match ? Number(match[1]) || 0 : 0;
};

// Lấy danh sách đơn hàng kèm thông tin khách, nhân viên duyệt và chi tiết sản phẩm
router.get('/', async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT dh.*,
              kh.ho_ten AS ten_khach_hang, kh.ten_dang_nhap AS user_khach_hang, kh.email AS email_khach_hang,
              nv.ho_ten AS ten_nv_duyet
       FROM DONHANG dh
       INNER JOIN NGUOIDUNG kh ON kh.ma_nd = dh.ma_kh
       LEFT JOIN NGUOIDUNG nv ON nv.ma_nd = dh.ma_nv_duyet
       ORDER BY dh.ma_dh ASC`
    );

    const [details] = await db.query(
      `SELECT ct.ma_dh, ct.ma_sp, ct.so_luong, ct.don_gia_ban, ct.thanh_tien,
              sp.ten_sp, sp.ma_sku, sp.hinh_anh
       FROM CHITIET_DH ct
       INNER JOIN SANPHAM sp ON sp.ma_sp = ct.ma_sp`
    );

    const detailsByOrder = {};
    for (const d of details) {
      if (!detailsByOrder[d.ma_dh]) {
        detailsByOrder[d.ma_dh] = [];
      }
      detailsByOrder[d.ma_dh].push(d);
    }

    const enrichedOrders = orders.map((order) => {
      const { cleanNote, refundRequest } = parseOrderNotes(order.ghi_chu);
      return {
        ...order,
        ghi_chu: cleanNote,
        refund_request: refundRequest,
        chi_tiet: detailsByOrder[order.ma_dh] || []
      };
    });

    res.json({ success: true, data: enrichedOrders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Tạo đơn hàng mới + lưu CHITIET_DH + trừ so_luong_ton
router.post('/', async (req, res) => {
  const {
    userId,
    userEmail,
    nguoi_nhan,
    sdt_nhan,
    dia_chi_giao,
    phuong_thuc_tt,
    phi_van_chuyen,
    ghi_chu,
    useLoyaltyPoints,
    items
  } = req.body;

  const tenNguoiNhan = String(nguoi_nhan || '').trim();
  const sdtNhan = String(sdt_nhan || '').trim();
  const diaChiGiao = String(dia_chi_giao || '').trim();
  const phuongThucTt = String(phuong_thuc_tt || 'COD').trim();
  const phiShip = Number(phi_van_chuyen) >= 0 ? Number(phi_van_chuyen) : 0;
  const ghiChu = ghi_chu ? String(ghi_chu).trim() : null;

  if (!tenNguoiNhan || !sdtNhan || !diaChiGiao) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Địa chỉ giao hàng!'
    });
  }

  if (!/^0\d{9}$/.test(sdtNhan)) {
    return res.status(400).json({
      success: false,
      message: 'Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!'
    });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Giỏ hàng / danh sách sản phẩm đặt mua đang trống!'
    });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Tìm ma_kh hợp lệ trong NGUOIDUNG
    let maKh = null;

    if (userId) {
      const [byId] = await connection.query(
        'SELECT ma_nd FROM NGUOIDUNG WHERE ma_nd = ? LIMIT 1',
        [Number(userId)]
      );
      if (byId.length > 0) maKh = byId[0].ma_nd;
    }

    if (!maKh && userEmail) {
      const cleanLogin = String(userEmail).trim();
      const [byLogin] = await connection.query(
        'SELECT ma_nd FROM NGUOIDUNG WHERE ten_dang_nhap = ? OR email = ? LIMIT 1',
        [cleanLogin, cleanLogin]
      );
      if (byLogin.length > 0) maKh = byLogin[0].ma_nd;
    }

    if (!maKh) {
      const [fallbackCust] = await connection.query(
        `SELECT nd.ma_nd
         FROM NGUOIDUNG nd
         INNER JOIN VAITRO vt ON vt.ma_vaitro = nd.ma_vaitro
         WHERE vt.ten_vaitro = 'KhachHang'
         ORDER BY nd.ma_nd ASC
         LIMIT 1`
      );
      if (fallbackCust.length > 0) maKh = fallbackCust[0].ma_nd;
    }

    if (!maKh) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Không tìm thấy tài khoản khách hàng hợp lệ trong NGUOIDUNG.'
      });
    }

    // Kiểm tra sản phẩm, tồn kho và tính tổng tiền
    const normalizedItems = [];
    let tongTienHang = 0;

    for (const rawItem of items) {
      const maSp = Number(rawItem.ma_sp ?? rawItem.stt);
      const soLuong = Number(rawItem.so_luong ?? rawItem.quantity ?? 1);

      if (!maSp || soLuong <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Thông tin sản phẩm hoặc số lượng đặt mua không hợp lệ!'
        });
      }

      const [spRows] = await connection.query(
        'SELECT ma_sp, ten_sp, gia_ban, so_luong_ton, trang_thai FROM SANPHAM WHERE ma_sp = ? LIMIT 1',
        [maSp]
      );

      if (spRows.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: `Không tìm thấy sản phẩm #${maSp}.`
        });
      }

      const sp = spRows[0];
      if (Number(sp.trang_thai) === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Sản phẩm "${sp.ten_sp}" hiện đã ngừng bán.`
        });
      }

      if (Number(sp.so_luong_ton) < soLuong) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Sản phẩm "${sp.ten_sp}" chỉ còn ${sp.so_luong_ton} sản phẩm trong kho.`
        });
      }

      const donGiaBan = Number(sp.gia_ban);
      const thanhTien = donGiaBan * soLuong;
      tongTienHang += thanhTien;

      normalizedItems.push({
        ma_sp: sp.ma_sp,
        so_luong: soLuong,
        don_gia_ban: donGiaBan,
        thanh_tien: thanhTien
      });
    }

    const tongTruocGiam = tongTienHang + phiShip;
    let diemSuDung = 0;

    if (useLoyaltyPoints) {
      const [completedRows] = await connection.query(
        `SELECT COALESCE(SUM(tong_thanh_toan), 0) AS completedTotal
         FROM DONHANG
         WHERE ma_kh = ? AND trang_thai_dh = 'HoanThanh'`,
        [maKh]
      );
      const completedTotal = Number(completedRows[0]?.completedTotal || 0);
      const earnedPoints = Math.floor(completedTotal / 1000);

      const [spentRows] = await connection.query(
        `SELECT ghi_chu
         FROM DONHANG
         WHERE ma_kh = ? AND trang_thai_dh != 'DaHuy' AND ghi_chu LIKE '%điểm tín nhiệm:%'`,
        [maKh]
      );
      const spentPoints = spentRows.reduce(
        (sum, row) => sum + parseSpentPointsFromNote(row.ghi_chu),
        0
      );
      const availablePoints = Math.max(0, earnedPoints - spentPoints);

      if (availablePoints < MIN_REDEEM_POINTS) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Cần tối thiểu ${MIN_REDEEM_POINTS.toLocaleString('vi-VN')} điểm tín nhiệm (1.000đ) để áp dụng giảm giá!`
        });
      }

      diemSuDung = Math.min(availablePoints, tongTruocGiam);
    }

    const tongThanhToan = Math.max(0, tongTruocGiam - diemSuDung);
    const loyaltyTag =
      diemSuDung > 0
        ? `[Dùng ${diemSuDung} điểm tín nhiệm: -${diemSuDung.toLocaleString('vi-VN')}đ]`
        : '';
    const finalGhiChu = [ghiChu, loyaltyTag].filter(Boolean).join(' | ') || null;

    const [orderResult] = await connection.query(
      `INSERT INTO DONHANG
        (ma_kh, ma_nv_duyet, nguoi_nhan, sdt_nhan, dia_chi_giao, phuong_thuc_tt, phi_van_chuyen, tong_thanh_toan, trang_thai_dh, ghi_chu)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 'ChoXacNhan', ?)`,
      [maKh, tenNguoiNhan, sdtNhan, diaChiGiao, phuongThucTt, phiShip, tongThanhToan, finalGhiChu]
    );

    const maDh = orderResult.insertId;

    for (const line of normalizedItems) {
      await connection.query(
        `INSERT INTO CHITIET_DH
          (ma_dh, ma_sp, so_luong, don_gia_ban, thanh_tien)
         VALUES (?, ?, ?, ?, ?)`,
        [maDh, line.ma_sp, line.so_luong, line.don_gia_ban, line.thanh_tien]
      );

      await connection.query(
        'UPDATE SANPHAM SET so_luong_ton = GREATEST(so_luong_ton - ?, 0) WHERE ma_sp = ?',
        [line.so_luong, line.ma_sp]
      );
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công!',
      data: {
        ma_dh: maDh,
        tong_thanh_toan: tongThanhToan,
        giam_gia_diem: diemSuDung,
        trang_thai_dh: 'ChoXacNhan'
      }
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Create order failed:', error);
    return res.status(500).json({
      success: false,
      message: error.sqlMessage || error.message || 'Lỗi khi lưu đơn hàng.'
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// Sửa thông tin đơn hàng (CHỈ khi trang_thai_dh = 'ChoXacNhan')
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const tenNguoiNhan = String(req.body.nguoi_nhan || '').trim();
  const sdtNhan = String(req.body.sdt_nhan || '').trim();
  const diaChiGiao = String(req.body.dia_chi_giao || '').trim();
  const phuongThucTt = String(req.body.phuong_thuc_tt || 'COD').trim();
  const phiShip = Number(req.body.phi_van_chuyen) >= 0 ? Number(req.body.phi_van_chuyen) : 0;
  const ghiChu = req.body.ghi_chu !== undefined ? String(req.body.ghi_chu || '').trim() || null : undefined;

  if (!tenNguoiNhan || !sdtNhan || !diaChiGiao) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ Họ tên người nhận, Số điện thoại và Địa chỉ giao hàng!'
    });
  }

  if (!/^0\d{9}$/.test(sdtNhan)) {
    return res.status(400).json({
      success: false,
      message: 'Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!'
    });
  }

  try {
    const [orderRows] = await db.query(
      'SELECT ma_dh, trang_thai_dh, phi_van_chuyen, tong_thanh_toan, ghi_chu FROM DONHANG WHERE ma_dh = ? LIMIT 1',
      [id]
    );

    if (orderRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy đơn hàng #${id}.`
      });
    }

    const currentOrder = orderRows[0];
    if (currentOrder.trang_thai_dh !== 'ChoXacNhan') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ được chỉnh sửa đơn hàng đang ở trạng thái "Chờ xác nhận"!'
      });
    }

    const [detailRows] = await db.query(
      'SELECT COALESCE(SUM(thanh_tien), 0) AS tongTienHang FROM CHITIET_DH WHERE ma_dh = ?',
      [id]
    );
    const tongTienHang = Number(detailRows[0].tongTienHang || 0);
    const newTongThanhToan =
      tongTienHang > 0
        ? tongTienHang + phiShip
        : Math.max(0, Number(currentOrder.tong_thanh_toan) - Number(currentOrder.phi_van_chuyen || 0)) + phiShip;

    const finalGhiChu = ghiChu !== undefined ? ghiChu : currentOrder.ghi_chu;

    await db.query(
      `UPDATE DONHANG
       SET nguoi_nhan = ?, sdt_nhan = ?, dia_chi_giao = ?, phuong_thuc_tt = ?,
           phi_van_chuyen = ?, tong_thanh_toan = ?, ghi_chu = ?
       WHERE ma_dh = ?`,
      [tenNguoiNhan, sdtNhan, diaChiGiao, phuongThucTt, phiShip, newTongThanhToan, finalGhiChu, id]
    );

    res.json({ success: true, message: 'Cập nhật thông tin đơn hàng thành công!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Cập nhật trạng thái đơn hàng
router.put('/:id/status', async (req, res) => {
  const { id } = req.params;
  const trangThaiDh = String(req.body.trang_thai_dh || '').trim();
  const maNvDuyet = req.body.ma_nv_duyet ? Number(req.body.ma_nv_duyet) : null;

  if (!VALID_ORDER_STATUSES.includes(trangThaiDh)) {
    return res.status(400).json({
      success: false,
      message: 'Trạng thái đơn hàng không hợp lệ!'
    });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      'SELECT ma_dh, trang_thai_dh FROM DONHANG WHERE ma_dh = ? LIMIT 1',
      [id]
    );

    if (orderRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy đơn hàng #${id}.`
      });
    }

    const oldStatus = orderRows[0].trang_thai_dh;

    if (oldStatus !== 'DaHuy' && trangThaiDh === 'DaHuy') {
      const [items] = await connection.query(
        'SELECT ma_sp, so_luong FROM CHITIET_DH WHERE ma_dh = ?',
        [id]
      );
      for (const item of items) {
        await connection.query(
          'UPDATE SANPHAM SET so_luong_ton = so_luong_ton + ? WHERE ma_sp = ?',
          [item.so_luong, item.ma_sp]
        );
      }
    }

    if (oldStatus === 'DaHuy' && trangThaiDh !== 'DaHuy') {
      const [items] = await connection.query(
        'SELECT ma_sp, so_luong FROM CHITIET_DH WHERE ma_dh = ?',
        [id]
      );
      for (const item of items) {
        await connection.query(
          'UPDATE SANPHAM SET so_luong_ton = GREATEST(so_luong_ton - ?, 0) WHERE ma_sp = ?',
          [item.so_luong, item.ma_sp]
        );
      }
    }

    await connection.query(
      `UPDATE DONHANG
       SET trang_thai_dh = ?, ma_nv_duyet = COALESCE(?, ma_nv_duyet)
       WHERE ma_dh = ?`,
      [trangThaiDh, maNvDuyet, id]
    );

    await connection.commit();
    res.json({ success: true, message: 'Cập nhật trạng thái đơn hàng thành công!' });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// Khách hàng gửi yêu cầu hoàn tiền cho đơn chuyển khoản đã hủy
router.post('/:id/refund-request', async (req, res) => {
  const { id } = req.params;
  const bankName = sanitizeRefundField(req.body.ten_ngan_hang);
  const accountNo = sanitizeRefundField(req.body.so_tai_khoan).replace(/\s+/g, '');
  const accountOwner = sanitizeRefundField(req.body.chu_tai_khoan);

  if (!bankName || !accountNo || !accountOwner) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản!'
    });
  }

  try {
    const [orderRows] = await db.query(
      'SELECT ma_dh, trang_thai_dh, phuong_thuc_tt, ghi_chu FROM DONHANG WHERE ma_dh = ? LIMIT 1',
      [id]
    );
    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: `Không tìm thấy đơn hàng #${id}.` });
    }

    const order = orderRows[0];
    if (order.trang_thai_dh !== 'DaHuy') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ gửi được yêu cầu hoàn tiền cho đơn hàng đã hủy!'
      });
    }
    if (String(order.phuong_thuc_tt || '').trim().toLowerCase() !== 'chuyển khoản') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ áp dụng hoàn tiền cho đơn thanh toán chuyển khoản!'
      });
    }

    const { cleanNote } = parseOrderNotes(order.ghi_chu);
    const requestedAt = new Date().toISOString();
    const refundTag = buildRefundTag({
      status: 'ChoHoan',
      bankName,
      accountNo,
      accountOwner,
      requestedAt
    });
    const nextGhiChu = [cleanNote, refundTag].filter(Boolean).join(' | ');

    await db.query('UPDATE DONHANG SET ghi_chu = ? WHERE ma_dh = ?', [nextGhiChu, id]);

    return res.json({
      success: true,
      message: 'Đã gửi yêu cầu hoàn tiền thành công!',
      data: { status: 'ChoHoan', bankName, accountNo, accountOwner, requestedAt }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Admin xác nhận đã hoàn tiền cho đơn hàng
router.put('/:id/refund-complete', async (req, res) => {
  const { id } = req.params;
  try {
    const [orderRows] = await db.query(
      'SELECT ma_dh, ghi_chu FROM DONHANG WHERE ma_dh = ? LIMIT 1',
      [id]
    );
    if (orderRows.length === 0) {
      return res.status(404).json({ success: false, message: `Không tìm thấy đơn hàng #${id}.` });
    }

    const { cleanNote, refundRequest } = parseOrderNotes(orderRows[0].ghi_chu);
    if (!refundRequest) {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng này chưa có yêu cầu hoàn tiền!'
      });
    }

    const completedAt = new Date().toISOString();
    const updatedTag = buildRefundTag({
      ...refundRequest,
      status: 'DaHoan',
      completedAt
    });
    const nextGhiChu = [cleanNote, updatedTag].filter(Boolean).join(' | ');

    await db.query('UPDATE DONHANG SET ghi_chu = ? WHERE ma_dh = ?', [nextGhiChu, id]);

    return res.json({
      success: true,
      message: 'Đã xác nhận hoàn tiền thành công!'
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Xóa đơn hàng (CHỈ khi trang_thai_dh = 'ChoXacNhan')
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [orderRows] = await connection.query(
      'SELECT ma_dh, trang_thai_dh FROM DONHANG WHERE ma_dh = ? LIMIT 1',
      [id]
    );

    if (orderRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy đơn hàng #${id}.`
      });
    }

    if (orderRows[0].trang_thai_dh !== 'ChoXacNhan') {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Chỉ được xóa đơn hàng đang ở trạng thái "Chờ xác nhận"!'
      });
    }

    const [items] = await connection.query(
      'SELECT ma_sp, so_luong FROM CHITIET_DH WHERE ma_dh = ?',
      [id]
    );
    for (const item of items) {
      await connection.query(
        'UPDATE SANPHAM SET so_luong_ton = so_luong_ton + ? WHERE ma_sp = ?',
        [item.so_luong, item.ma_sp]
      );
    }

    await connection.query('DELETE FROM CHITIET_DH WHERE ma_dh = ?', [id]);
    await connection.query('DELETE FROM DONHANG WHERE ma_dh = ?', [id]);

    await connection.commit();
    res.json({ success: true, message: `Đã xóa đơn hàng #${id}!` });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;