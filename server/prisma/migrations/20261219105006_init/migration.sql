-- CreateEnum
CREATE TYPE "AnalysisStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "AnalysisConfidence" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateTable
CREATE TABLE "Repository" (
    "id" TEXT NOT NULL,
    "githubId" BIGINT NOT NULL,
    "name" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "description" TEXT,
    "htmlUrl" TEXT NOT NULL,
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "isFork" BOOLEAN NOT NULL DEFAULT false,
    "language" TEXT,
    "stars" INTEGER NOT NULL DEFAULT 0,
    "forks" INTEGER NOT NULL DEFAULT 0,
    "openIssues" INTEGER NOT NULL DEFAULT 0,
    "defaultBranch" TEXT NOT NULL,
    "ownerLogin" TEXT NOT NULL,
    "ownerAvatarUrl" TEXT,
    "githubCreatedAt" TIMESTAMP(3),
    "githubUpdatedAt" TIMESTAMP(3),
    "pushedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Repository_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Analysis" (
    "id" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "status" "AnalysisStatus" NOT NULL DEFAULT 'PENDING',
    "confidence" "AnalysisConfidence",
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "analyzedCommits" INTEGER NOT NULL DEFAULT 0,
    "analyzedFileCommits" INTEGER NOT NULL DEFAULT 0,
    "totalCommits" INTEGER NOT NULL DEFAULT 0,
    "activeDays" INTEGER NOT NULL DEFAULT 0,
    "averageCommitsPerDay" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "observedWeeks" INTEGER NOT NULL DEFAULT 0,
    "maintenanceScore" DOUBLE PRECISION,
    "activityScore" DOUBLE PRECISION,
    "activityWeight" DOUBLE PRECISION,
    "activityWeightedScore" DOUBLE PRECISION,
    "activityDescription" TEXT,
    "contributorScore" DOUBLE PRECISION,
    "contributorWeight" DOUBLE PRECISION,
    "contributorWeightedScore" DOUBLE PRECISION,
    "contributorDescription" TEXT,
    "fileChurnScore" DOUBLE PRECISION,
    "fileChurnWeight" DOUBLE PRECISION,
    "fileChurnWeightedScore" DOUBLE PRECISION,
    "fileChurnDescription" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Analysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyActivity" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "commits" INTEGER NOT NULL,

    CONSTRAINT "DailyActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyActivity" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "week" DATE NOT NULL,
    "commits" INTEGER NOT NULL,

    CONSTRAINT "WeeklyActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contributor" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "commits" INTEGER NOT NULL,

    CONSTRAINT "Contributor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FileChurn" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "changes" INTEGER NOT NULL,
    "additions" INTEGER NOT NULL,
    "deletions" INTEGER NOT NULL,
    "commits" INTEGER NOT NULL,

    CONSTRAINT "FileChurn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnalysisLimitation" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "AnalysisLimitation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Repository_githubId_key" ON "Repository"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "Repository_fullName_key" ON "Repository"("fullName");

-- CreateIndex
CREATE INDEX "Repository_ownerLogin_idx" ON "Repository"("ownerLogin");

-- CreateIndex
CREATE INDEX "Repository_updatedAt_idx" ON "Repository"("updatedAt");

-- CreateIndex
CREATE INDEX "Analysis_repositoryId_createdAt_idx" ON "Analysis"("repositoryId", "createdAt");

-- CreateIndex
CREATE INDEX "Analysis_status_idx" ON "Analysis"("status");

-- CreateIndex
CREATE INDEX "DailyActivity_date_idx" ON "DailyActivity"("date");

-- CreateIndex
CREATE UNIQUE INDEX "DailyActivity_analysisId_date_key" ON "DailyActivity"("analysisId", "date");

-- CreateIndex
CREATE INDEX "WeeklyActivity_week_idx" ON "WeeklyActivity"("week");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyActivity_analysisId_week_key" ON "WeeklyActivity"("analysisId", "week");

-- CreateIndex
CREATE INDEX "Contributor_author_idx" ON "Contributor"("author");

-- CreateIndex
CREATE UNIQUE INDEX "Contributor_analysisId_author_key" ON "Contributor"("analysisId", "author");

-- CreateIndex
CREATE INDEX "FileChurn_filename_idx" ON "FileChurn"("filename");

-- CreateIndex
CREATE UNIQUE INDEX "FileChurn_analysisId_filename_key" ON "FileChurn"("analysisId", "filename");

-- CreateIndex
CREATE UNIQUE INDEX "AnalysisLimitation_analysisId_position_key" ON "AnalysisLimitation"("analysisId", "position");

-- AddForeignKey
ALTER TABLE "Analysis" ADD CONSTRAINT "Analysis_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "Repository"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyActivity" ADD CONSTRAINT "DailyActivity_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "Analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyActivity" ADD CONSTRAINT "WeeklyActivity_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "Analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contributor" ADD CONSTRAINT "Contributor_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "Analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FileChurn" ADD CONSTRAINT "FileChurn_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "Analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnalysisLimitation" ADD CONSTRAINT "AnalysisLimitation_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "Analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;
