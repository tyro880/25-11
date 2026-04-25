const pdfParse = require('pdf-parse');

class PDFMetadataParser {
  async parse(buffer) {
    try {
      const data = await pdfParse(buffer);
      const text = data.text;
      const info = data.info || {};
      const metadata = this._extractFromText(text);

      if (info.Title && !metadata.title) {
        metadata.title = info.Title;
      }
      if (info.Author && !metadata.authors) {
        metadata.authors = info.Author;
      }
      if (info.CreationDate && !metadata.year) {
        const yearMatch = info.CreationDate.match(/D:(\d{4})/);
        if (yearMatch) {
          metadata.year = parseInt(yearMatch[1]);
        }
      }

      return metadata;
    } catch (error) {
      console.error('PDF解析失败:', error);
      return this._getDefaultMetadata();
    }
  }

  _extractFromText(text) {
    const metadata = this._getDefaultMetadata();
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const firstLines = lines.slice(0, 20).join('\n');

    metadata.title = this._extractTitle(firstLines, lines);
    metadata.authors = this._extractAuthors(firstLines, lines);
    metadata.year = this._extractYear(firstLines, text);
    metadata.journal = this._extractJournal(firstLines, text);
    metadata.pages = this._extractPages(firstLines, text);
    metadata.volume = this._extractVolume(firstLines, text);
    metadata.issue = this._extractIssue(firstLines, text);
    metadata.doi = this._extractDOI(firstLines, text);
    metadata.document_type = this._detectDocumentType(firstLines, text);

    return metadata;
  }

  _extractTitle(firstLines, lines) {
    const titlePatterns = [
      /(?:Title|Title of Article|Article Title)[:：]\s*(.+?)(?=\n[A-Z]|\n\s*\n|$)/is,
    ];

    for (const pattern of titlePatterns) {
      const match = firstLines.match(pattern);
      if (match && match[1].trim().length > 5) {
        return this._cleanTitle(match[1]);
      }
    }

    const nonEmptyLines = lines.filter(l => l.length > 10 && l.length < 200);
    for (let i = 0; i < Math.min(5, nonEmptyLines.length); i++) {
      const line = nonEmptyLines[i];
      if (!this._looksLikeAuthor(line) && !this._looksLikeJournal(line) && !this._looksLikeDate(line)) {
        return this._cleanTitle(line);
      }
    }

    return '';
  }

  _extractAuthors(firstLines) {
    const authorPatterns = [
      /(?:Authors?|By|Written by)[:：]\s*(.+?)(?=\n[A-Z][a-z]|\n\s*\n|$)/is,
      /(?:Corresponding author|Author for correspondence)[:：]\s*(.+?)(?=\n|$)/i,
    ];

    for (const pattern of authorPatterns) {
      const match = firstLines.match(pattern);
      if (match && match[1].trim().length > 0) {
        return this._cleanAuthors(match[1]);
      }
    }

    const emailPattern = /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
    const emails = firstLines.match(emailPattern) || [];

    const superscriptPattern = /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)(?:\s*[*\u002A\u2217\u2731]?\s*[\d\u2070-\u2099¹²³⁴⁵⁶⁷⁸⁹⁰]+)/g;
    let matches;
    const potentialAuthors = [];
    while ((matches = superscriptPattern.exec(firstLines)) !== null) {
      potentialAuthors.push(matches[1]);
    }

    if (potentialAuthors.length > 0) {
      return potentialAuthors.join(', ');
    }

