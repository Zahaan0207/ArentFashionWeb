const express = require('express');
const router = express.Router();
const db = require('../config/db');

const PHONE_REGEX = /^0\d{9}$/;
const ALLOWED_ROLE_NAMES = ['Admin', 'NVBanHang', 'KhachHang'];

const isCustomerAccount = (_maVaiTro, tenVaiTro) =>
  String(tenVaiTro || '').trim().toLowerCase() === 'khachhang';

const resolveVaiTroId = async (maVaiTroInput, tenVaiTroInput) => {
  if (tenVaiTroInput) {
    const cleanTen = String(tenVaiTroInput).trim();
    if (!ALLOWED_ROLE_NAMES.includes(cleanTen)) return null;
    const [byName] = await db.query(
      'SELECT ma_vaitro FROM VAITRO WHERE ten_vaitro = ? LIMIT 1',
      [cleanTen]
    );
    if (byName.length > 0) return byName[0].ma_vaitro;
  }

  if (maVaiTroInput) {
    const [byId] = await db.query(
      'SELECT ma_vaitro, ten_vaitro FROM VAITRO WHERE ma_vaitro = ? LIMIT 1',
      [Number(maVaiTroInput)]
    );
    if (byId.length > 0 && ALLOWED_ROLE_NAMES.includes(byId[0].ten_vaitro)) {
      return byId[0].ma_vaitro;
    }
  }

  return null;
};

