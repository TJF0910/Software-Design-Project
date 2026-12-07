export class CommandTokenizer {
  public tokenize(line: string): string[] {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      return [];
    }

    const tokens: string[] = [];
    let current = '';
    let inQuotes = false;
    let hasToken = false;

    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i];
      if (inQuotes) {
        if (ch === '\\' && i + 1 < trimmed.length && trimmed[i + 1] === '"') {
          current += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
        hasToken = true;
      } else if (/\s/.test(ch)) {
        if (hasToken) {
          tokens.push(current);
          current = '';
          hasToken = false;
        }
      } else {
        current += ch;
        hasToken = true;
      }
    }

    if (inQuotes) {
      throw new Error('unterminated quoted string');
    }

    if (hasToken) {
      tokens.push(current);
    }

    return tokens;
  }
}
