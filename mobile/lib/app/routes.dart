import 'package:get/get.dart';

import '../modules/auth/views/login_view.dart';
import '../modules/auth/views/splash_view.dart';
import '../modules/home/views/home_view.dart';

class AppRoutes {
  AppRoutes._();

  static const String splash = '/';
  static const String login = '/login';
  static const String home = '/home';

  static final List<GetPage> pages = <GetPage>[
    GetPage(
      name: splash,
      page: () => const SplashView(),
    ),
    GetPage(
      name: login,
      page: () => const LoginView(),
    ),
    GetPage(
      name: home,
      page: () => const HomeView(),
    ),
  ];
}