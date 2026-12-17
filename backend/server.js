
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Appointment = require('./models/Appointment');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Test route
app.get('/', (req, res) => {
  res.send('BarberBook Backend Server is Running!');
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected successfully!');
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
  });

// API to save a new appointment
// Verify customer authentication token
const authenticateUser = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Please log in first.'
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ['HS256'] }
    );

    req.userId = decoded.userId;
    next();

  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token. Please log in again.'
    });
  }
};
// AI chatbot using Ollama
app.post('/api/chat', authenticateUser, async (req, res) => {
  try {
    const { message } = req.body;

    if (typeof message !== 'string' ||
        !message.trim() ||
        message.length > 1000) {
      return res.status(400).json({
        message: 'Please enter a valid question.'
      });
    }
// Rule-based responses for factual questions
const question = message.toLowerCase().trim();

if (/\b(cheapest|least expensive|lowest price)\b/.test(question)) {
  return res.json({
    reply: 'The cheapest service is Beard Trim at £10.'
  });
}

if (/\b(most expensive|highest price)\b/.test(question)) {
  return res.json({
    reply: 'The most expensive service is Skin Fade at £22.'
  });
}

if (/\b(barbers|specialises|specializes|specialisation|specialization)\b/.test(question)) {
  return res.json({
    reply: 'Our barbers are Jimmy and Alex. Their specialisations are not specified.'
  });
}

if (/\b(book|booking|appointment)\b/.test(question)) {
  return res.json({
    reply: 'Please return to the Home screen and select a service to book an appointment.'
  });
}

if (/\b(price|cost|much|prices)\b/.test(question)) {
  return res.json({
    reply: 'Classic Haircut: £16, Low Fade: £18, Skin Fade: £22, Beard Trim: £10.'
  });
}

// Basic topic restriction
if (!/\b(barberbook|barber|barbers|hair|haircut|haircuts|hairstyle|hairstyles|fade|beard|trim|style|styles)\b/.test(question)) {
  return res.json({
    reply: 'Sorry, I can only help with BarberBook and haircut-related questions.'
  });
}
    const response = await fetch('http://127.0.0.1:11434/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gemma3:1b',
        stream: false,
        messages: [
          {
            role: 'system',
            content: `You are the official BarberBook AI assistant.

STRICT RULES:
Only answer questions about BarberBook and haircuts.
Never invent information, prices, links or barber specialisations.

OFFICIAL SERVICE PRICES:
Classic Haircut: £16
Low Fade: £18
Skin Fade: £22
Beard Trim: £10

The cheapest service is Beard Trim at £10.
The most expensive service is Skin Fade at £22.

BARBERS:
Jimmy and Alex.
Their specialisations are not specified.

BOOKING:
You cannot create appointments.
Tell customers to return to the Home screen
and select a service to book an appointment.
Never generate links.

UNRELATED QUESTIONS:
Reply only with:
Sorry, I can only help with BarberBook and haircut-related questions.

Keep every answer short, accurate and friendly.
Use a maximum of three sentences.`
          },
          {
            role: 'user',
            content: message.trim()
          }
        ],
        options: {
          temperature: 0.2,
          num_predict: 150
        }
      })
    });

    if (!response.ok) {
      throw new Error('Ollama request failed');
    }

    const result = await response.json();

    res.json({
      reply: result.message.content
    });

  } catch (error) {
    console.error('AI error:', error.message);

    res.status(500).json({
      message: 'AI assistant is currently unavailable.'
    });
  }
});


// Customer registration
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      password.length < 8 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        message: 'Enter valid details and a password of at least 8 characters.'
      });
    }

    const formattedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: formattedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Email is already registered.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = new User({
      name: name.trim(),
      email: formattedEmail,
      password: hashedPassword
    });

    await user.save();

    res.status(201).json({
      message: 'Registration successful!'
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email is already registered.'
      });
    }

    res.status(500).json({
      message: 'Registration failed.'
    });
  }
});
// Customer login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Please enter your email and password.'
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    const token = jwt.sign(
      { userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: 'Login successful!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: 'Login failed.'
    });
  }
});
app.post('/api/appointments', authenticateUser, async (req, res) => {
  try {
    const {
      customerName,
      service,
      barber,
      date,
      time,
      price
    } = req.body;

    // Check required information
    if (
      !customerName ||
      !service ||
      !barber ||
      !date ||
      !time ||
      typeof price !== 'number' ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return res.status(400).json({
        message: 'Please provide valid appointment details.'
      });
    }
// Standardise the date format
const formattedDate = date.replace(/\//g, '-');

// Check if the selected time is already booked
const existingAppointment = await Appointment.findOne({
  barber,
  date: formattedDate,
  time
});

if (existingAppointment) {
  return res.status(409).json({
    message: 'This time slot is already booked. Please select another time.'
  });
}
    // Create appointment in MongoDB
    const appointment = new Appointment({
      userId: req.userId,
      customerName,
      service,
      barber,
      date: formattedDate,
      time,
      price
    });

    await appointment.save();

    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointment
    });

  } catch (error) {
    if (error.code === 11000) {
  return res.status(409).json({
    message: 'This time slot is already booked.'
  });
}
    console.error('Booking error:', error.message);

    res.status(500).json({
      message: 'Failed to save appointment.'
    });
  }
});
// API to retrieve saved appointments
// API to retrieve saved appointments
app.get('/api/appointments', authenticateUser, async (req, res) => {
  try {
    const appointments = await Appointment.find({ userId: req.userId })
      .sort({ createdAt: -1 });

    res.status(200).json(appointments);
  } catch (error) {
    console.error('Retrieval error:', error.message);

    res.status(500).json({
      message: 'Failed to load appointments.'
    });
  }
});
// API to cancel an appointment
app.delete('/api/appointments/:id', authenticateUser, async (req, res) => {  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid appointment ID.'
      });
    }

    const appointment = await Appointment.findOneAndDelete({ _id: id, userId: req.userId });

    if (!appointment) {
      return res.status(404).json({
        message: 'Appointment not found.'
      });
    }

    res.status(200).json({
      message: 'Appointment cancelled successfully!'
    });

  } catch (error) {
    console.error('Cancellation error:', error.message);

    res.status(500).json({
      message: 'Failed to cancel appointment.'
    });
  }
});
// Start backend server
app.listen(PORT, () => {
  console.log(`BarberBook server running on port ${PORT}`);
});
