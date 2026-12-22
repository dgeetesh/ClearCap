import { formatChatAnswer } from './format-chat-answer.js';

describe('formatChatAnswer', () => {
  it('splits a one-line lender comparison into a markdown list', () => {
    expect(
      formatChatAnswer(
        'Lender A: $597,000 (servicing limit). Lender B: $578,000 (servicing limit). Lender C: $626,000 (servicing limit)',
      ),
    ).toBe(
      [
        '- **Lender A:** $597,000 (servicing limit)',
        '- **Lender B:** $578,000 (servicing limit)',
        '- **Lender C:** $626,000 (servicing limit)',
      ].join('\n'),
    );
  });

  it('keeps the intro and turns starred lender lines into a list', () => {
    expect(
      formatChatAnswer(
        [
          'Here are the maximum borrowing amounts:',
          '* Lender C: $607,000 (servicing limit, using $2,400 living expenses)',
          '* Lender A: $579,000 (servicing limit, using $2,500 living expenses)',
          '* Lender B: $554,000 (servicing limit, using $2,700 living expenses)',
        ].join('\n'),
      ),
    ).toBe(
      [
        'Here are the maximum borrowing amounts:',
        '',
        '- **Lender C:** $607,000 (servicing limit, using $2,400 living expenses)',
        '- **Lender A:** $579,000 (servicing limit, using $2,500 living expenses)',
        '- **Lender B:** $554,000 (servicing limit, using $2,700 living expenses)',
      ].join('\n'),
    );
  });

  it('rejoins a dollar amount split across lines', () => {
    expect(formatChatAnswer('Lender C moves up to $\n626,000.')).toBe(
      'Lender C moves up to $626,000.',
    );
  });

  it('leaves a decline answer unchanged', () => {
    const answer =
      'I can only compare lender results and run what-if calculations for this scenario.';
    expect(formatChatAnswer(answer)).toBe(answer);
  });
});
