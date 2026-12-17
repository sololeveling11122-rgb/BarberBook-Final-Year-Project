import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() {
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'BarberBook',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: Colors.brown,
        ),
        useMaterial3: true,
      ),
      home: const BarberBook(),
    );
  }
}

class BarberBook extends StatefulWidget {
  const BarberBook({super.key});

  @override
  State<BarberBook> createState() => _BarberBookState();
}

class _BarberBookState extends State<BarberBook> {
  final String baseUrl = 'http://10.0.2.2:5000/api';

  final nameController = TextEditingController();
  final emailController = TextEditingController();
  final passwordController = TextEditingController();
  final chatController = TextEditingController();

  String page = 'login';
  String token = '';
  String customerName = '';
  String selectedService = 'Classic Haircut';
  String selectedBarber = 'Jimmy';
  String selectedTime = '10:00';
  DateTime selectedDate = DateTime.now();

  bool loading = false;

  List<dynamic> appointments = [];
  List<Map<String, String>> messages = [];

  final Map<String, int> services = {
    'Classic Haircut': 16,
    'Low Fade': 18,
    'Skin Fade': 22,
    'Beard Trim': 10,
  };

  final List<String> barbers = ['Jimmy', 'Alex'];

  final List<String> times = [
    '09:00',
    '10:00',
    '11:00',
    '12:00',
    '13:00',
    '14:00',
    '15:00',
    '16:00',
    '17:00',
  ];

  Map<String, String> get headers => {
    'Content-Type': 'application/json',
    if (token.isNotEmpty)
      'Authorization': 'Bearer $token',
  };

  String get formattedDate =>
      '${selectedDate.year}-'
      '${selectedDate.month.toString().padLeft(2, '0')}-'
      '${selectedDate.day.toString().padLeft(2, '0')}';

  void showMessage(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  void changePage(String newPage) {
    setState(() {
      page = newPage;
    });
  }

  Future<void> perform(
    Future<void> Function() action,
  ) async {
    if (loading) return;

    setState(() => loading = true);

    try {
      await action();
    } catch (error) {
      showMessage('Request failed: $error');
    } finally {
      if (mounted) {
        setState(() => loading = false);
      }
    }
  }

  dynamic readResponse(http.Response response) {
    final data = jsonDecode(response.body);

    if (response.statusCode >= 200 &&
        response.statusCode < 300) {
      return data;
    }

    if (response.statusCode == 401 &&
        token.isNotEmpty) {
      logout();
    }

    throw Exception(
      data is Map
          ? data['message'] ?? 'Request failed'
          : 'Request failed',
    );
  }

  Future<void> register() async {
    await perform(() async {
      final response = await http.post(
        Uri.parse('$baseUrl/register'),
        headers: headers,
        body: jsonEncode({
          'name': nameController.text.trim(),
          'email': emailController.text.trim(),
          'password': passwordController.text,
        }),
      ).timeout(const Duration(seconds: 30));

      final data = readResponse(response);

      passwordController.clear();
      changePage('login');
      showMessage(data['message']);
    });
  }

  Future<void> login() async {
    await perform(() async {
      final response = await http.post(
        Uri.parse('$baseUrl/login'),
        headers: headers,
        body: jsonEncode({
          'email': emailController.text.trim(),
          'password': passwordController.text,
        }),
      ).timeout(const Duration(seconds: 30));

      final data = readResponse(response);

      setState(() {
        token = data['token'];
        customerName = data['user']['name'];
        page = 'home';
      });

      passwordController.clear();
      showMessage('Login successful!');
    });
  }

  Future<void> bookAppointment() async {
    await perform(() async {
      final response = await http.post(
        Uri.parse('$baseUrl/appointments'),
        headers: headers,
        body: jsonEncode({
          'customerName': customerName,
          'service': selectedService,
          'barber': selectedBarber,
          'date': formattedDate,
          'time': selectedTime,
          'price': services[selectedService],
        }),
      ).timeout(const Duration(seconds: 30));

      readResponse(response);
      changePage('success');
    });
  }

  Future<void> loadAppointments() async {
    await perform(() async {
      final response = await http.get(
        Uri.parse('$baseUrl/appointments'),
        headers: headers,
      ).timeout(const Duration(seconds: 30));

      final data = readResponse(response);

      setState(() {
        appointments = data;
        page = 'appointments';
      });
    });
  }

  Future<void> cancelAppointment(String id) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Cancel Appointment'),
        content: const Text(
          'Are you sure you want to cancel?',
        ),
        actions: [
          TextButton(
            onPressed: () =>
                Navigator.pop(dialogContext, false),
            child: const Text('No'),
          ),
          TextButton(
            onPressed: () =>
                Navigator.pop(dialogContext, true),
            child: const Text('Yes'),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    await perform(() async {
      final response = await http.delete(
        Uri.parse('$baseUrl/appointments/$id'),
        headers: headers,
      ).timeout(const Duration(seconds: 30));

      readResponse(response);

      setState(() {
        appointments.removeWhere(
          (item) => item['_id'] == id,
        );
      });

      showMessage('Appointment cancelled successfully!');
    });
  }

  Future<void> sendMessage() async {
    final question = chatController.text.trim();

    if (question.isEmpty || loading) return;

    setState(() {
      messages.add({
        'role': 'You',
        'text': question,
      });
    });

    chatController.clear();

    await perform(() async {
      final response = await http.post(
        Uri.parse('$baseUrl/chat'),
        headers: headers,
        body: jsonEncode({
          'message': question,
        }),
      ).timeout(const Duration(seconds: 120));

      final data = readResponse(response);

      setState(() {
        messages.add({
          'role': 'AI Assistant',
          'text': data['reply'].toString(),
        });
      });
    });
  }

  void logout() {
    setState(() {
      token = '';
      customerName = '';
      appointments.clear();
      messages.clear();
      page = 'login';
    });

    passwordController.clear();
    chatController.clear();
    nameController.clear();
    emailController.clear();
  }

  Future<void> chooseDate() async {
    final date = await showDatePicker(
      context: context,
      initialDate: selectedDate,
      firstDate: DateUtils.dateOnly(DateTime.now()),
      lastDate: DateTime.now().add(
        const Duration(days: 365),
      ),
    );

    if (date != null && mounted) {
      setState(() => selectedDate = date);
    }
  }

  Widget heading(String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 16),
      child: Text(
        text,
        textAlign: TextAlign.center,
        style: const TextStyle(
          fontSize: 26,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }

  Widget field(
    String label,
    TextEditingController controller, {
    bool password = false,
    bool email = false,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 15),
      child: TextField(
        controller: controller,
        obscureText: password,
        keyboardType: email
            ? TextInputType.emailAddress
            : TextInputType.text,
        decoration: InputDecoration(
          labelText: label,
          border: const OutlineInputBorder(),
        ),
      ),
    );
  }

  Widget button(
    String label,
    VoidCallback action,
  ) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: SizedBox(
        width: double.infinity,
        height: 50,
        child: FilledButton(
          onPressed: loading ? null : action,
          child: Text(label),
        ),
      ),
    );
  }

