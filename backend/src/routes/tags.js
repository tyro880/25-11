const express = require('express');
const router = express.Router();
const db = require('../database');

router.get('/', (req, res) => {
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

router.post('/', (req, res) => {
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

router.put('/:id', (req, res) => {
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

router.delete('/:id', (req, res) => {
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

module.exports = router;
