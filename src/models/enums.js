// central enums so controllers/validation can reuse them
const InstitutionOwner = {
  Federal: "Federal",
  State: "State",
  Private: "Private",
};

const InstitutionType = {
  University: "University",
  Polytechnic: "Polytechnic",
  CollegeOfEducation: "College of Education",
  CollegeOfHealthAndTech: "College of Health and Tech",
  Monotechnic: "Monotechnic",
};

const LeaderTitle = {
  Rector: "Rector",
  Provost: "Provost",
  ViceChancellor: "Vice Chancellor",
  Principal: "Principal",
};

module.exports = { InstitutionOwner, InstitutionType, LeaderTitle };
