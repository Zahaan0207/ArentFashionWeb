const express = require('express');
const router = express.Router();
const db = require('../config/db');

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

const buildSkuPrefix = (tenSp) => {
  const clean = String(tenSp || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]+/g, ' ')
    .trim();

  if (!clean) return 'SP';
  return (
    clean
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase())
      .join('')
      .slice(0, 3) || 'SP'
  );
};

const generateUniqueSku = async (tenSp, excludeMaSp = null) => {
  const prefix = buildSkuPrefix(tenSp);
  const [rows] = await db.query(
    'SELECT ma_sp, ma_sku FROM SANPHAM WHERE ma_sku LIKE ?',
    [`${prefix}%`]
  );

  const usedNumbers = new Set();
    for (const r of rows) {
    if (excludeMaSp && Number(r.ma_sp) === Number(excludeMaSp)) continue;
    const suffix = String(r.ma_sku || '').slice(prefix.length);
    if (/^\d+$/.test(suffix)) {
      usedNumbers.add(Number(suffix));
    }
  }

  let seq = 1;
  while (usedNumbers.has(seq)) {
    seq += 1;
  }
  const padLen = Math.max(2, 5 - prefix.length);
  return `${prefix}${String(seq).padStart(padLen, '0')}`.slice(0, 10);
};

const resolveDanhMucId = async (maDmInput, tenDmInput) => {
  if (maDmInput) {
    const [byId] = await db.query(
      'SELECT ma_dm FROM DANHMUC WHERE ma_dm = ? LIMIT 1',
      [Number(maDmInput)]
    );
    if (byId.length > 0) return byId[0].ma_dm;
  }

  const cleanTenDm = String(tenDmInput || '').trim();
  if (cleanTenDm) {
    const [byName] = await db.query(
      'SELECT ma_dm FROM DANHMUC WHERE ten_dm = ? LIMIT 1',
      [cleanTenDm]
    );
    if (byName.length > 0) return byName[0].ma_dm;

    const [inserted] = await db.query(
      'INSERT INTO DANHMUC (ten_dm, mo_ta, trang_thai) VALUES (?, ?, 1)',
      [cleanTenDm, `Danh mục ${cleanTenDm}`]
    );
    return inserted.insertId;
  }

  return null;
};

