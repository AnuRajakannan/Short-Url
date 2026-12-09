// Assign URLs created before accounts existed (userId = NULL) to a user.
//   npm run claim-legacy -- you@example.com
import config from "../src/config/env.js";
import prisma from "../src/config/prisma.js";

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error("Usage: npm run claim-legacy -- <email of an existing user>");
  process.exit(1);
}

try {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No user with email ${email}. Register first, then run this again.`);
    process.exit(1);
  }

  const { count } = await prisma.url.updateMany({
    where: { userId: null },
    data: { userId: user.id },
  });

  console.log(`Assigned ${count} URL(s) to ${email} (${config.nodeEnv}).`);
} finally {
  await prisma.$disconnect();
}
