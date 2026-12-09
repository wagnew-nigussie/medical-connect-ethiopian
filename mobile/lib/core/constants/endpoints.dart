class AppEndpoints {
  AppEndpoints._();

  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:5000/api/v1',
  );
  static const String login = '/auth/login';
  static const String register = '/auth/register';
  static const String me = '/auth/me';
  static const String facilities = '/facilities';
  static const String doctors = '/doctors';
  static const String appointments = '/appointments';
  static const String notifications = '/notifications';
}