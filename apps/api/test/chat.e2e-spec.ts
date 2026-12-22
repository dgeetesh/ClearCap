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

describe('Chat API (e2e)', () => {
  let app: INestApplication<App>;
  const originalOpenAi = process.env.OPENAI_API_KEY;
  const originalAnthropic = process.env.ANTHROPIC_API_KEY;
  const originalGemini = process.env.GEMINI_API_KEY;
  const originalGoogle = process.env.GOOGLE_API_KEY;
  const originalProvider = process.env.AI_PROVIDER;

  beforeEach(async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.AI_PROVIDER;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    // Prisma reloads apps/api/.env on connect, which can restore local AI keys.
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    delete process.env.AI_PROVIDER;
  });

  afterEach(async () => {
    restoreEnv('OPENAI_API_KEY', originalOpenAi);
    restoreEnv('ANTHROPIC_API_KEY', originalAnthropic);
    restoreEnv('GEMINI_API_KEY', originalGemini);
    restoreEnv('GOOGLE_API_KEY', originalGoogle);
    restoreEnv('AI_PROVIDER', originalProvider);
    await app.close();
  });

  it('keeps the calculator available when the AI key is missing', async () => {
    const chat = await request(app.getHttpServer())
      .post('/chat')
      .send({
        message: 'Why can this client borrow more from Lender C?',
        scenario: validCase1,
      })
      .expect(503);

    expect(String(chat.body.message)).toContain('calculator still works');

    await request(app.getHttpServer())
      .post('/calculations')
      .send(validCase1)
      .expect(200);
  });
});

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
    return;
  }

  process.env[name] = value;
}
