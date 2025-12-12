require("dotenv").config();
const mongoose = require("mongoose");
const Leader = require("../models/Leader");
const Location = require("../models/Location");
const Institution = require("../models/Institution");

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI missing in .env");
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("connected to", mongoose.connection.db.databaseName);

  // optional: don't remove data on production
  // await Leader.deleteMany({});
  // await Location.deleteMany({});
  // await Institution.deleteMany({});

  const leader = await Leader.create({
    headName: "Prof. Jane Doe",
    headTitle: "Vice Chancellor",
  });
  const location = await Location.create({
    state: "Lagos",
    lga: "Ikeja",
    city: "Ikeja",
    address: "12 College St",
  });

  const inst = await Institution.create({
    owner: "Federal",
    institutionName: `Sample University ${Date.now()}`,
    institutionType: "University",
    leaderShipId: leader._id,
    locationId: location._id,
    website: "https://sample.edu.ng",
    programs: ["Computer Science", "Economics"],
    accredition_note: "Fully accredited",
    year_of_est: "2005",
    contact_phone: "+2348012345678",
    contact_email: "info@sample.edu.ng",
  });

  console.log("seeded", {
    leader: leader._id.toString(),
    location: location._id.toString(),
    institution: inst._id.toString(),
  });
  await mongoose.disconnect();
}
seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
