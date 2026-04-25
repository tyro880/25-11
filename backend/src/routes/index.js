const express = require('express');
const router = express.Router();
const db = require('../database');
const pdfParser = require('../parsers/pdfParser');
const citationFormatter = require('../formatters/citationFormatter');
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

router.get('/references', (req, res) => {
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

router.get('/references/:id', (req, res) => {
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

router.post('/references', (req, res) => {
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

router.put('/references/:id', (req, res) => {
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

router.delete('/references/:id', (req, res) => {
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

router.delete('/references', (req, res) => {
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

router.post('/references/parse', upload.single('pdf'), async (req, res) => {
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

router.get('/format/:style/:id', (req, res) => {
  try {
    const { style, id } = req.params;

    const reference = db.prepare('SELECT * FROM references WHERE id = ?').get(id);

    if (!reference) {
      return res.status(404).json({ error: '文献不存在' });
    }

    const validStyles = ['gb7714', 'apa', 'mla'];
    if (!validStyles.includes(style.toLowerCase())) {
      return res.status(400).json({ error: '不支持的引用格式' });
    }

    const citation = citationFormatter.format(reference, style);
    res.json({ style, citation, reference });
  } catch (error) {
    console.error('格式化引用失败:', error);
    res.status(500).json({ error: '格式化引用失败' });
  }
});

router.post('/format/batch/:style', (req, res) => {
  try {
    const { style } = req.params;
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: '请提供文献ID列表' });
    }

    const validStyles = ['gb7714', 'apa', 'mla'];
    if (!validStyles.includes(style.toLowerCase())) {
      return res.status(400).json({ error: '不支持的引用格式' });
    }

    const placeholders = ids.map(() => '?').join(',');
    const references = db.prepare(`SELECT * FROM references WHERE id IN (${placeholders}) ORDER BY id`).all(...ids);

    const citations = citationFormatter.formatBatch(references, style);

    res.json({
      style,
      citations,
      references,
      formatted: citations.join('\n\n')
    });
  } catch (error) {
    console.error('批量格式化失败:', error);
    res.status(500).json({ error: '批量格式化失败' });
  }
});

router.get('/tags', (req, res) => {
  try {
    const tags = db.prepare(`
      SELECT t.*, COUNT(rt.reference_id) as reference_count
      FROM tags t
      LEFT JOIN reference_tags rt ON t.id = rt.tag_id
      GROUP BY t.id
      ORDER BY t.name
    `).all();

    res.json(tags);
  } catch (error) {
    console.error('获取标签列表失败:', error);
    res.status(500).json({ error: '获取标签列表失败' });
  }
});

router.post('/tags', (req, res) => {
  try {
    const { name, color } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: '标签名称不能为空' });
    }

    const existing = db.prepare('SELECT * FROM tags WHERE name = ?').get(name.trim());
    if (existing) {
      return res.status(400).json({ error: '标签已存在' });
    }

    const insert = db.prepare('INSERT INTO tags (name, color) VALUES (?, ?)');
    const result = insert.run(name.trim(), color || '#3b82f6');

    res.status(201).json({ id: result.lastInsertRowid, name: name.trim(), color: color || '#3b82f6' });
  } catch (error) {
    console.error('创建标签失败:', error);
    res.status(500).json({ error: '创建标签失败' });
  }
});

router.put('/tags/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({ error: '标签名称不能为空' });
    }

    const existing = db.prepare('SELECT * FROM tags WHERE name = ? AND id != ?').get(name.trim(), id);
    if (existing) {
      return res.status(400).json({ error: '标签名称已存在' });
    }

    const update = db.prepare('UPDATE tags SET name = ?, color = ? WHERE id = ?');
    const result = update.run(name.trim(), color || '#3b82f6', id);

    if (result.changes === 0) {
      return res.status(404).json({ error: '标签不存在' });
    }

    res.json({ message: '标签更新成功' });
  } catch (error) {
    console.error('更新标签失败:', error);
    res.status(500).json({ error: '更新标签失败' });
  }
});

router.delete('/tags/:id', (req, res) => {
  try {
    const { id } = req.params;

    db.prepare('DELETE FROM reference_tags WHERE tag_id = ?').run(id);
    const result = db.prepare('DELETE FROM tags WHERE id = ?').run(id);

    if (result.changes === 0) {
      return res.status(404).json({ error: '标签不存在' });
    }

    res.json({ message: '标签删除成功' });
  } catch (error) {
    console.error('删除标签失败:', error);
    res.status(500).json({ error: '删除标签失败' });
  }
});

router.get('/stats', (req, res) => {
  try {
    const totalReferences = db.prepare('SELECT COUNT(*) as count FROM references').get().count;
    const totalTags = db.prepare('SELECT COUNT(*) as count FROM tags').get().count;
    const years = db.prepare('SELECT DISTINCT year FROM references WHERE year IS NOT NULL ORDER BY year DESC').all().map(r => r.year);

    res.json({
      totalReferences,
      totalTags,
      years
    });
  } catch (error) {
    console.error('获取统计信息失败:', error);
    res.status(500).json({ error: '获取统计信息失败' });
  }
});

module.exports = router;
