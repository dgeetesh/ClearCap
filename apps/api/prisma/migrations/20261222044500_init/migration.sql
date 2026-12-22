-- CreateTable
CREATE TABLE "Lender" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "interestRatePercent" DOUBLE PRECISION NOT NULL,
    "assessmentBufferPercent" DOUBLE PRECISION NOT NULL,
    "rentalIncomeShare" DOUBLE PRECISION NOT NULL,
    "creditCardCommitmentRate" DOUBLE PRECISION NOT NULL,
    "minLivingExpensesSingle" DOUBLE PRECISION NOT NULL,
    "minLivingExpensesCouple" DOUBLE PRECISION NOT NULL,
    "extraMinPerDependant" DOUBLE PRECISION NOT NULL,
    "maxDebtToIncome" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "Lender_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Scenario" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "inputs" JSONB NOT NULL,
    "results" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Scenario_pkey" PRIMARY KEY ("id")
);
