const mongoose = require("mongoose");
const Institution = require("../models/Institution");
const Leader = require("../models/Leader");
const Location = require("../models/Location");
const {
  InstitutionOwner,
  InstitutionType,
  LeaderTitle,
} = require("../models/enums");

/**
 * Helper: simple validation for create request
 * returns { valid: boolean, errors: [] }
 */
function validateCreateInput(body) {
  const errors = [];

  // required fields
  if (!body.owner) errors.push("owner is required.");
  if (!body.institutionName) errors.push("institutionName is required.");
  if (!body.institutionType) errors.push("institutionType is required.");

  // enums validation (simple)
  if (body.owner && !Object.values(InstitutionOwner).includes(body.owner)) {
    errors.push(
      `owner must be one of: ${Object.values(InstitutionOwner).join(", ")}`
    );
  }
  if (
    body.institutionType &&
    !Object.values(InstitutionType).includes(body.institutionType)
  ) {
    errors.push(
      `institutionType must be one of: ${Object.values(InstitutionType).join(", ")}`
    );
  }

  // leader: if provided as object, ensure fields exist
  if (body.leader) {
    if (!body.leader.headName)
      errors.push(
        "leader.headName is required when leader object is provided."
      );
    if (!body.leader.headTitle)
      errors.push(
        "leader.headTitle is required when leader object is provided."
      );
    if (
      body.leader.headTitle &&
      !Object.values(LeaderTitle).includes(body.leader.headTitle)
    ) {
      errors.push(
        `leader.headTitle must be one of: ${Object.values(LeaderTitle).join(", ")}`
      );
    }
  }

  // location: if provided as object, ensure fields exist
  if (body.location) {
    if (!body.location.state)
      errors.push(
        "location.state is required when location object is provided."
      );
  }

  // either leaderShipId or leader object must exist
  if (!body.leaderShipId && !body.leader) {
    errors.push("Either leaderShipId or leader object must be provided.");
  }

  // either locationId or location object must exist
  if (!body.locationId && !body.location) {
    errors.push("Either locationId or location object must be provided.");
  }

  return { valid: errors.length === 0, errors };
}

/**
 * GET /api/institutions
 * Query params:
 *   - page (default 1)
 *   - limit (default 50)
 *   - owner (optional)
 *   - institutionType (optional)
 *   - state (optional)  --> filters by populated location.state (simple approach)
 */
async function getAllInstitutions(req, res) {
  try {
    // parse pagination
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit) || 50));
    const skip = (page - 1) * limit;

    // build simple filter
    const filter = {};
    if (req.query.owner) filter.owner = req.query.owner;
    if (req.query.institutionType)
      filter.institutionType = req.query.institutionType;
    if (req.query.q) filter.$text = { $search: req.query.q }; // if you have text index

    // fetch institutions and populate leader and location
    const institutions = await Institution.find(filter)
      .populate("leaderShipId")
      .populate("locationId")
      .skip(skip)
      .limit(limit)
      .lean();

    // if state filter requested, do a simple in-memory filter after populate
    const stateFilter = req.query.state;
    let filtered = institutions;
    if (stateFilter) {
      filtered = institutions.filter((inst) => {
        return (
          inst.locationId &&
          inst.locationId.state &&
          inst.locationId.state.toLowerCase() === stateFilter.toLowerCase()
        );
      });
    }

    // total count (note: this is count without state in-memory filter)
    const total = await Institution.countDocuments(filter);

    res.json({
      success: true,
      meta: { page, limit, total, returned: filtered.length },
      data: filtered,
    });
  } catch (err) {
    console.error("getAllInstitutions error:", err);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
}

/**
 * GET /api/institutions/:id
 */
async function getInstitutionById(req, res) {
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, error: "Invalid institution id" });
    }

    const institution = await Institution.findById(id)
      .populate("leaderShipId")
      .populate("locationId");

    if (!institution) {
      return res
        .status(404)
        .json({ success: false, error: "Institution not found" });
    }

    res.json({ success: true, data: institution });
  } catch (err) {
    console.error("getInstitutionById error:", err);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
}

/**
 * POST /api/institutions
 * Body can include:
 *  - leaderShipId OR leader object { headName, headTitle }
 *  - locationId OR location object { state, lga, city, address }
 */
async function createInstitution(req, res) {
  try {
    const body = req.body || {};

    // simple validation
    const { valid, errors } = validateCreateInput(body);
    if (!valid) return res.status(400).json({ success: false, errors });

    // handle leader: use existing id or create new
    let leaderId = body.leaderShipId;
    if (!leaderId && body.leader) {
      const newLeader = await Leader.create({
        headName: body.leader.headName,
        headTitle: body.leader.headTitle,
      });
      leaderId = newLeader._id;
    }

    // handle location: use existing id or create new
    let locationId = body.locationId;
    if (!locationId && body.location) {
      const newLocation = await Location.create({
        state: body.location.state,
        lga: body.location.lga || null,
        city: body.location.city || null,
        address: body.location.address || null,
      });
      locationId = newLocation._id;
    }

    // create the institution document
    const newInstitution = await Institution.create({
      owner: body.owner,
      institutionName: body.institutionName,
      institutionType: body.institutionType,
      leaderShipId: leaderId,
      locationId: locationId,
      website: body.website || null,
      programs: Array.isArray(body.programs) ? body.programs : [],
      accredition_note: body.accredition_note || null,
      additional_details: body.additional_details || null,
      year_of_est: body.year_of_est || null,
      contact_phone: body.contact_phone || null,
      contact_email: body.contact_email || null,
    });

    // return the created document populated with leader and location
    const populated = await Institution.findById(newInstitution._id)
      .populate("leaderShipId")
      .populate("locationId");

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    console.error("createInstitution error:", err);
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        error: "Institution with this name already exists",
      });
    }
    res.status(500).json({ success: false, error: "Internal server error" });
  }
}

module.exports = {
  getAllInstitutions,
  getInstitutionById,
  createInstitution,
};