  Widget loginScreen() {
    return Column(
      children: [
        const SizedBox(height: 35),
        const Icon(Icons.content_cut, size: 75),
        heading('Welcome to BarberBook'),
        const Text('Login to book your next haircut'),
        const SizedBox(height: 30),
        field('Email', emailController, email: true),
        field('Password', passwordController,
            password: true),
        button('Login', login),
        TextButton(
          onPressed: loading
              ? null
              : () => changePage('register'),
          child: const Text('Create an account'),
        ),
      ],
    );
  }

  Widget registerScreen() {
    return Column(
      children: [
        heading('Create Account'),
        field('Full Name', nameController),
        field('Email', emailController, email: true),
        field('Password', passwordController,
            password: true),
        button('Register', register),
        button('Back to Login',
            () => changePage('login')),
      ],
    );
  }

  Widget homeScreen() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        heading('Welcome, $customerName'),
        const Text(
          'Choose your service',
          style: TextStyle(
            fontSize: 20,
            fontWeight: FontWeight.bold,
          ),
        ),
        const SizedBox(height: 10),
        ...services.entries.map(
          (service) => Card(
            child: ListTile(
              leading: const CircleAvatar(
                child: Icon(Icons.content_cut),
              ),
              title: Text(service.key),
              subtitle: Text('£${service.value}'),
              trailing: const Icon(Icons.arrow_forward),
              onTap: loading
                  ? null
                  : () {
                      setState(() {
                        selectedService = service.key;
                        page = 'barbers';
                      });
                    },
            ),
          ),
        ),
        const SizedBox(height: 20),
        button('My Appointments', loadAppointments),
        button('AI Barber Assistant',
            () => changePage('chat')),
        button('Logout', logout),
      ],
    );
  }

  Widget barberScreen() {
    return Column(
      children: [
        heading('Choose Your Barber'),
        Text(
          '$selectedService - £${services[selectedService]}',
        ),
        const SizedBox(height: 20),
        ...barbers.map(
          (barber) => Card(
            child: ListTile(
              leading: const CircleAvatar(
                radius: 25,
                child: Icon(Icons.person),
              ),
              title: Text(barber),
              subtitle: const Text('Barber'),
              trailing: const Icon(Icons.arrow_forward),
              onTap: () {
                setState(() {
                  selectedBarber = barber;
                  page = 'booking';
                });
              },
            ),
          ),
        ),
        button('Back to Home',
            () => changePage('home')),
      ],
    );
  }

  Widget bookingScreen() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        heading('Book Appointment'),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                Text('Service: $selectedService'),
                Text('Barber: $selectedBarber'),
                Text('Price: £${services[selectedService]}'),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        OutlinedButton.icon(
          onPressed: chooseDate,
          icon: const Icon(Icons.calendar_month),
          label: Text('Date: $formattedDate'),
        ),
        const SizedBox(height: 20),
        const Text('Select Time'),
        DropdownButton<String>(
          value: selectedTime,
          isExpanded: true,
          items: times.map((time) {
            return DropdownMenuItem(
              value: time,
              child: Text(time),
            );
          }).toList(),
          onChanged: (value) {
            if (value != null) {
              setState(() => selectedTime = value);
            }
          },
        ),
        button('Continue to Confirmation',
            () => changePage('confirm')),
        button('Back', () => changePage('barbers')),
      ],
    );
  }

  Widget confirmScreen() {
    return Column(
      children: [
        heading('Confirm Appointment'),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Customer: $customerName'),
                const SizedBox(height: 12),
                Text('Service: $selectedService'),
                const SizedBox(height: 12),
                Text('Barber: $selectedBarber'),
                const SizedBox(height: 12),
                Text('Date: $formattedDate'),
                const SizedBox(height: 12),
                Text('Time: $selectedTime'),
                const SizedBox(height: 12),
                Text(
                  'Total: £${services[selectedService]}',
                  style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
        ),
        button('Confirm Booking', bookAppointment),
        button('Back', () => changePage('booking')),
      ],
    );
  }

  Widget successScreen() {
    return Column(
      children: [
        const SizedBox(height: 40),
        const Icon(
          Icons.check_circle,
          color: Colors.green,
          size: 90,
        ),
        heading('Booking Successful!'),
        const Text(
          'Your appointment has been confirmed.',
        ),
        const SizedBox(height: 20),
        button('My Appointments', loadAppointments),
        button('Back to Home',
            () => changePage('home')),
      ],
    );
  }

  Widget appointmentsScreen() {
    return Column(
      children: [
        heading('My Appointments'),
        if (appointments.isEmpty)
          const Padding(
            padding: EdgeInsets.all(25),
            child: Text('No appointments found.'),
          ),
        ...appointments.map(
          (appointment) => Card(
            child: Padding(
              padding: const EdgeInsets.all(15),
              child: Column(
                crossAxisAlignment:
                    CrossAxisAlignment.stretch,
                children: [
                  Text(
                    appointment['service'].toString(),
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text('Barber: ${appointment['barber']}'),
                  Text('Date: ${appointment['date']}'),
                  Text('Time: ${appointment['time']}'),
                  Text('Price: £${appointment['price']}'),
                  const SizedBox(height: 10),
                  OutlinedButton(
                    onPressed: loading
                        ? null
                        : () => cancelAppointment(
                            appointment['_id'].toString(),
                          ),
                    child: const Text(
                      'Cancel Appointment',
                      style: TextStyle(color: Colors.red),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        button('Refresh', loadAppointments),
        button('Back to Home',
            () => changePage('home')),
      ],
    );
  }

  Widget chatScreen() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        heading('AI Barber Assistant'),
        const Card(
          child: Padding(
            padding: EdgeInsets.all(16),
            child: Text(
              'Hello! Ask me about haircut styles, '
              'services, prices or booking appointments.',
            ),
          ),
        ),
        ...messages.map(
          (message) => Card(
            color: message['role'] == 'You'
                ? Colors.brown.shade50
                : Colors.grey.shade200,
            child: Padding(
              padding: const EdgeInsets.all(15),
              child: Column(
                crossAxisAlignment:
                    CrossAxisAlignment.start,
                children: [
                  Text(
                    message['role']!,
                    style: const TextStyle(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(message['text']!),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 15),
        TextField(
          controller: chatController,
          maxLength: 1000,
          decoration: const InputDecoration(
            labelText: 'Ask a question',
            border: OutlineInputBorder(),
          ),
        ),
        button('Send', sendMessage),
        button('Back to Home',
            () => changePage('home')),
      ],
    );
  }

  Widget currentScreen() {
    switch (page) {
      case 'register':
        return registerScreen();
      case 'home':
        return homeScreen();
      case 'barbers':
        return barberScreen();
      case 'booking':
        return bookingScreen();
      case 'confirm':
        return confirmScreen();
      case 'success':
        return successScreen();
      case 'appointments':
        return appointmentsScreen();
      case 'chat':
        return chatScreen();
      default:
        return loginScreen();
    }
  }

  @override
  void dispose() {
    nameController.dispose();
    emailController.dispose();
    passwordController.dispose();
    chatController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'BarberBook',
          style: TextStyle(color: Colors.white),
        ),
        centerTitle: true,
        backgroundColor: Colors.brown,
      ),
      body: SafeArea(
        child: Column(
          children: [
            if (loading)
              const LinearProgressIndicator(),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(20),
                child: currentScreen(),
              ),
            ),
          ],
        ),
      ),
    );
  }
}