const db = require('./database');

const sampleReferences = [
  {
    title: 'Attention Is All You Need',
    authors: 'Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Lukasz Kaiser, Illia Polosukhin',
    year: 2017,
    journal: 'Advances in Neural Information Processing Systems',
    volume: '30',
    pages: '5998-6008',
    document_type: 'conference',
    notes: 'Transformer架构的经典论文，彻底改变了NLP领域'
  },
  {
    title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
    authors: 'Jacob Devlin, Ming-Wei Chang, Kenton Lee, Kristina Toutanova',
    year: 2019,
    journal: 'Proceedings of the 2019 Conference of the North American Chapter of the Association for Computational Linguistics',
    volume: '1',
    pages: '4171-4186',
    doi: '10.18653/v1/N19-1423',
    document_type: 'conference',
    notes: 'BERT模型，双向预训练语言模型的里程碑'
  },
  {
    title: 'Generative Adversarial Nets',
    authors: 'Ian J. Goodfellow, Jean Pouget-Abadie, Mehdi Mirza, Bing Xu, David Warde-Farley, Sherjil Ozair, Aaron Courville, Yoshua Bengio',
    year: 2014,
    journal: 'Advances in Neural Information Processing Systems',
    volume: '27',
    pages: '2672-2680',
    document_type: 'conference',
    notes: 'GANs的奠基之作'
  },
  {
    title: 'Deep Learning',
    authors: 'Ian Goodfellow, Yoshua Bengio, Aaron Courville',
    year: 2016,
    publisher: 'MIT Press',
    city: 'Cambridge, MA',
    document_type: 'book',
    notes: '深度学习经典教材'
  },
  {
    title: 'ImageNet Classification with Deep Convolutional Neural Networks',
    authors: 'Alex Krizhevsky, Ilya Sutskever, Geoffrey E. Hinton',
    year: 2012,
    journal: 'Communications of the ACM',
    volume: '60',
    issue: '6',
    pages: '84-90',
    doi: '10.1145/3065386',
    document_type: 'journal',
    notes: 'AlexNet，深度学习复兴的标志性论文'
  }
];

const sampleTags = [
  { name: '深度学习', color: '#3b82f6' },
  { name: '自然语言处理', color: '#10b981' },
  { name: '计算机视觉', color: '#f59e0b' },
  { name: '生成模型', color: '#ef4444' },
  { name: '必读经典', color: '#8b5cf6' }
];

function initSampleData() {
  const existingReferences = db.prepare('SELECT COUNT(*) as count FROM references').get();
  
  if (existingReferences.count > 0) {
    console.log('数据库已有数据，跳过示例数据初始化');
    return;
  }

  const insertReference = db.prepare(`
    INSERT INTO references (title, authors, year, journal, volume, issue, pages, doi, publisher, city, document_type, notes)
    VALUES (@title, @authors, @year, @journal, @volume, @issue, @pages, @doi, @publisher, @city, @document_type, @notes)
  `);

  const insertTag = db.prepare('INSERT OR IGNORE INTO tags (name, color) VALUES (@name, @color)');
  const insertReferenceTag = db.prepare('INSERT INTO reference_tags (reference_id, tag_id) VALUES (?, ?)');

  const insertMany = db.transaction((references) => {
    for (const ref of references) {
      const result = insertReference.run(ref);
      const refId = result.lastInsertRowid;

      if (ref.title.includes('Transformer') || ref.title.includes('BERT')) {
        const tagId1 = db.prepare('SELECT id FROM tags WHERE name = ?').get('自然语言处理')?.id;
        if (tagId1) insertReferenceTag.run(refId, tagId1);
        const tagId2 = db.prepare('SELECT id FROM tags WHERE name = ?').get('深度学习')?.id;
        if (tagId2) insertReferenceTag.run(refId, tagId2);
        const tagId3 = db.prepare('SELECT id FROM tags WHERE name = ?').get('必读经典')?.id;
        if (tagId3) insertReferenceTag.run(refId, tagId3);
      } else if (ref.title.includes('Adversarial') || ref.title.includes('GAN')) {
        const tagId1 = db.prepare('SELECT id FROM tags WHERE name = ?').get('生成模型')?.id;
        if (tagId1) insertReferenceTag.run(refId, tagId1);
        const tagId2 = db.prepare('SELECT id FROM tags WHERE name = ?').get('深度学习')?.id;
        if (tagId2) insertReferenceTag.run(refId, tagId2);
        const tagId3 = db.prepare('SELECT id FROM tags WHERE name = ?').get('必读经典')?.id;
        if (tagId3) insertReferenceTag.run(refId, tagId3);
      } else if (ref.title.includes('ImageNet') || ref.title.includes('Convolutional')) {
        const tagId1 = db.prepare('SELECT id FROM tags WHERE name = ?').get('计算机视觉')?.id;
        if (tagId1) insertReferenceTag.run(refId, tagId1);
        const tagId2 = db.prepare('SELECT id FROM tags WHERE name = ?').get('深度学习')?.id;
        if (tagId2) insertReferenceTag.run(refId, tagId2);
        const tagId3 = db.prepare('SELECT id FROM tags WHERE name = ?').get('必读经典')?.id;
        if (tagId3) insertReferenceTag.run(refId, tagId3);
      } else if (ref.document_type === 'book') {
        const tagId1 = db.prepare('SELECT id FROM tags WHERE name = ?').get('深度学习')?.id;
        if (tagId1) insertReferenceTag.run(refId, tagId1);
        const tagId2 = db.prepare('SELECT id FROM tags WHERE name = ?').get('必读经典')?.id;
        if (tagId2) insertReferenceTag.run(refId, tagId2);
      }
    }
  });

  for (const tag of sampleTags) {
    insertTag.run(tag);
  }

  insertMany(sampleReferences);
  console.log('✅ 示例数据初始化完成！');
  console.log(`📚 添加了 ${sampleReferences.length} 篇示例文献`);
  console.log(`🏷️ 添加了 ${sampleTags.length} 个标签`);
}

module.exports = initSampleData;
