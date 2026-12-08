import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const promoCodes = [
    { code: "SAVE10", type: "percentage", value: 10, minCartTotal: 8000, expiresAt: new Date("2027-12-31T00:00:00Z"), usageLimit: 100 },
    { code: "MINUS500", type: "fixed", value: 500, minCartTotal: 0, expiresAt: new Date("2027-12-31T00:00:00Z"), usageLimit: 100 },
    { code: "EXPIRED", type: "percentage", value: 20, minCartTotal: 0, expiresAt: new Date("2020-01-01T00:00:00Z"), usageLimit: 100 },
    { code: "LIMITED", type: "fixed", value: 1000, minCartTotal: 0, expiresAt: new Date("2027-12-31T00:00:00Z"), usageLimit: 1 },
] as const;

async function main() {
    for (const { code, ...data } of promoCodes) {
        await prisma.promoCode.upsert({
            where: { code },
            create: { code, ...data },
            update: data,
        });
        console.log(`Seeded promo code ${code}`);
    }
}

main()
    .catch((err) => {
        console.error(err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
