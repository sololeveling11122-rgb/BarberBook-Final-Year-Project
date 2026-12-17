const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
    userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  customerName: {
    type: String,
    required: true
  },
  service: {
    type: String,
    required: true
  },
  barber: {
    type: String,
    required: true
  },
  date: {
    type: String,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    default: 'Booked'
  }
}, { timestamps: true });
appointmentSchema.index(
  { barber: 1, date: 1, time: 1 },
  { unique: true }
);
module.exports = mongoose.model('Appointment', appointmentSchema);