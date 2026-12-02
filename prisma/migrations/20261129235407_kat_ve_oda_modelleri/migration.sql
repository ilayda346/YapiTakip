-- CreateTable
CREATE TABLE "Kat" (
    "id" SERIAL NOT NULL,
    "katNo" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Kat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Oda" (
    "id" SERIAL NOT NULL,
    "ad" TEXT NOT NULL,
    "tur" TEXT NOT NULL DEFAULT 'Boş Oda',
    "katId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Oda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Kat_katNo_key" ON "Kat"("katNo");

-- AddForeignKey
ALTER TABLE "Oda" ADD CONSTRAINT "Oda_katId_fkey" FOREIGN KEY ("katId") REFERENCES "Kat"("id") ON DELETE CASCADE ON UPDATE CASCADE;
