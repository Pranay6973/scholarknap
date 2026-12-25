import { formatCurrency, sanitizeMultiLine, sanitizeSingleLine } from '@/lib/format';
import type { AppealInput } from '@/types/gradbuddy';

const CIRCUMSTANCE_PARAGRAPHS: Record<AppealInput['circumstance'], (i: AppealInput) => string> = {
  'family-income-change': (i) =>
    `Since completing our initial FAFSA/aid forms, our household has experienced a meaningful change in financial circumstances that reduces our ability to contribute at the estimated level. This leaves an annual funding gap of approximately ${formatCurrency(i.netPriceGap)} even after family contributions, student work, and federal loan limits.`,
  'medical-or-caregiving': () =>
    `Our household has faced significant out-of-pocket medical or caregiving expenses that are not captured by standard prior-prior-year tax filings. We respectfully request a professional judgment review to reflect our current disposable income.`,
  'competing-offer': (i) =>
    `We have also received a strong financial aid offer from ${sanitizeSingleLine(i.competingOfferSchool || 'a peer institution')}, bringing their estimated annual net price to ${formatCurrency(i.competingOfferNetPrice)} — creating an annual difference of approximately ${formatCurrency(Math.max(0, i.netPriceGap))}. Because ${sanitizeSingleLine(i.collegeName)} remains my top choice, I am hoping we can narrow this gap.`,
  'first-gen-work-gap': (i) =>
    `As a student balancing part-time employment and community commitments, minimizing high-interest private borrowing is essential to staying enrolled and graduating on time. Without additional institutional grant support toward our ${formatCurrency(i.netPriceGap)} annual gap, private borrowing would create disproportionate repayment strain.`,
};

export function generateAppealLetter(input: AppealInput): string {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const student = sanitizeSingleLine(input.studentName || '[Your Full Name]', 80);
  const office = sanitizeSingleLine(input.recipientOffice || 'Office of Student Financial Aid', 100);
  const college = sanitizeSingleLine(input.collegeName || '[Target College]', 120);
  const notes = sanitizeMultiLine(input.additionalNotes || '', 800);
  const gap = Math.max(0, Math.round(input.netPriceGap));
  const stack = Math.max(0, Math.round(input.externalScholarshipsTotal));

  const lines = [
    today,
    '',
    office,
    college,
    '',
    `Subject: Request for Financial Aid Re-Evaluation — ${student}`,
    '',
    'Dear Financial Aid Committee,',
    '',
    `Thank you sincerely for offering me admission to ${college} and for the financial aid package already extended. Attending ${college} is my top priority, and I am grateful for the support your office provides to students and families.`,
    '',
    `After carefully reviewing the full cost of attendance and modeling a four-year repayment plan, I am writing to respectfully request a re-evaluation of my need-based institutional grant eligibility.`,
    '',
    CIRCUMSTANCE_PARAGRAPHS[input.circumstance](input),
    '',
    `To show my commitment to funding my education responsibly, I am also actively applying for ${formatCurrency(stack)} in targeted external, community, and institutional scholarships alongside federal work-study and student employment.`,
  ];

  if (notes) {
    lines.push('', `Additional context:\n${notes}`);
  }

  lines.push(
    '',
    `An adjustment of ${formatCurrency(gap)} per year (or any additional grant aid available) would allow me to avoid excessive high-interest private loans and commit confidently to ${college}. I would be happy to provide supporting documentation such as tax transcripts, pay stubs, medical receipts, or competing award letters.`,
    '',
    'Thank you very much for your time, care, and consideration.',
    '',
    'Sincerely,',
    student,
    '[Student Email / Phone]',
    '[Student ID / Application ID]',
    '',
    '---',
    'Note: Verify all figures and attach official supporting documentation before sending.'
  );

  return lines.join('\n');
}
