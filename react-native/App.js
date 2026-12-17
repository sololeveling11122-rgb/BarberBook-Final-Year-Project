
import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  SafeAreaView,
} from 'react-native';

export default function App() {
  const [page, setPage] = useState('login');
  const [selectedService, setSelectedService] = useState('');
const [selectedBarber, setSelectedBarber] = useState('');
const [selectedDate, setSelectedDate] = useState('');
const [selectedTime, setSelectedTime] = useState('');
const [appointments, setAppointments] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
const [token, setToken] = useState('');
const [chatMessage, setChatMessage] = useState('');
const [chatReply, setChatReply] = useState('');
const [chatLoading, setChatLoading] = useState(false);
  const services = [
    { id: 1, name: 'Classic Haircut', price: 16 },
    { id: 2, name: 'Low Fade', price: 18 },
    { id: 3, name: 'Skin Fade', price: 22 },
    { id: 4, name: 'Beard Trim', price: 10 },
  ];
const loadAppointments = async () => {
  try {
   const response = await fetch(
  'http://10.0.2.2:5000/api/appointments',
  {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);

    if (!response.ok) {
      throw new Error('Failed to load appointments');
    }

    const data = await response.json();
    setAppointments(data);
    setPage('appointments');

  } catch (error) {
    Alert.alert(
      'Error',
      'Unable to load appointments from the server.'
    );
  }
};
const handleChat = async () => {
  if (!chatMessage.trim() || chatLoading) {
    return;
  }

  setChatLoading(true);
  setChatReply('');

  try {
    const response = await fetch(
      'http://10.0.2.2:5000/api/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          message: chatMessage.trim()
        })
      }
    );

    const result = await response.json();

    if (response.ok) {
      setChatReply(result.reply);
    } else {
      setChatReply(result.message || 'Something went wrong.');
    }

  } catch (error) {
    setChatReply('Unable to connect to the AI assistant.');
  } finally {
    setChatLoading(false);
  }
};
  const handleLogin = async () => {
  if (!email.trim() || !password) {
    Alert.alert('Error', 'Please enter your email and password.');
    return;
  }

  try {
    const response = await fetch(
      'http://10.0.2.2:5000/api/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      Alert.alert('Login Failed', result.message);
      return;
    }
setToken(result.token);
    setName(result.user.name);
    setPassword('');
    setPage('home');

  } catch (error) {
    Alert.alert('Error', 'Could not connect to the server.');
  }
};

 const handleRegister = async () => {
  if (!name.trim() || !email.trim() ||
      !password || !confirmPassword) {
    Alert.alert('Error', 'Please fill in all fields.');
    return;
  }

  if (!email.includes('@')) {
    Alert.alert('Error', 'Please enter a valid email address.');
    return;
  }

  if (password.length < 8) {
    Alert.alert('Error', 'Password must contain at least 8 characters.');
    return;
  }

  if (password !== confirmPassword) {
    Alert.alert('Error', 'Passwords do not match.');
    return;
  }

  try {
    const response = await fetch(
      'http://10.0.2.2:5000/api/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password: password
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      Alert.alert('Registration Failed', result.message);
      return;
    }

    setPassword('');
    setConfirmPassword('');

    Alert.alert(
      'Registration Successful',
      'Your account has been created successfully!',
      [{ text: 'OK', onPress: () => setPage('login') }]
    );

  } catch (error) {
    Alert.alert('Error', 'Could not connect to the server.');
  }
};

  const handleLogout = () => {
    setToken('');
setAppointments([]);
    setPassword('');
    setConfirmPassword('');
    setPage('login');
  };

  const input = (placeholder, value, onChangeText, secure = false) => (
    <TextInput
      style={styles.input}
      placeholder={placeholder}
      placeholderTextColor="#777"
      value={value}
      onChangeText={onChangeText}
      secureTextEntry={secure}
      autoCapitalize="none"
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.logo}>✂ BarberBook</Text>

        {page === 'login' && (
          <View style={styles.card}>
            <Text style={styles.heading}>Welcome Back</Text>
            <Text style={styles.subtitle}>Login to your account</Text>

            {input('Email Address', email, setEmail)}
            {input('Password', password, setPassword, true)}

            <TouchableOpacity style={styles.button} onPress={handleLogin}>
              <Text style={styles.buttonText}>Login</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setPage('register')}>
              <Text style={styles.link}>
                Don't have an account? Register
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {page === 'register' && (
          <View style={styles.card}>
            <Text style={styles.heading}>Create Account</Text>
            <Text style={styles.subtitle}>Register with BarberBook</Text>

            {input('Full Name', name, setName)}
            {input('Email Address', email, setEmail)}
            {input('Password', password, setPassword, true)}
            {input('Confirm Password', confirmPassword, setConfirmPassword, true)}

            <TouchableOpacity style={styles.button} onPress={handleRegister}>
              <Text style={styles.buttonText}>Register</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setPage('login')}>
              <Text style={styles.link}>Already have an account? Login</Text>
            </TouchableOpacity>
          </View>
        )}