    const commaSeparatedAuthors = firstLines.match(/([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?(?:,\s*[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)+)/);
    if (commaSeparatedAuthors) {
      return this._cleanAuthors(commaSeparatedAuthors[1]);
    }

    return '';
  }

  _extractYear(firstLines, fullText) {
    const yearPatterns = [
      /(?:Accepted|Published|Received|Submitted).*?[,.]\s*(19\d{2}|20\d{2})/i,
      /\b(19\d{2}|20\d{2})\b(?=.*?(?:January|February|March|April|May|June|July|August|September|October|November|December|Vol|Volume|Issue))/i,
      /\b(19\d{2}|20\d{2})\b(?![\d-])/g,
    ];

    for (const pattern of yearPatterns) {
      const match = firstLines.match(pattern);
      if (match) {
        const year = parseInt(match[1] || match[0]);
        if (year >= 1950 && year <= 2030) {
          return year;
        }
      }
    }

    const yearMatches = fullText.match(/\b(19\d{2}|20\d{2})\b/g);
    if (yearMatches) {
      const years = yearMatches.map(y => parseInt(y)).filter(y => y >= 1950 && y <= 2030);
      if (years.length > 0) {
        return Math.max(...years);
      }
    }

    return null;
  }

  _extractJournal(firstLines, fullText) {
    const journalPatterns = [
      /(?:Journal of|International Journal of|IEEE Transactions on|ACM Transactions on)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/i,
      /In:\s*(.+?)(?=\s*,\s*\d{4}|\s*Vol|\s*\n|$)/i,
      /(?:Published in|Appears in)[:：]\s*(.+?)(?=\s*,\s*\d{4}|$)/i,
    ];

    for (const pattern of journalPatterns) {
      const match = firstLines.match(pattern);
      if (match && match[1] && match[1].trim().length > 5) {
        return this._cleanJournal(match[1]);
      }
    }

    const journalWords = /\b(?:Journal|Transactions|Proceedings|Conference|Symposium|Workshop|Review|Bulletin|Magazine|Letters)\b/i;
    const lines = firstLines.split('\n');
    for (const line of lines) {
      if (journalWords.test(line) && !this._looksLikeAuthor(line)) {
        return this._cleanJournal(line);
      }
    }

    return '';
  }

  _extractPages(firstLines) {
    const pagesPattern = /pp?\.?\s*(\d+(?:[-–—]\d+)?)/i;
    const match = firstLines.match(pagesPattern);
    if (match) {
      return match[1];
    }

    const rangePattern = /(\d+\s*[-–—]\s*\d+)/g;
    const ranges = firstLines.match(rangePattern);
    if (ranges && ranges.length > 0) {
      return ranges[ranges.length - 1].replace(/\s/g, '');
    }

    return '';
  }

  _extractVolume(firstLines) {
    const volumePattern = /(?:Vol|Volume)[\s.:]*(\d+)/i;
    const match = firstLines.match(volumePattern);
    return match ? match[1] : '';
  }

  _extractIssue(firstLines) {
    const issuePatterns = [
      /(?:Issue|No|Number)[\s.:]*(\d+)/i,
      /Vol\.\s*\d+\s*\(\s*(\d+)\s*\)/i,
    ];

    for (const pattern of issuePatterns) {
      const match = firstLines.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return '';
  }

  _extractDOI(firstLines, fullText) {
    const doiPattern = /10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i;
    const match = firstLines.match(doiPattern) || fullText.match(doiPattern);
    return match ? match[0] : '';
  }

  _detectDocumentType(firstLines, fullText) {
    const thesisKeywords = /thesis|dissertation|master|ph\.?d|doctoral/i;
    const conferenceKeywords = /conference|proceedings|symposium|workshop/i;
    const bookKeywords = /book|monograph|textbook/i;

    if (thesisKeywords.test(firstLines)) {
      return 'thesis';
    }
    if (conferenceKeywords.test(firstLines)) {
      return 'conference';
    }
    if (bookKeywords.test(firstLines)) {
      return 'book';
    }

    return 'journal';
  }

  _cleanTitle(text) {
    return text.trim()
      .replace(/\s+/g, ' ')
      .replace(/[.,:;]$/, '')
      .trim();
  }

  _cleanAuthors(text) {
    return text.trim()
      .replace(/\s+/g, ' ')
      .replace(/[0-9\u2070-\u2099¹²³⁴⁵⁶⁷⁸⁹⁰\*,\s]+$/, '')
      .replace(/\s*,\s*/g, ', ')
      .trim();
  }

  _cleanJournal(text) {
    return text.trim()
      .replace(/\s+/g, ' ')
      .replace(/[.,:;]$/, '')
      .trim();
  }

  _looksLikeAuthor(line) {
    const emailPattern = /@/;
    const affiliationPattern = /University|Institute|College|Department|School|Lab|Corporation|Company|Inc\.|Ltd\./i;
    const superscriptPattern = /[\d\u2070-\u2099¹²³⁴⁵⁶⁷⁸⁹⁰]/;
    
    return emailPattern.test(line) || affiliationPattern.test(line);
  }

  _looksLikeJournal(line) {
    const journalWords = /\b(?:Journal|Transactions|Proceedings|Conference|Symposium|Workshop|Review|Bulletin|Magazine|Letters|Vol|Issue)\b/i;
    return journalWords.test(line);
  }

  _looksLikeDate(line) {
    const datePattern = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i;
    const yearPattern = /\b(19\d{2}|20\d{2})\b/;
    return datePattern.test(line) || yearPattern.test(line);
  }

  _getDefaultMetadata() {
    return {
      title: '',
      authors: '',
      year: null,
      journal: '',
      volume: '',
      issue: '',
      pages: '',
      doi: '',
      publisher: '',
      book_title: '',
      city: '',
      document_type: 'journal',
      notes: '',
    };
  }
}

module.exports = new PDFMetadataParser();
