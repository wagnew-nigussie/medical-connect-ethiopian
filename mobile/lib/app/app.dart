import 'package:flutter/material.dart';
import 'package:get/get.dart';

import '../core/constants/theme.dart';
import 'routes.dart';

class MedicalConnectApp extends StatelessWidget {
  const MedicalConnectApp({super.key});

  @override
  Widget build(BuildContext context) {
    return GetMaterialApp(
      title: 'Medical Connect Ethiopia',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      initialRoute: AppRoutes.splash,
      getPages: AppRoutes.pages,
      defaultTransition: Transition.cupertino,
    );
  }
}