const express = require('express');
const router = express.Router();
const db = require('../database');
const citationFormatter = require('../formatters/citationFormatter');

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
