/** Example hearses and services so the site has something to show. Every price here is made up: set your own in Admin. */
import { readFileSync } from "node:fs";
import { db } from "../src/lib/db";
import { newKey, putFile } from "../src/lib/storage";

// Only the van is shown. The rest are examples to rename or delete as the fleet grows: with two or more shown, families choose between them
const hearses = [
  { slug: "silver-van", name: "Silver Van Hearse", type: "Van", color: "#b9bcc4", mourners: 2, dayRate: 220_000, includedKm: 80, perKm: 950,
    description: "A long Mercedes-Benz van with tinted side windows. Quiet, private and at ease on the highway.", features: ["Tinted side windows", "Long wheelbase", "Air conditioning", "Uniformed driver"] },
  { slug: "classic-saloon", name: "Classic Saloon Hearse", type: "Saloon", color: "#1d1c21", mourners: 2, dayRate: 180_000, includedKm: 60, perKm: 900,
    description: "A long, low hearse with full-length glass, so the casket is seen on the way to church and graveside.", features: ["Full-length side glass", "Polished casket deck", "Air conditioning", "Uniformed driver"] },
  { slug: "white-saloon", name: "White Saloon Hearse", type: "Saloon", color: "#e9e9ee", mourners: 2, dayRate: 200_000, includedKm: 60, perKm: 900,
    description: "The same graceful shape in white, often chosen for a celebration of a long life.", features: ["Full-length side glass", "White curtains", "Air conditioning", "Uniformed driver"] },
  { slug: "long-distance-suv", name: "Long Distance SUV Hearse", type: "SUV", color: "#3c4048", mourners: 3, dayRate: 250_000, includedKm: 100, perKm: 1_100,
    description: "High ground clearance and a strong engine for journeys to hometowns on rough roads.", features: ["Four-wheel drive", "Secured casket rails", "Air conditioning", "Driver for long journeys"] },
  { slug: "family-coach", name: "Family Coach Hearse", type: "Coach", color: "#4b1420", mourners: 14, dayRate: 380_000, includedKm: 80, perKm: 1_500,
    description: "Carries the casket and close family together in one vehicle, so nobody travels apart.", features: ["Seats 14 mourners", "Separate casket area", "Air conditioning", "Uniformed driver"] },
];
// Hidden until you decide to offer them
const services = [
  { slug: "pallbearers", name: "Pallbearers", category: "People", unit: "team of six", price: 150_000, maxQty: 2, description: "Six uniformed pallbearers for the church and the graveside." },
  { slug: "mourners-bus", name: "Mourners' bus", category: "Transport", unit: "bus per day", price: 160_000, maxQty: 5, description: "A 30-seat bus with driver for family and guests." },
  { slug: "canopies", name: "Canopies", category: "Equipment", unit: "canopy", price: 25_000, maxQty: 30, description: "Delivered, put up and taken down." },
  { slug: "wreath", name: "Fresh flower wreath", category: "Flowers", unit: "wreath", price: 45_000, maxQty: 20, description: "Made on the morning of the funeral." },
];
async function main() {
  await db.hearse.createMany({ data: hearses.map((h) => ({ ...h, published: h.slug === "silver-van" })), skipDuplicates: true });
  const van = await db.hearse.findUnique({ where: { slug: "silver-van" }, include: { images: true } });
  if (van && !van.images.length) {
    const key = await putFile(newKey("catalog", "van.jpg"), readFileSync(new URL("photos/silver-van.jpg", import.meta.url)), "image/jpeg");
    await db.hearseImage.create({ data: { hearseId: van.id, key } });
  }
  await db.service.createMany({ data: services, skipDuplicates: true });
  console.log("Added one hearse. The other example hearses and services are hidden.");
}
main().finally(() => db.$disconnect());
