-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "destLat" DOUBLE PRECISION,
ADD COLUMN     "destLng" DOUBLE PRECISION,
ADD COLUMN     "kmEstimated" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pickupLat" DOUBLE PRECISION,
ADD COLUMN     "pickupLng" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "Settings" ADD COLUMN     "baseLat" DOUBLE PRECISION,
ADD COLUMN     "baseLng" DOUBLE PRECISION,
ADD COLUMN     "baseName" TEXT,
ADD COLUMN     "content" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "holdHours" INTEGER NOT NULL DEFAULT 48,
ADD COLUMN     "holdMinutes" INTEGER NOT NULL DEFAULT 45,
ADD COLUMN     "maxAheadDays" INTEGER NOT NULL DEFAULT 365,
ADD COLUMN     "maxDays" INTEGER NOT NULL DEFAULT 7,
ADD COLUMN     "minKm" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "minNoticeDays" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "roundKm" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "tripMode" TEXT NOT NULL DEFAULT 'ONE_WAY';

-- CreateTable
CREATE TABLE "Place" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'TOWN',

    CONSTRAINT "Place_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Route" (
    "key" TEXT NOT NULL,
    "km" DOUBLE PRECISION NOT NULL,
    "path" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Route_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Place_name_key" ON "Place"("name");

-- Towns to start with. Manage them under Admin > Places
INSERT INTO "Place" ("id","name","lat","lng","kind") VALUES
('town-accra','Accra',5.56,-0.2,'TOWN'),
('town-aburi','Aburi',5.85,-0.17,'TOWN'),
('town-ada','Ada',5.79,0.63,'TOWN'),
('town-aflao','Aflao',6.12,1.19,'TOWN'),
('town-agona-swedru','Agona Swedru',5.53,-0.7,'TOWN'),
('town-akosombo','Akosombo',6.27,0.05,'TOWN'),
('town-akim-oda','Akim Oda',5.93,-0.98,'TOWN'),
('town-anloga','Anloga',5.79,0.9,'TOWN'),
('town-asamankese','Asamankese',5.86,-0.66,'TOWN'),
('town-assin-fosu','Assin Fosu',5.7,-1.28,'TOWN'),
('town-atebubu','Atebubu',7.75,-0.99,'TOWN'),
('town-axim','Axim',4.87,-2.24,'TOWN'),
('town-bawku','Bawku',11.06,-0.24,'TOWN'),
('town-berekum','Berekum',7.45,-2.58,'TOWN'),
('town-bibiani','Bibiani',6.46,-2.33,'TOWN'),
('town-bolgatanga','Bolgatanga',10.79,-0.85,'TOWN'),
('town-cape-coast','Cape Coast',5.11,-1.25,'TOWN'),
('town-dormaa','Dormaa',7.28,-2.88,'TOWN'),
('town-dunkwa','Dunkwa',5.97,-1.78,'TOWN'),
('town-ejura','Ejura',7.38,-1.36,'TOWN'),
('town-elmina','Elmina',5.08,-1.35,'TOWN'),
('town-goaso','Goaso',6.8,-2.52,'TOWN'),
('town-ho','Ho',6.6,0.47,'TOWN'),
('town-hohoe','Hohoe',7.15,0.47,'TOWN'),
('town-kasoa','Kasoa',5.53,-0.42,'TOWN'),
('town-keta','Keta',5.92,0.99,'TOWN'),
('town-kintampo','Kintampo',8.06,-1.73,'TOWN'),
('town-koforidua','Koforidua',6.09,-0.26,'TOWN'),
('town-konongo','Konongo',6.62,-1.22,'TOWN'),
('town-kpando','Kpando',7.0,0.3,'TOWN'),
('town-kumasi','Kumasi',6.69,-1.62,'TOWN'),
('town-mampong','Mampong',7.06,-1.4,'TOWN'),
('town-mankessim','Mankessim',5.27,-1.02,'TOWN'),
('town-nkawkaw','Nkawkaw',6.55,-0.77,'TOWN'),
('town-nsawam','Nsawam',5.81,-0.35,'TOWN'),
('town-obuasi','Obuasi',6.2,-1.66,'TOWN'),
('town-sefwi-wiawso','Sefwi Wiawso',6.21,-2.49,'TOWN'),
('town-sogakope','Sogakope',6.0,0.6,'TOWN'),
('town-somanya','Somanya',6.1,-0.01,'TOWN'),
('town-suhum','Suhum',6.04,-0.45,'TOWN'),
('town-sunyani','Sunyani',7.34,-2.33,'TOWN'),
('town-takoradi','Takoradi',4.9,-1.76,'TOWN'),
('town-tamale','Tamale',9.4,-0.84,'TOWN'),
('town-tarkwa','Tarkwa',5.3,-1.99,'TOWN'),
('town-techiman','Techiman',7.59,-1.94,'TOWN'),
('town-tema','Tema',5.67,-0.02,'TOWN'),
('town-wa','Wa',10.06,-2.5,'TOWN'),
('town-wenchi','Wenchi',7.74,-2.1,'TOWN'),
('town-winneba','Winneba',5.35,-0.62,'TOWN'),
('town-yendi','Yendi',9.44,-0.01,'TOWN')
ON CONFLICT ("name") DO NOTHING;
