const express = require('express');
const router = express.Router();
const db = require('../config/db');

const PHONE_REGEX = /^0\d{9}$/;
const STAFF_ROLE_NAMES = new Set(['NVBanHang']);

// Đăng nhập (hỗ trợ nhập ten_dang_nhap hoặc email)
router.post('/login', async (req, res) => {
  const loginInput = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!loginInput || !password) {
    return res.status(400).json({ message: 'Vui lòng nhập Tên đăng nhập / Email và Mật khẩu.' });
  }

  try {
    const [rows] = await db.query(
      `SELECT nd.ma_nd, nd.ma_vaitro, nd.ho_ten, nd.ten_dang_nhap, nd.email, nd.mat_khau,
              nd.dien_thoai, nd.dia_chi, nd.trang_thai, vt.ten_vaitro
       FROM NGUOIDUNG nd
       INNER JOIN VAITRO vt ON vt.ma_vaitro = nd.ma_vaitro
       WHERE nd.ten_dang_nhap = ? OR nd.email = ?
       LIMIT 1`,
      [loginInput, loginInput]
    );

    const user = rows[0];
    if (!user || Number(user.trang_thai) !== 1) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
    }

    if (password !== user.mat_khau) {
      return res.status(401).json({ message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
    }

    const cleanRole = String(user.ten_vaitro || '').trim();
    const isAdminAccount = cleanRole.toLowerCase() === 'admin';
    const isStaffAccount =
      STAFF_ROLE_NAMES.has(cleanRole) ||
      ['nvbanhang', 'nv bán hàng'].includes(cleanRole.toLowerCase());

    return res.json({
      user: {
        id: user.ma_nd,
        username: user.ten_dang_nhap,
        email: user.email || '',
        fullName: user.ho_ten,
        phone: user.dien_thoai || '',
        address: user.dia_chi || '',
        role: isAdminAccount ? 'admin' : isStaffAccount ? 'staff' : 'user',
        roleId: user.ma_vaitro,
        roleName: user.ten_vaitro
      }
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ message: 'Không thể đăng nhập lúc này.' });
  }
});

// Đăng ký thành viên mới (mặc định vai trò KhachHang)
router.post('/signup', async (req, res) => {
  const rawLogin = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';

  if (!rawLogin || !password || !fullName || !phone) {
    return res.status(400).json({ message: 'Vui lòng nhập đầy đủ thông tin.' });
  }

  if (!PHONE_REGEX.test(phone)) {
    return res.status(400).json({
      message: 'Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!'
    });
  }

  const isEmail = rawLogin.includes('@');
  const tenDangNhap = isEmail ? rawLogin.split('@')[0].trim() : rawLogin;
  const email = isEmail ? rawLogin : null;

  try {
    const [existing] = await db.query(
      'SELECT ma_nd FROM NGUOIDUNG WHERE ten_dang_nhap = ? OR (email IS NOT NULL AND email = ?) OR dien_thoai = ? LIMIT 1',
      [tenDangNhap, email, phone]
    );
    if (existing.length > 0) {
      return res.status(409).json({
        message: 'Tên đăng nhập, Email hoặc Số điện thoại đã tồn tại!'
      });
    }

    const [roleRows] = await db.query(
      "SELECT ma_vaitro FROM VAITRO WHERE ten_vaitro = 'KhachHang' LIMIT 1"
    );
    const maVaiTro = roleRows[0]?.ma_vaitro || 5;

    const [result] = await db.query(
      `INSERT INTO NGUOIDUNG (ma_vaitro, ho_ten, ten_dang_nhap, email, mat_khau, dien_thoai, dia_chi, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, '', 1)`,
      [maVaiTro, fullName, tenDangNhap, email, password, phone]
    );

    return res.status(201).json({
      user: {
        id: result.insertId,
        username: tenDangNhap,
        email: email || '',
        fullName,
        phone,
        address: '',
        role: 'user',
        roleName: 'KhachHang'
      }
    });
  } catch (error) {
    console.error('Signup failed:', error);
    return res.status(500).json({
      message: error.sqlMessage || 'Lỗi khi đăng ký tài khoản.'
    });
  }
});