// Lấy danh sách vai trò
router.get('/vaitro', async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM VAITRO WHERE ten_vaitro IN ('Admin', 'NVBanHang', 'KhachHang') ORDER BY ma_vaitro ASC"
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Lấy danh sách người dùng (JOIN VAITRO) - ẩn mật khẩu khách hàng
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT nd.ma_nd, nd.ma_vaitro, vt.ten_vaitro, nd.ho_ten,
              nd.ten_dang_nhap, nd.email,
              CASE WHEN LOWER(vt.ten_vaitro) = 'khachhang' THEN NULL ELSE nd.mat_khau END AS mat_khau,
              nd.dien_thoai, nd.dia_chi, nd.trang_thai, nd.ngay_tao
       FROM NGUOIDUNG nd
       INNER JOIN VAITRO vt ON vt.ma_vaitro = nd.ma_vaitro
       WHERE vt.ten_vaitro IN ('Admin', 'NVBanHang', 'KhachHang')
       ORDER BY nd.ma_nd ASC`
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Thêm người dùng mới
router.post('/', async (req, res) => {
  const hoTen = String(req.body.ho_ten || '').trim();
  const tenDangNhap = String(req.body.ten_dang_nhap || '').trim();
  const emailRaw = String(req.body.email || '').trim();
  const email = emailRaw || null;
  const matKhau = String(req.body.mat_khau || '').trim();
  const dienThoai = String(req.body.dien_thoai || '').trim();
  const diaChi = String(req.body.dia_chi || '').trim();
  const trangThai = req.body.trang_thai !== undefined ? Number(req.body.trang_thai) : 1;

  if (!hoTen || !tenDangNhap || !matKhau || !dienThoai) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập, Mật khẩu và Số điện thoại!'
    });
  }

  if (!PHONE_REGEX.test(dienThoai)) {
    return res.status(400).json({
      success: false,
      message: 'Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!'
    });
  }

  try {
    const maVaiTro = await resolveVaiTroId(req.body.ma_vaitro, req.body.ten_vaitro);
    if (!maVaiTro) {
      return res.status(400).json({
        success: false,
        message: 'Vai trò không hợp lệ!'
      });
    }

    const [duplicate] = await db.query(
      'SELECT ma_nd FROM NGUOIDUNG WHERE ten_dang_nhap = ? OR (email IS NOT NULL AND email = ?) OR dien_thoai = ? LIMIT 1',
      [tenDangNhap, email, dienThoai]
    );
    if (duplicate.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Tên đăng nhập, Email hoặc Số điện thoại đã tồn tại!'
      });
    }

    const [result] = await db.query(
      `INSERT INTO NGUOIDUNG (ma_vaitro, ho_ten, ten_dang_nhap, email, mat_khau, dien_thoai, dia_chi, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [maVaiTro, hoTen, tenDangNhap, email, matKhau, dienThoai, diaChi, trangThai]
    );

    res.status(201).json({
      success: true,
      message: 'Thêm người dùng thành công!',
      id: result.insertId
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Cập nhật người dùng (Khách hàng chỉ được phép cập nhật trang_thai)
router.put('/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const [existingRows] = await db.query(
      `SELECT nd.ma_nd, nd.ma_vaitro, vt.ten_vaitro
       FROM NGUOIDUNG nd
       INNER JOIN VAITRO vt ON vt.ma_vaitro = nd.ma_vaitro
       WHERE nd.ma_nd = ?
       LIMIT 1`,
      [id]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
    }

    const existingUser = existingRows[0];
    if (isCustomerAccount(existingUser.ma_vaitro, existingUser.ten_vaitro)) {
      const customerStatus = req.body.trang_thai !== undefined ? Number(req.body.trang_thai) : 1;
      if (![0, 1].includes(customerStatus)) {
        return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ!' });
      }
      await db.query('UPDATE NGUOIDUNG SET trang_thai = ? WHERE ma_nd = ?', [customerStatus, id]);
      return res.json({ success: true, message: 'Cập nhật trạng thái khách hàng thành công!' });
    }

    const hoTen = String(req.body.ho_ten || '').trim();
    const tenDangNhap = String(req.body.ten_dang_nhap || '').trim();
    const emailRaw = String(req.body.email || '').trim();
    const email = emailRaw || null;
    const matKhau = String(req.body.mat_khau || '').trim();
    const dienThoai = String(req.body.dien_thoai || '').trim();
    const diaChi = String(req.body.dia_chi || '').trim();
    const trangThai = req.body.trang_thai !== undefined ? Number(req.body.trang_thai) : 1;

    if (!hoTen || !tenDangNhap || !matKhau || !dienThoai) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập, Mật khẩu và Số điện thoại!'
      });
    }

    if (!PHONE_REGEX.test(dienThoai)) {
      return res.status(400).json({
        success: false,
        message: 'Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!'
      });
    }

    const maVaiTro = await resolveVaiTroId(req.body.ma_vaitro, req.body.ten_vaitro);
    if (!maVaiTro) {
      return res.status(400).json({
        success: false,
        message: 'Vai trò không hợp lệ!'
      });
    }

    const [duplicate] = await db.query(
      `SELECT ma_nd FROM NGUOIDUNG
       WHERE ma_nd != ? AND (ten_dang_nhap = ? OR (email IS NOT NULL AND email = ?) OR dien_thoai = ?)
       LIMIT 1`,
      [id, tenDangNhap, email, dienThoai]
    );
    if (duplicate.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Tên đăng nhập, Email hoặc Số điện thoại đã được dùng bởi tài khoản khác!'
      });
    }

    await db.query(
      `UPDATE NGUOIDUNG
       SET ma_vaitro = ?, ho_ten = ?, ten_dang_nhap = ?, email = ?, mat_khau = ?,
           dien_thoai = ?, dia_chi = ?, trang_thai = ?
       WHERE ma_nd = ?`,
      [maVaiTro, hoTen, tenDangNhap, email, matKhau, dienThoai, diaChi, trangThai, id]
    );

    res.json({ success: true, message: 'Cập nhật người dùng thành công!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Xóa người dùng
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM NGUOIDUNG WHERE ma_nd = ?', [id]);
    res.json({ success: true, message: 'Xóa người dùng thành công!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa người dùng đã có đơn hàng liên kết! Hãy chuyển trạng thái sang "Đã khóa".'
      });
    }
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

module.exports = router;