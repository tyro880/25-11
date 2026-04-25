class CitationFormatter {
  formatGB7714(reference) {
    const { title, authors, year, journal, volume, issue, pages, doi, publisher, book_title, city, document_type } = reference;

    let authorsStr = authors || '佚名';
    if (authorsStr) {
      const authorList = authorsStr.split(/[,，]/).map(a => a.trim()).filter(Boolean);
      if (authorList.length > 3) {
        authorsStr = authorList.slice(0, 3).join(', ') + ', 等';
      } else {
        authorsStr = authorList.join(', ');
      }
    }

    let typeMark = '';
    switch (document_type) {
      case 'journal': typeMark = '[J]'; break;
      case 'book': typeMark = '[M]'; break;
      case 'conference': typeMark = '[C]'; break;
      case 'thesis': typeMark = '[D]'; break;
      case 'report': typeMark = '[R]'; break;
      default: typeMark = '[J]';
    }

    if (document_type === 'journal') {
      let result = `${authorsStr}. ${title}${typeMark}. ${journal}`;
      if (year) result += `, ${year}`;
      if (volume) result += `, ${volume}`;
      if (issue) result += `(${issue})`;
      if (pages) result += `: ${pages}`;
      result += '.';
      if (doi) result += ` doi: ${doi}`;
      return result;
    } else if (document_type === 'book') {
      let result = `${authorsStr}. ${title}${typeMark}.`;
      if (city) result += ` ${city}:`;
      if (publisher) result += ` ${publisher}`;
      if (year) result += `, ${year}`;
      result += '.';
      return result;
    } else if (document_type === 'conference') {
      let result = `${authorsStr}. ${title}${typeMark}`;
      if (book_title) result += `// ${book_title}`;
      if (city) result += `, ${city}`;
      if (year) result += `: ${year}`;
      if (pages) result += `: ${pages}`;
      result += '.';
      return result;
    }

    return `${authorsStr}. ${title}${typeMark}. ${year}.`;
  }

  formatAPA(reference) {
    const { title, authors, year, journal, volume, issue, pages, doi, document_type } = reference;

    let authorsStr = authors || '';
    if (authorsStr) {
      const authorList = authorsStr.split(/[,，]/).map(a => a.trim()).filter(Boolean);
      if (authorList.length === 1) {
        authorsStr = authorList[0];
      } else if (authorList.length === 2) {
        authorsStr = authorList.join(' & ');
      } else if (authorList.length <= 20) {
        authorsStr = authorList.slice(0, -1).join(', ') + ', & ' + authorList[authorList.length - 1];
      } else {
        authorsStr = authorList.slice(0, 19).join(', ') + ', ...' + authorList[authorList.length - 1];
      }
    }

    const yearStr = year ? `(${year}).` : '(n.d.).';

    if (document_type === 'journal') {
      let result = `${authorsStr} ${yearStr} ${title}.`;
      if (journal) {
        result += ` <i>${journal}</i>`;
        if (volume) {
          result += `, <i>${volume}</i>`;
          if (issue) result += `(${issue})`;
        }
      }
      if (pages) result += `, ${pages}`;
      result += '.';
      if (doi) result += ` https://doi.org/${doi}`;
      return result;
    } else if (document_type === 'book') {
      let result = `${authorsStr} ${yearStr} <i>${title}</i>.`;
      return result;
    }

    return `${authorsStr} ${yearStr} ${title}.`;
  }

  formatMLA(reference) {
    const { title, authors, year, journal, volume, issue, pages, doi, document_type } = reference;

    let authorsStr = authors || '';
    if (authorsStr) {
      const authorList = authorsStr.split(/[,，]/).map(a => a.trim()).filter(Boolean);
      if (authorList.length === 1) {
        const parts = authorList[0].split(/\s+/);
        authorsStr = parts.length > 1 ? `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}` : authorList[0];
      } else {
        const firstAuthor = authorList[0];
        const firstParts = firstAuthor.split(/\s+/);
        const firstFormatted = firstParts.length > 1 ? `${firstParts[firstParts.length - 1]}, ${firstParts.slice(0, -1).join(' ')}` : firstAuthor;
        const restAuthors = authorList.slice(1);
        authorsStr = `${firstFormatted}, et al.`;
      }
    }

    if (document_type === 'journal') {
      let result = `${authorsStr}. "${title}".`;
      if (journal) result += ` <i>${journal}</i>`;
      if (volume) result += `, vol. ${volume}`;
      if (issue) result += `, no. ${issue}`;
      if (year) result += `, ${year}`;
      if (pages) result += `, pp. ${pages}`;
      result += '.';
      return result;
    } else if (document_type === 'book') {
      let result = `${authorsStr}. <i>${title}</i>.`;
      if (year) result += ` ${year}`;
      result += '.';
      return result;
    }

    return `${authorsStr}. "${title}". ${year}.`;
  }

  format(reference, style = 'gb7714') {
    switch (style.toLowerCase()) {
      case 'apa':
        return this.formatAPA(reference);
      case 'mla':
        return this.formatMLA(reference);
      case 'gb7714':
      default:
        return this.formatGB7714(reference);
    }
  }

  formatBatch(references, style = 'gb7714') {
    return references.map((ref, index) => {
      const citation = this.format(ref, style);
      if (style.toLowerCase() === 'gb7714') {
        return `[${index + 1}] ${citation}`;
      }
      return `${index + 1}. ${citation}`;
    });
  }
}

module.exports = new CitationFormatter();
