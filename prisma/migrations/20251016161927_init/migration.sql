-- CreateTable
CREATE TABLE "serial_codes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "skuName" TEXT NOT NULL,
    "tier" INTEGER NOT NULL,
    "point" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "serial_codes_code_key" ON "serial_codes"("code");
