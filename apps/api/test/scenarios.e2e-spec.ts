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

describe('Scenarios API (e2e)', () => {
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

  it('saves, lists, reopens, and recalculates a scenario', async () => {
    const created = await request(app.getHttpServer())
      .post('/scenarios')
      .send({ name: 'Case 1 household', inputs: validCase1 })
      .expect(201);

    expect(created.body.name).toBe('Case 1 household');
    expect(created.body.results.lenders[2].maximumBorrowing).toBe(607000);

    const list = await request(app.getHttpServer()).get('/scenarios').expect(200);
    expect(list.body.some((item: { id: string }) => item.id === created.body.id)).toBe(
      true,
    );

    const reopened = await request(app.getHttpServer())
      .get(`/scenarios/${created.body.id}`)
      .expect(200);
    expect(reopened.body.inputs.netMonthlyIncome).toBe(7500);

    const updated = await request(app.getHttpServer())
      .patch(`/scenarios/${created.body.id}`)
      .send({
        name: 'Case 1 edited',
        inputs: { ...validCase1, creditCardLimits: 5000 },
      })
      .expect(200);

    expect(updated.body.name).toBe('Case 1 edited');
    expect(updated.body.results.lenders[0].maximumBorrowing).toBeGreaterThan(579000);

    await request(app.getHttpServer())
      .delete(`/scenarios/${created.body.id}`)
      .expect(200)
      .expect({ id: created.body.id });

    await request(app.getHttpServer())
      .get(`/scenarios/${created.body.id}`)
      .expect(404);
  });

  it('rejects a scenario with no name', async () => {
    const response = await request(app.getHttpServer())
      .post('/scenarios')
      .send({ name: '   ', inputs: validCase1 })
      .expect(400);

    const messages = Array.isArray(response.body.message)
      ? response.body.message.join(' ')
      : String(response.body.message);

    expect(messages.toLowerCase()).toContain('scenario name is required');
  });
});
