const express = require('express');
const router = express.Router();
const db = require('../database');
const pdfParser = require('../parsers/pdfParser');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('只支持PDF文件上传'), false);
    }
  },
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

router.get('/', (req, res) => {
  try {
    const { year, author, tag, search, sortBy = 'created_at', sortOrder = 'desc' } = req.query;

    let sql = `
      SELECT r.*, 
             GROUP_CONCAT(t.name) as tags,
             GROUP_CONCAT(t.color) as tag_colors
      FROM references r
      LEFT JOIN reference_tags rt ON r.id = rt.reference_id
      LEFT JOIN tags t ON rt.tag_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (year) {
      sql += ' AND r.year = ?';
      params.push(parseInt(year));
    }

    if (author) {
      sql += ' AND r.authors LIKE ?';
      params.push(`%${author}%`);
    }

    if (search) {
      sql += ' AND (r.title LIKE ? OR r.authors LIKE ? OR r.journal LIKE ? OR r.notes LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam, searchParam);
    }

    if (tag) {
      sql += ` AND EXISTS (
        SELECT 1 FROM reference_tags rt2 
        JOIN tags t2 ON rt2.tag_id = t2.id 
        WHERE rt2.reference_id = r.id AND t2.name = ?
      )`;
      params.push(tag);
    }

    sql += ' GROUP BY r.id';

    const validSortColumns = ['created_at', 'updated_at', 'year', 'title'];
    const validSortOrders = ['asc', 'desc'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'created_at';
    const sortDir = validSortOrders.includes(sortOrder.toLowerCase()) ? sortOrder.toUpperCase() : 'DESC';
    sql += ` ORDER BY r.${sortColumn} ${sortDir}`;

    const references = db.prepare(sql).all(...params);

    const result = references.map(ref => ({
      ...ref,
      tags: ref.tags ? ref.tags.split(',') : [],
      tag_colors: ref.tag_colors ? ref.tag_colors.split(',') : []
    }));

    res.json(result);
  } catch (error) {
    console.error('获取文献列表失败:', error);
    res.status(500).json({ error: '获取文献列表失败' });
  }
});

router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const reference = db.prepare(`
      SELECT r.*, 
             GROUP_CONCAT(t.name) as tags,
             GROUP_CONCAT(t.color) as tag_colors
      FROM references r
      LEFT JOIN reference_tags rt ON r.id = rt.reference_id
      LEFT JOIN tags t ON rt.tag_id = t.id
      WHERE r.id = ?
      GROUP BY r.id
    `).get(id);

    if (!reference) {
      return res.status(404).json({ error: '文献不存在' });
    }

    const result = {
      ...reference,
      tags: reference.tags ? reference.tags.split(',') : [],
      tag_colors: reference.tag_colors ? reference.tag_colors.split(',') : []
    };

    res.json(result);
  } catch (error) {
    console.error('获取文献详情失败:', error);
    res.status(500).json({ error: '获取文献详情失败' });
  }
});

router.post('/', (req, res) => {
  try {
    const { title, authors, year, journal, volume, issue, pages, doi, publisher, book_title, city, document_type, notes, tags } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: '标题不能为空' });
    }

    const insert = db.prepare(`
      INSERT INTO references (title, authors, year, journal, volume, issue, pages, doi, publisher, book_title, city, document_type, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = insert.run(
      title.trim(),
      authors || '',
      year || null,
      journal || '',
      volume || '',
      issue || '',
      pages || '',
      doi || '',
      publisher || '',
      book_title || '',
      city || '',
      document_type || 'journal',
      notes || ''
    );

    const referenceId = result.lastInsertRowid;

    if (tags && Array.isArray(tags) && tags.length > 0) {
      const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
      const insertReferenceTag = db.prepare('INSERT OR IGNORE INTO reference_tags (reference_id, tag_id) VALUES (?, ?)');

      for (const tagName of tags) {
        if (tagName && tagName.trim()) {
          insertTag.run(tagName.trim());
          const tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(tagName.trim());
          if (tag) {
            insertReferenceTag.run(referenceId, tag.id);
          }
        }
      }
    }

    res.status(201).json({ id: referenceId, message: '文献添加成功' });
  } catch (error) {
    console.error('添加文献失败:', error);
    res.status(500).json({ error: '添加文献失败' });
  }
});

router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { title, authors, year, journal, volume, issue, pages, doi, publisher, book_title, city, document_type, notes, tags } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: '标题不能为空' });
    }

    const update = db.prepare(`
      UPDATE references 
      SET title = ?, authors = ?, year = ?, journal = ?, volume = ?, issue = ?, pages = ?, doi = ?, publisher = ?, book_title = ?, city = ?, document_type = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);

    const result = update.run(
      title.trim(),
      authors || '',
      year || null,
      journal || '',
      volume || '',
      issue || '',
      pages || '',
      doi || '',
      publisher || '',
      book_title || '',
      city || '',
      document_type || 'journal',
      notes || '',
      id
    );

    if (result.changes === 0) {
      return res.status(404).json({ error: '文献不存在' });
    }

    if (tags !== undefined) {
      db.prepare('DELETE FROM reference_tags WHERE reference_id = ?').run(id);

      if (Array.isArray(tags) && tags.length > 0) {
        const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
        const insertReferenceTag = db.prepare('INSERT INTO reference_tags (reference_id, tag_id) VALUES (?, ?)');

        for (const tagName of tags) {
          if (tagName && tagName.trim()) {
            insertTag.run(tagName.trim());
            const tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(tagName.trim());
            if (tag) {
              insertReferenceTag.run(id, tag.id);
            }
          }
        }
      }
    }

    res.json({ message: '文献更新成功' });
  } catch (error) {
    console.error('更新文献失败:', error);
    res.status(500).json({ error: '更新文献失败' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    db.prepare('DELETE FROM reference_tags WHERE reference_id = ?').run(id);
    const result = db.prepare('DELETE FROM references WHERE id = ?').run(id);

    if (result.changes === 0) {
      return res.status(404).json({ error: '文献不存在' });
    }

    res.json({ message: '文献删除成功' });
  } catch (error) {
    console.error('删除文献失败:', error);
    res.status(500).json({ error: '删除文献失败' });
  }
});

router.delete('/', (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请提供要删除的文献ID列表' });
    }

    const placeholders = ids.map(() => '?').join(',');
    
    db.prepare(`DELETE FROM reference_tags WHERE reference_id IN (${placeholders})`).run(...ids);
    const result = db.prepare(`DELETE FROM references WHERE id IN (${placeholders})`).run(...ids);

    res.json({ message: `成功删除 ${result.changes} 篇文献`, deleted: result.changes });
  } catch (error) {
    console.error('批量删除文献失败:', error);
    res.status(500).json({ error: '批量删除文献失败' });
  }
});

router.post('/parse', upload.single('pdf'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传PDF文件' });
    }

    const buffer = fs.readFileSync(req.file.path);
    const metadata = await pdfParser.parse(buffer);

    fs.unlinkSync(req.file.path);

    res.json(metadata);
  } catch (error) {
    console.error('解析PDF失败:', error);
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: '解析PDF失败: ' + error.message });
  }
});

module.exports = router;
