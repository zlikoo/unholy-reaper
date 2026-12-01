-- AlterEnum (eigene Migration: neue Enum-Werte darf Postgres erst nach dem Commit verwenden)
ALTER TYPE "TransactionCategory" ADD VALUE 'CASINO';
