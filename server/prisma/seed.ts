import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const patients = [
    {
      name: "Jane Smith",
      dateOfBirth: new Date("1985-03-15"),
      patientId: "MRN-001",
    },
    {
      name: "John Doe",
      dateOfBirth: new Date("1972-07-22"),
      patientId: "MRN-002",
    },
    {
      name: "Maria Garcia",
      dateOfBirth: new Date("1990-11-08"),
      patientId: "MRN-003",
    },
  ];

  for (const p of patients) {
    await prisma.patient.upsert({
      where: { patientId: p.patientId },
      update: {},
      create: p,
    });
  }

  console.log("Seeded 3 patients.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