// Cập nhật thông tin tài khoản người dùng
router.put('/profile', async (req, res) => {
  const userId = req.body.userId ? Number(req.body.userId) : null;
  const username = typeof req.body.username === 'string' ? req.body.username.trim() : '';
  const fullName = typeof req.body.fullName === 'string' ? req.body.fullName.trim() : '';
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
  const address = typeof req.body.address === 'string' ? req.body.address.trim() : '';

  if (!userId || !username || !fullName) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ Tên đăng nhập và Họ và tên!'
    });
  }

  if (phone && !PHONE_REGEX.test(phone)) {
    return res.status(400).json({
      success: false,
      message: 'Số điện thoại phải gồm đúng 10 số và bắt đầu bằng số 0!'
    });
  }

  try {
    const [existingUser] = await db.query(
      'SELECT ma_nd FROM NGUOIDUNG WHERE ma_nd = ? LIMIT 1',
      [userId]
    );
    if (existingUser.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản người dùng!'
      });
    }

    const [duplicate] = await db.query(
      `SELECT ma_nd FROM NGUOIDUNG
       WHERE ma_nd != ? AND (ten_dang_nhap = ? OR (? != '' AND dien_thoai = ?))
       LIMIT 1`,
      [userId, username, phone, phone]
    );
    if (duplicate.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Tên đăng nhập hoặc Số điện thoại đã được sử dụng bởi tài khoản khác!'
      });
    }

    await db.query(
      `UPDATE NGUOIDUNG
       SET ten_dang_nhap = ?, ho_ten = ?, dien_thoai = ?, dia_chi = ?
       WHERE ma_nd = ?`,
      [username, fullName, phone, address, userId]
    );

    const [rows] = await db.query(
      `SELECT nd.ma_nd, nd.ho_ten, nd.ten_dang_nhap, nd.email,
              nd.dien_thoai, nd.dia_chi, vt.ten_vaitro
       FROM NGUOIDUNG nd
       INNER JOIN VAITRO vt ON vt.ma_vaitro = nd.ma_vaitro
       WHERE nd.ma_nd = ?
       LIMIT 1`,
      [userId]
    );
    const updated = rows[0];

    return res.json({
      success: true,
      message: 'Cập nhật thông tin tài khoản thành công!',
      user: {
        id: updated.ma_nd,
        username: updated.ten_dang_nhap,
        email: updated.email || '',
        fullName: updated.ho_ten,
        phone: updated.dien_thoai || '',
        address: updated.dia_chi || '',
        role: updated.ten_vaitro === 'Admin' ? 'admin' : STAFF_ROLE_NAMES.has(updated.ten_vaitro) ? 'staff' : 'user',
        roleName: updated.ten_vaitro
      }
    });
  } catch (error) {
    console.error('Update profile failed:', error);
    return res.status(500).json({
      success: false,
      message: error.sqlMessage || 'Không thể cập nhật thông tin lúc này.'
    });
  }
});

// Đổi mật khẩu người dùng
router.put('/change-password', async (req, res) => {
  const userId = req.body.userId ? Number(req.body.userId) : null;
  const oldPassword = typeof req.body.oldPassword === 'string' ? req.body.oldPassword : '';
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!userId || !oldPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới!'
    });
  }

  try {
    const [rows] = await db.query(
      'SELECT ma_nd, mat_khau FROM NGUOIDUNG WHERE ma_nd = ? LIMIT 1',
      [userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy tài khoản người dùng!'
      });
    }

    if (rows[0].mat_khau !== oldPassword) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu hiện tại không chính xác!'
      });
    }

    await db.query('UPDATE NGUOIDUNG SET mat_khau = ? WHERE ma_nd = ?', [newPassword, userId]);

    return res.json({
      success: true,
      message: 'Đổi mật khẩu thành công!'
    });
  } catch (error) {
    console.error('Change password failed:', error);
    return res.status(500).json({
      success: false,
      message: error.sqlMessage || 'Không thể đổi mật khẩu lúc này.'
    });
  }
});

module.exports = router;