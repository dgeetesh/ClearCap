import 'dotenv/config';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

const validCase1 = {
  applicantType: 'single',
  dependants: 0,
  netMonthlyIncome: 7500,
  grossAnnualIncome: 130000,
  rentalIncomeMonthly: 0,
  declaredLivingExpenses: 2200,
  existingLoanRepayments: 0,
  existingLoanBalances: 0,
  creditCardLimits: 10000,
  loanTermYears: 30,
};

const validCase2 = {
  applicantType: 'couple',
  dependants: 2,
  netMonthlyIncome: 12800,
  grossAnnualIncome: 160000,
  rentalIncomeMonthly: 2400,
  declaredLivingExpenses: 4500,
  existingLoanRepayments: 650,
  existingLoanBalances: 25000,
  creditCardLimits: 15000,
  loanTermYears: 30,
};

const validCase3 = {
  applicantType: 'single',
  dependants: 1,
  netMonthlyIncome: 4000,
  grossAnnualIncome: 65000,
  rentalIncomeMonthly: 0,
  declaredLivingExpenses: 3000,
  existingLoanRepayments: 600,
  existingLoanBalances: 20000,
  creditCardLimits: 5000,
  loanTermYears: 30,
};

const referenceResults = [
  {
    name: 'Case 1',
    input: validCase1,
    lenders: [
      { maximumBorrowing: 579000, limitApplied: 'servicing', monthlyRepayment: 3504.97 },
      { maximumBorrowing: 554000, limitApplied: 'servicing', monthlyRepayment: 3282.43 },
      { maximumBorrowing: 607000, limitApplied: 'servicing', monthlyRepayment: 3753.21 },
    ],
  },
  {
    name: 'Case 2',
    input: validCase2,
    lenders: [
      { maximumBorrowing: 935000, limitApplied: 'dti', monthlyRepayment: 5660.01 },
      { maximumBorrowing: 926000, limitApplied: 'servicing', monthlyRepayment: 5486.52 },
      { maximumBorrowing: 935000, limitApplied: 'dti', monthlyRepayment: 5781.3 },
    ],
  },
  {
    name: 'Case 3',
    input: validCase3,
    lenders: [
      { maximumBorrowing: 0, limitApplied: 'servicing', monthlyRepayment: 0 },
      { maximumBorrowing: 0, limitApplied: 'servicing', monthlyRepayment: 0 },
      { maximumBorrowing: 6000, limitApplied: 'servicing', monthlyRepayment: 37.1 },
    ],
  },
] as const;

describe('Calculations API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /health returns ok', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({
      status: 'ok',
    });
  });

  it.each(referenceResults)(
    'POST /calculations matches the brief for $name',
    async ({ input, lenders }) => {
      const response = await request(app.getHttpServer())
        .post('/calculations')
        .send(input)
        .expect(200);

      expect(response.body.lenders).toHaveLength(3);
      lenders.forEach((expected, index) => {
        expect(response.body.lenders[index].maximumBorrowing).toBe(
          expected.maximumBorrowing,
        );
        expect(response.body.lenders[index].limitApplied).toBe(expected.limitApplied);
        expect(response.body.lenders[index].monthlyRepayment).toBe(
          expected.monthlyRepayment,
        );
      });
    },
  );

  it('rejects a negative income with a clear message', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, netMonthlyIncome: -100 })
      .expect(400);

    const messages = Array.isArray(response.body.message)
      ? response.body.message.join(' ')
      : String(response.body.message);

    expect(messages.toLowerCase()).toContain('cannot be negative');
  });

  it('rejects a non-integer dependant count', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, dependants: 1.5 })
      .expect(400);

    const messages = Array.isArray(response.body.message)
      ? response.body.message.join(' ')
      : String(response.body.message);

    expect(messages.toLowerCase()).toContain('whole number');
  });

  it('rejects an unknown applicant type', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, applicantType: 'family' })
      .expect(400);

    const messages = Array.isArray(response.body.message)
      ? response.body.message.join(' ')
      : String(response.body.message);

    expect(messages.toLowerCase()).toContain('single or couple');
  });

  it('rejects a loan term outside 1 to 40 years', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, loanTermYears: 0 })
      .expect(400);

    const messages = Array.isArray(response.body.message)
      ? response.body.message.join(' ')
      : String(response.body.message);

    expect(messages.toLowerCase()).toContain('at least 1 year');
  });

  it('rejects a loan term above 40 years', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, loanTermYears: 41 })
      .expect(400);

    expect(readMessages(response.body.message).toLowerCase()).toContain(
      'cannot exceed 40 years',
    );
  });

  it('rejects a missing required income field', async () => {
    const { netMonthlyIncome, ...withoutIncome } = validCase1;
    expect(netMonthlyIncome).toBe(7500);
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send(withoutIncome)
      .expect(400);

    expect(readMessages(response.body.message).toLowerCase()).toContain(
      'net monthly income is required',
    );
  });

  it('rejects a negative credit card limit', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, creditCardLimits: -1 })
      .expect(400);

    expect(readMessages(response.body.message).toLowerCase()).toContain(
      'cannot be negative',
    );
  });

  it('rejects an amount above the maximum', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, grossAnnualIncome: 50_000_001 })
      .expect(400);

    expect(readMessages(response.body.message).toLowerCase()).toContain(
      'cannot exceed',
    );
  });

  it('rejects net monthly income higher than gross annual income', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, netMonthlyIncome: 20000, grossAnnualIncome: 130000 })
      .expect(400);

    expect(readMessages(response.body.message).toLowerCase()).toContain(
      'cannot be higher than gross annual income',
    );
  });

  it('rejects more than 20 dependants', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send({ ...validCase1, dependants: 21 })
      .expect(400);

    expect(readMessages(response.body.message).toLowerCase()).toContain(
      'cannot exceed 20',
    );
  });
});

function readMessages(message: unknown): string {
  return Array.isArray(message) ? message.join(' ') : String(message);
}
