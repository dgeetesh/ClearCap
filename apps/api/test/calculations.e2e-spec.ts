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

  it('POST /calculations returns the three lender results', async () => {
    const response = await request(app.getHttpServer())
      .post('/calculations')
      .send(validCase1)
      .expect(200);

    expect(response.body.lenders).toHaveLength(3);
    expect(response.body.lenders[0].maximumBorrowing).toBe(579000);
    expect(response.body.lenders[2].maximumBorrowing).toBe(607000);
    expect(response.body.bestLenderIds).toEqual(['lender-c']);
  });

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
});
