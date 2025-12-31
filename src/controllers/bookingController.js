const Booking = require("../models/Booking");
const Property = require("../models/Property");

// Create Booking
exports.createBooking = async (req, res) => {
  try {
    const { propertyId, start_date, end_date } = req.body;

    // 1️⃣ Check property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    // 2️⃣ Check availability (no date conflict)
    const conflict = await Booking.findOne({
      property: propertyId,
      status: { $ne: "canceled" },
      $or: [
        {
          start_date: { $lte: end_date },
          end_date: { $gte: start_date },
        },
      ],
    });

    if (conflict) {
      return res
        .status(400)
        .json({ message: "Property already booked in this period" });
    }

    // 3️⃣ Calculate total price
    const days =
      (new Date(end_date) - new Date(start_date)) / (1000 * 60 * 60 * 24);

    const total_price = days * property.price;

    // 4️⃣ Create booking
    const booking = await Booking.create({
      student: req.user.id,
      property: propertyId,
      start_date,
      end_date,
      total_price,
    });

    res.status(201).json({ booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get my bookings
exports.getMyBookings = async (req, res) => {
  const bookings = await Booking.find({ student: req.user.id }).populate(
    "property",
    "title location price"
  );

  res.json({ bookings });
};

// Cancel booking
exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    return res.status(404).json({ message: "Booking not found" });
  }

  booking.status = "canceled";
  await booking.save();

  res.json({ message: "Booking canceled successfully" });
};