{page === 'appointments' && (
  <View style={styles.card}>
    <Text style={styles.heading}>My Appointments</Text>

    {appointments.length === 0 ? (
      <Text style={styles.subtitle}>
        You have no appointments yet.
      </Text>
    ) : (
      appointments.map((appointment) => (
        <View
          key={appointment._id}
          style={{
            backgroundColor: '#f3f4f6',
            padding: 15,
            borderRadius: 10,
            marginBottom: 12,
          }}
        >
          <Text>Service: {appointment.service}</Text>
          <Text>Barber: {appointment.barber}</Text>
          <Text>Date: {appointment.date}</Text>
          <Text>Time: {appointment.time}</Text>
          <Text>Price: £{appointment.price}</Text>

<TouchableOpacity
  style={{
    backgroundColor: '#dc2626',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
    alignItems: 'center',
  }}
  onPress={() => {
    Alert.alert(
      'Cancel Appointment',
      'Are you sure you want to cancel this appointment?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
         onPress: async () => {
  try {
    const response = await fetch(
      `http://10.0.2.2:5000/api/appointments/${appointment._id}`,
      {
  method: 'DELETE',
  headers: {
    'Authorization': `Bearer ${token}`
  }
}
    );

    if (!response.ok) {
      throw new Error('Cancellation failed');
    }

    setAppointments((previousAppointments) =>
      previousAppointments.filter(
        (item) => item._id !== appointment._id
      )
    );

    Alert.alert(
      'Success',
      'Appointment cancelled successfully!'
    );

  } catch (error) {
    Alert.alert(
      'Error',
      'Unable to cancel appointment. Please try again.'
    );
  }
},
   } ]
    );
  }}
>
  <Text style={{ color: 'white', fontWeight: 'bold' }}>
    Cancel Appointment
  </Text>
</TouchableOpacity>

        </View>
      ))
    )}

    <TouchableOpacity
      style={styles.button}
      onPress={() => setPage('home')}
    >
      <Text style={styles.buttonText}>Back to Home</Text>
    </TouchableOpacity>
  </View>
)}


