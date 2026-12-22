const LENDER_AMOUNT =
  /(?:\*\*)?Lender\s+[ABC](?:\*\*)?\s*:?\s*\$[\d,]+(?:\s*\([^)]*\))?/gi;

export function formatChatAnswer(answer: string): string {
  const text = answer.replace(/\r\n/g, '\n').replace(/\$\n+(\d)/g, '$$$1').trim();
  if (!text) {
    return text;
  }

  const lines = text.split('\n');
  const formatted: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (formatted.at(-1) !== '') {
        formatted.push('');
      }
      continue;
    }

    const amounts = [...line.matchAll(LENDER_AMOUNT)];
    if (amounts.length >= 2) {
      appendSplitLenderLine(formatted, line, amounts);
      continue;
    }

    const listItem = line.match(/^(?:[-*+]|\d+\.)\s+(.*)$/);
    const lenderLine = listItem?.[1] ?? line;
    if (amounts.length === 1 && /^(?:\*\*)?Lender\s+[ABC]/i.test(lenderLine)) {
      appendListItem(formatted, lenderLine);
      continue;
    }

    formatted.push(line);
  }

  return formatted.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function appendSplitLenderLine(
  formatted: string[],
  line: string,
  amounts: RegExpMatchArray[],
) {
  const first = amounts[0];
  const intro = line
    .slice(0, first.index ?? 0)
    .replace(/[:.\s]+$/, '')
    .trim();

  if (intro) {
    formatted.push(/[:.!?]$/.test(intro) ? intro : `${intro}:`);
  }

  for (const amount of amounts) {
    appendListItem(formatted, amount[0]);
  }

  const last = amounts.at(-1);
  const tailStart = (last?.index ?? 0) + (last?.[0].length ?? 0);
  const tail = line.slice(tailStart).replace(/^[.\s]+/, '').trim();
  if (tail) {
    if (formatted.at(-1) !== '') {
      formatted.push('');
    }
    formatted.push(tail);
  }
}

function appendListItem(formatted: string[], item: string) {
  const previous = formatted.at(-1);
  if (previous && previous !== '' && !previous.startsWith('- ')) {
    formatted.push('');
  }

  formatted.push(`- ${normalizeLenderItem(item)}`);
}

function normalizeLenderItem(item: string): string {
  return item
    .replace(/\*\*/g, '')
    .trim()
    .replace(/[.;]+$/, '')
    .replace(/^(Lender\s+[ABC])\s*:?\s*/i, '**$1:** ');
}
