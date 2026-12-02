-- CreateTable
CREATE TABLE "Malzeme" (
    "id" SERIAL NOT NULL,
    "ad" TEXT NOT NULL,
    "miktar" INTEGER NOT NULL,
    "birim" TEXT NOT NULL,
    "kat" INTEGER NOT NULL,
    "durum" TEXT NOT NULL DEFAULT 'Bekliyor',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Malzeme_pkey" PRIMARY KEY ("id")
);