{page === 'confirmation' && (
  <View style={styles.card}>
    <Text style={{ fontSize: 40, textAlign: 'center' }}>✓</Text>

    <Text style={styles.heading}>
      Booking Details
    </Text>

    <Text style={styles.subtitle}>
      Your appointment details are shown below.
    </Text>

    <Text style={styles.sectionTitle}>
      Service: {selectedService}
    </Text>

    <Text style={styles.sectionTitle}>
      Barber: {selectedBarber}
    </Text>

    <Text style={styles.sectionTitle}>
      Date: {selectedDate}
    </Text>

    <Text style={styles.sectionTitle}>
      Time: {selectedTime}
    </Text>

    <Text style={styles.sectionTitle}>
      Price: £{services.find(
        (service) => service.name === selectedService
      )?.price ?? 0}
    </Text>

    <Text style={{ color: '#6b7280', marginTop: 15, marginBottom: 20 }}>
      Your appointment has been successfully saved!
    </Text>

    <TouchableOpacity
      style={styles.button}
      onPress={() => setPage('home')}
    >
      <Text style={styles.buttonText}>
        Back to Home
      </Text>
    </TouchableOpacity>
  </View>
)}

        
{page === 'booking' && (
  <View style={styles.card}>
    <Text style={styles.heading}>Book an Appointment</Text>

    <Text style={styles.subtitle}>
      Choose your service, barber, date and time.
    </Text>

    <Text style={styles.sectionTitle}>Select Service</Text>

    {services.map((service) => (
      <TouchableOpacity
        key={service.id}
        onPress={() => setSelectedService(service.name)}
        style={{
          padding: 12,
          backgroundColor:
            selectedService === service.name ? '#dbeafe' : '#f3f4f6',
          borderRadius: 10,
          marginBottom: 8,
        }}
      >
        <Text>{service.name} - £{service.price}</Text>
      </TouchableOpacity>
    ))}

    <Text style={styles.sectionTitle}>Choose Barber</Text>

    {['Jimmy', 'Alex'].map((barber) => (
      <TouchableOpacity
        key={barber}
        onPress={() => setSelectedBarber(barber)}
        style={{
          padding: 12,
          backgroundColor:
            selectedBarber === barber ? '#dbeafe' : '#f3f4f6',
          borderRadius: 10,
          marginBottom: 8,
        }}
      >
        <Text>{barber}</Text>
      </TouchableOpacity>
    ))}

    <Text style={styles.sectionTitle}>Appointment Date</Text>

    <TextInput
      style={styles.input}
      placeholder="YYYY-MM-DD (e.g. 2026-11-25)"
      value={selectedDate}
      onChangeText={setSelectedDate}
    />

    <Text style={styles.sectionTitle}>Choose Time</Text>

    {['10:00', '11:00', '12:00', '14:00', '15:00', '16:00'].map((time) => (
      <TouchableOpacity
        key={time}
        onPress={() => setSelectedTime(time)}
        style={{
          padding: 10,
          backgroundColor:
            selectedTime === time ? '#dbeafe' : '#f3f4f6',
          borderRadius: 10,
          marginBottom: 6,
        }}
      >
        <Text>{time}</Text>
      </TouchableOpacity>
    ))}

    <TouchableOpacity
      style={styles.button}
      onPress={async () => {
        if (!selectedService || !selectedBarber || !selectedDate || !selectedTime) {
          Alert.alert(
            'Missing Information',
            'Please complete all booking details.'
          );
          return;
        }
const newAppointment = {
  id: Date.now().toString(),
  service: selectedService,
  barber: selectedBarber,
  date: selectedDate,
  time: selectedTime,
  price: services.find(
    (service) => service.name === selectedService
  )?.price ?? 0,
};

try {
  const response = await fetch(
    'http://10.0.2.2:5000/api/appointments',
    {
    method: 'POST',
headers: {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`
},
      body: JSON.stringify({
        customerName: 'Test Customer',
        service: newAppointment.service,
        barber: newAppointment.barber,
        date: newAppointment.date,
        time: newAppointment.time,
        price: newAppointment.price,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
throw new Error(errorData.message || 'Booking failed');
  }

  const result = await response.json();

  setAppointments((previousAppointments) => [
    ...previousAppointments,
    result.appointment,
  ]);

  setPage('confirmation');

} catch (error) {
  Alert.alert(
    'Booking Failed',
    error.message || 'Could not save your appointment. Please try again.'
  );
}
      
      }}
    >
      <Text style={styles.buttonText}>Confirm Booking</Text>
    </TouchableOpacity>

   <TouchableOpacity onPress={() => setPage('home')}>
      <Text style={styles.link}>Back to Home</Text>
    </TouchableOpacity>
  </View>
)}

      {page === 'chat' && (
  <View style={styles.home}>
    <Text style={styles.heading}>
      AI Barber Assistant
    </Text>

    <Text style={styles.subtitle}>
      Ask me about haircuts, prices and services.
    </Text>

    <TextInput
      style={{
        backgroundColor: '#fff',
        color: '#000',
        padding: 15,
        borderRadius: 10,
        width: '100%',
        marginTop: 20
      }}
      placeholder="Type your question..."
      placeholderTextColor="#888"
      value={chatMessage}
      onChangeText={setChatMessage}
      maxLength={1000}
      multiline
    />

    <TouchableOpacity
      style={{
        backgroundColor: '#222',
        padding: 15,
        borderRadius: 10,
        marginTop: 15,
        alignItems: 'center'
      }}
      onPress={handleChat}
      disabled={chatLoading}
    >
      <Text style={{ color: '#fff', fontSize: 16 }}>
        {chatLoading ? 'Thinking...' : 'Ask AI'}
      </Text>
    </TouchableOpacity>

    {chatReply !== '' && (
      <View style={{
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 10,
        marginTop: 20
      }}>
        <Text style={{
          fontWeight: 'bold',
          color: '#000',
          marginBottom: 10
        }}>
          AI Assistant:
        </Text>

        <Text style={{ color: '#000', fontSize: 16 }}>
          {chatReply}
        </Text>
      </View>
    )}

    <TouchableOpacity
      onPress={() => setPage('home')}
    >
      <Text style={styles.link}>Back to Home</Text>
    </TouchableOpacity>
  </View>
)}  
        {page === 'home' && (
          <View style={styles.home}>
            <Text style={styles.heading}>Welcome to BarberBook!</Text>
            <Text style={styles.subtitle}>
              Choose your favourite haircut service
            </Text>
            <TouchableOpacity
  style={{
    backgroundColor: '#222',
    padding: 15,
    borderRadius: 10,
    marginVertical: 15,
    alignItems: 'center'
  }}
  onPress={() => setPage('chat')}
>
  <Text style={{ color: '#fff', fontSize: 16 }}>
    AI Barber Assistant
  </Text>
</TouchableOpacity>
            <View style={styles.home}>
            <Image
  source={require('./assets/images/barbershop.jpg')}
  style={{
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 20,
  }}
  resizeMode="cover"
/></View>

            <Text style={styles.sectionTitle}>Our Services</Text>

            {services.map((service) => (
              <View key={service.id} style={styles.serviceCard}>
              {service.id === 1 && (
  <Image
    source={require('./assets/images/classic.jpg')}
    style={{
      width: 65,
      height: 65,
      borderRadius: 10,
      marginRight: 12,
    }}
    resizeMode="cover"
  />
)}
{service.id === 2 && (
  <Image
    source={require('./assets/images/lowfade.jpg')}
    style={{
      width: 65,
      height: 65,
      borderRadius: 10,
      marginRight: 12,
    }}
    resizeMode="cover"
  />
)}
{service.id === 3 && (
  <Image
    source={require('./assets/images/skinfade.jpg')}
    style={{
      width: 65,
      height: 65,
      borderRadius: 10,
      marginRight: 12,
    }}
    resizeMode="cover"
  />
)}
{service.id === 4 && (
  <Image
    source={require('./assets/images/beard.jpg')}
    style={{
      width: 65,
      height: 65,
      borderRadius: 10,
      marginRight: 12,
    }}
    resizeMode="cover"
  />
)}
                <View>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.serviceDescription}>
                    Professional barbershop service
                  </Text>
                </View>
                <Text style={styles.price}>£{service.price}</Text>
              </View>
            ))}

           <TouchableOpacity
  style={styles.button}
  onPress={() => setPage('booking')}
>
  <Text style={styles.buttonText}>Book Appointment</Text>
</TouchableOpacity>
<TouchableOpacity
  style={[styles.button, { marginTop: 10 }]}
  onPress={loadAppointments}
>
  <Text style={styles.buttonText}>My Appointments</Text>
</TouchableOpacity>

<Text style={styles.sectionTitle}>Meet Our Barbers</Text>

<View style={{ flexDirection: 'row', marginBottom: 20 }}>

  <View style={{ flex: 1, marginRight: 10, alignItems: 'center' }}>
    <Image
      source={require('./assets/images/jimmy.jpg')}
      style={{ width: '100%', height: 140, borderRadius: 10 }}
      resizeMode="cover"
    />
    <Text style={{ fontSize: 17, fontWeight: 'bold', marginTop: 8 }}>
      Jimmy
    </Text>
    <Text style={{ color: '#6b7280', fontSize: 12 }}>
      Senior Barber
    </Text>
  </View>

  <View style={{ flex: 1, alignItems: 'center' }}>
    <Image
      source={require('./assets/images/alex.jpg')}
      style={{ width: '100%', height: 140, borderRadius: 10 }}
      resizeMode="cover"
    />
    <Text style={{ fontSize: 17, fontWeight: 'bold', marginTop: 8 }}>
      Alex
    </Text>
    <Text style={{ color: '#6b7280', fontSize: 12 }}>
      Fade Specialist
    </Text>
  </View>

</View>

            <TouchableOpacity onPress={handleLogout}>
              <Text style={styles.link}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  content: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  logo: {
    fontSize: 30,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
    color: '#111827',
  },
  card: {
    backgroundColor: '#ffffff',
    padding: 22,
    borderRadius: 15,
    elevation: 3,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#6b7280',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 15,
  },
  button: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  link: {
    color: '#2563eb',
    textAlign: 'center',
    marginTop: 22,
    fontSize: 15,
  },
  home: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#111827',
  },
  serviceCard: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  serviceName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#354872',
  },
  serviceDescription: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 5,
  },
  price: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2563eb',
  },
});