// Lấy danh sách danh mục
router.get('/danhmuc', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM DANHMUC ORDER BY ma_dm ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Lấy danh sách sản phẩm (kèm hinh_anh, hinh_anh_2, hinh_anh_3)
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT sp.ma_sp, sp.ma_sku, sp.ma_dm, dm.ten_dm AS ten_danh_muc,
              sp.ten_sp, sp.so_luong_ton, sp.gia_ban,
              sp.hinh_anh, sp.hinh_anh_2, sp.hinh_anh_3,
              sp.mo_ta_chi_tiet, sp.trang_thai, sp.ngay_tao,
              sp.ma_sp AS stt, sp.so_luong_ton AS so_luong, sp.gia_ban AS gia_goc
       FROM SANPHAM sp
       INNER JOIN DANHMUC dm ON dm.ma_dm = sp.ma_dm
       ORDER BY sp.ma_sp ASC`
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Thêm sản phẩm mới (tối đa 3 ảnh)
router.post('/', async (req, res) => {
  const formattedTenSp = formatTitleCase(req.body.ten_sp);
  const giaBan = Number(req.body.gia_ban ?? req.body.gia_goc);
  const soLuongTon = Number(req.body.so_luong_ton ?? req.body.so_luong ?? 0);
  const hinhAnh = req.body.hinh_anh ? String(req.body.hinh_anh).trim() : null;
  const hinhAnh2 = req.body.hinh_anh_2 ? String(req.body.hinh_anh_2).trim() : null;
  const hinhAnh3 = req.body.hinh_anh_3 ? String(req.body.hinh_anh_3).trim() : null;
  const moTaChiTiet = req.body.mo_ta_chi_tiet ? String(req.body.mo_ta_chi_tiet).trim() : null;
  const trangThai = req.body.trang_thai !== undefined ? Number(req.body.trang_thai) : 1;

  if (!formattedTenSp || !giaBan) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng điền đầy đủ Tên sản phẩm và Giá bán!'
    });
  }

  if (giaBan < 100000) {
    return res.status(400).json({
      success: false,
      message: 'Giá sản phẩm phải từ 100.000 đ trở lên!'
    });
  }

  if (soLuongTon < 0) {
    return res.status(400).json({
      success: false,
      message: 'Số lượng tồn không được nhỏ hơn 0!'
    });
  }

  try {
    const maDm = await resolveDanhMucId(req.body.ma_dm, req.body.ten_danh_muc);
    if (!maDm) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn danh mục hợp lệ!'
      });
    }

    const maSku = await generateUniqueSku(formattedTenSp);

    const [result] = await db.query(
      `INSERT INTO SANPHAM (ma_sku, ma_dm, ten_sp, so_luong_ton, gia_ban, hinh_anh, hinh_anh_2, hinh_anh_3, mo_ta_chi_tiet, trang_thai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [maSku, maDm, formattedTenSp, soLuongTon, giaBan, hinhAnh, hinhAnh2, hinhAnh3, moTaChiTiet, trangThai]
    );

    res.status(201).json({
      success: true,
      message: 'Thêm sản phẩm thành công!',
      id: result.insertId,
      ma_sku: maSku
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Cập nhật sản phẩm theo ma_sp
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const formattedTenSp = formatTitleCase(req.body.ten_sp);
  const giaBan = Number(req.body.gia_ban ?? req.body.gia_goc);
  const soLuongTon = Number(req.body.so_luong_ton ?? req.body.so_luong ?? 0);
  const hinhAnh = req.body.hinh_anh ? String(req.body.hinh_anh).trim() : null;
  const hinhAnh2 = req.body.hinh_anh_2 ? String(req.body.hinh_anh_2).trim() : null;
  const hinhAnh3 = req.body.hinh_anh_3 ? String(req.body.hinh_anh_3).trim() : null;
  const moTaChiTiet = req.body.mo_ta_chi_tiet ? String(req.body.mo_ta_chi_tiet).trim() : null;
  const trangThai = req.body.trang_thai !== undefined ? Number(req.body.trang_thai) : 1;

  if (!formattedTenSp || !giaBan) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng điền đầy đủ Tên sản phẩm và Giá bán!'
    });
  }

  if (giaBan < 100000) {
    return res.status(400).json({
      success: false,
      message: 'Giá sản phẩm phải từ 100.000 đ trở lên!'
    });
  }

  if (soLuongTon < 0) {
    return res.status(400).json({
      success: false,
      message: 'Số lượng tồn không được nhỏ hơn 0!'
    });
  }

  try {
    const [existingRows] = await db.query(
      'SELECT ma_sp, ten_sp, ma_sku FROM SANPHAM WHERE ma_sp = ? LIMIT 1',
      [id]
    );
    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không tìm thấy sản phẩm #${id}.`
      });
    }

    const maDm = await resolveDanhMucId(req.body.ma_dm, req.body.ten_danh_muc);
    if (!maDm) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn danh mục hợp lệ!'
      });
    }

    const oldName = formatTitleCase(existingRows[0].ten_sp);
    const maSku =
      oldName !== formattedTenSp
        ? await generateUniqueSku(formattedTenSp, id)
        : existingRows[0].ma_sku;

    await db.query(
      `UPDATE SANPHAM
       SET ma_sku = ?, ma_dm = ?, ten_sp = ?, so_luong_ton = ?, gia_ban = ?,
           hinh_anh = ?, hinh_anh_2 = ?, hinh_anh_3 = ?, mo_ta_chi_tiet = ?, trang_thai = ?
       WHERE ma_sp = ?`,
      [maSku, maDm, formattedTenSp, soLuongTon, giaBan, hinhAnh, hinhAnh2, hinhAnh3, moTaChiTiet, trangThai, id]
    );

    res.json({ success: true, message: 'Cập nhật sản phẩm thành công!', ma_sku: maSku });
  } catch (error) {
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

// Xóa sản phẩm theo ma_sp
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await db.query('DELETE FROM SANPHAM WHERE ma_sp = ?', [id]);
    res.json({ success: true, message: 'Xóa sản phẩm thành công!' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa sản phẩm đã có trong đơn hàng! Hãy chuyển sang "Ngừng bán".'
      });
    }
    res.status(500).json({ success: false, message: error.sqlMessage || error.message });
  }
});

module.exports = router;